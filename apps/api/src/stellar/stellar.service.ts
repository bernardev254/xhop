import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Wallet } from "@prisma/client";
import {
  Address,
  Asset,
  BASE_FEE,
  Contract,
  FeeBumpTransaction,
  Horizon,
  Keypair,
  Networks,
  Operation,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";

const TX_FEE = "100000";
const MAX_INNER_FEE = 20_000_000;
const MAX_BASE_FEE = 5_000_000;
const ALLOWED_OPERATIONS = new Set([
  "payment",
  "changeTrust",
  "invokeHostFunction",
]);

type ExpectedTransaction = {
  sender?: string | null;
  recipient?: string;
  amountUsdc?: string;
  contractId?: string;
  treasury?: string;
  usdcSac?: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Injectable()
export class StellarService {
  private readonly logger = new Logger(StellarService.name);
  private horizonServer?: Horizon.Server;
  private sorobanServer?: rpc.Server;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  get networkName() {
    return this.config.get("STELLAR_NETWORK") || "testnet";
  }

  get networkPassphrase() {
    if (this.networkName === "public") return Networks.PUBLIC;
    if (this.networkName === "futurenet") return Networks.FUTURENET;
    return Networks.TESTNET;
  }

  get horizon() {
    if (!this.horizonServer) {
      this.horizonServer = new Horizon.Server(
        this.config.get("STELLAR_HORIZON_URL") ||
          "https://horizon-testnet.stellar.org",
      );
    }
    return this.horizonServer;
  }

  get soroban() {
    if (!this.sorobanServer) {
      this.sorobanServer = new rpc.Server(
        this.config.get("STELLAR_SOROBAN_RPC_URL") ||
          "https://soroban-testnet.stellar.org",
      );
    }
    return this.sorobanServer;
  }

  get usdcCode() {
    return this.config.get("USDC_ASSET_CODE") || "USDC";
  }

  get usdcIssuer() {
    return this.config.get("USDC_ISSUER_PUBKEY") || "";
  }

  get contractId() {
    return this.config.get("SOROBAN_CONTRACT_ID") || "";
  }

  get treasury() {
    return this.config.get("TREASURY_PUBKEY") || "";
  }

  getUsdcAsset() {
    if (!this.usdcIssuer) {
      throw new ServiceUnavailableException({
        error: "USDC issuer is not configured on the API.",
      });
    }
    return new Asset(this.usdcCode, this.usdcIssuer);
  }

  getUsdcSac() {
    const configured = this.config.get("USDC_SAC_ADDRESS");
    if (configured) return configured;
    return this.getUsdcAsset().contractId(this.networkPassphrase);
  }

  encryptSecret(secret: string) {
    const key = this.encryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([
      cipher.update(secret, "utf8"),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return [
      "v1",
      iv.toString("base64url"),
      tag.toString("base64url"),
      encrypted.toString("base64url"),
    ].join(":");
  }

  decryptSecret(payload: string) {
    const [version, ivValue, tagValue, encryptedValue] = String(payload).split(
      ":",
    );
    if (version !== "v1" || !ivValue || !tagValue || !encryptedValue) {
      throw new Error("Unsupported wallet encryption payload.");
    }
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.encryptionKey(),
      Buffer.from(ivValue, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  }

  generateWallet() {
    const keypair = Keypair.random();
    return {
      publicKey: keypair.publicKey(),
      encryptedSecret: this.encryptSecret(keypair.secret()),
    };
  }

  keypairForWallet(wallet: Wallet) {
    if (!wallet.encryptedSecret) {
      throw new BadRequestException("This wallet is not managed by Xhop.");
    }
    return Keypair.fromSecret(this.decryptSecret(wallet.encryptedSecret));
  }

  async fetchAccount(publicKey: string) {
    try {
      return await this.horizon.loadAccount(publicKey);
    } catch (error: any) {
      if (error?.response?.status === 404) return null;
      throw error;
    }
  }

  async getBalances(publicKey: string) {
    const account = await this.fetchAccount(publicKey);
    if (!account) {
      return {
        exists: false,
        accountId: publicKey,
        native: null,
        assets: [],
        usdc: null,
      };
    }

    const nativeBalance = account.balances.find(
      (item: any) => item.asset_type === "native",
    );
    const assets = account.balances
      .filter((item: any) => item.asset_type !== "native")
      .map((item: any) => ({
        code: item.asset_code,
        issuer: item.asset_issuer,
        balance: item.balance,
        limit: item.limit,
        authorized: item.is_authorized !== false,
        isUsdc:
          item.asset_code === this.usdcCode &&
          item.asset_issuer === this.usdcIssuer,
      }));

    return {
      exists: true,
      accountId: account.accountId(),
      native: nativeBalance
        ? {
            code: "XLM",
            balance: nativeBalance.balance,
            buyingLiabilities: (nativeBalance as any).buying_liabilities,
            sellingLiabilities: (nativeBalance as any).selling_liabilities,
          }
        : null,
      assets,
      usdc: assets.find((asset: any) => asset.isUsdc) || null,
    };
  }

  async fundWithFriendbot(publicKey: string) {
    const friendbot =
      this.config.get("STELLAR_FRIENDBOT_URL") ||
      "https://friendbot.stellar.org";
    const response = await fetch(
      `${friendbot}?addr=${encodeURIComponent(publicKey)}`,
      { method: "GET", cache: "no-store" },
    );

    if (!response.ok) {
      let message = "Friendbot could not fund this account.";
      try {
        const body = await response.json();
        message = body?.detail || body?.message || message;
      } catch {
        const text = await response.text().catch(() => "");
        if (text) message = text.slice(0, 160);
      }
      throw new Error(message);
    }

    return response.json();
  }

  async waitForAccount(publicKey: string, attempts = 10, delay = 1500) {
    for (let i = 0; i < attempts; i += 1) {
      const account = await this.fetchAccount(publicKey);
      if (account) return account;
      await sleep(delay);
    }
    return null;
  }

  async ensureFunded(publicKey: string) {
    const existing = await this.fetchAccount(publicKey);
    if (existing) return false;
    await this.fundWithFriendbot(publicKey);
    const funded = await this.waitForAccount(publicKey);
    if (!funded) {
      throw new Error(
        "Friendbot accepted the request, but the account is not visible yet.",
      );
    }
    return true;
  }

  async addTrustlineForKeypair(keypair: Keypair) {
    const account = await this.horizon.loadAccount(keypair.publicKey());
    const transaction = new TransactionBuilder(account as any, {
      fee: TX_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(Operation.changeTrust({ asset: this.getUsdcAsset() }))
      .setTimeout(180)
      .build();
    transaction.sign(keypair);
    const response = await this.horizon.submitTransaction(transaction);
    return { hash: response.hash, ledger: response.ledger };
  }

  async ensureUsdcTrustline(keypair: Keypair) {
    const account = await this.horizon.loadAccount(keypair.publicKey());
    const exists = account.balances.some(
      (item: any) =>
        item.asset_code === this.usdcCode &&
        item.asset_issuer === this.usdcIssuer,
    );
    if (exists) return false;
    await this.addTrustlineForKeypair(keypair);
    return true;
  }

  async onboardWallet(walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet) throw new NotFoundException("Wallet not found.");
    if (!wallet.encryptedSecret) {
      throw new BadRequestException("This wallet is not managed by Xhop.");
    }

    const keypair = Keypair.fromSecret(this.decryptSecret(wallet.encryptedSecret));
    try {
      const funded = await this.ensureFunded(keypair.publicKey());
      const trustlineAdded = await this.ensureUsdcTrustline(keypair);
      const updated = await this.prisma.wallet.update({
        where: { id: wallet.id },
        data: {
          trustlineStatus: "ACTIVE",
          onboardingError: null,
          fundedAt: wallet.fundedAt || new Date(),
          trustlineAddedAt: new Date(),
        },
      });
      return { wallet: updated, funded, trustlineAdded };
    } catch (error) {
      const message = this.stellarErrorMessage(error);
      await this.prisma.wallet.update({
        where: { id: wallet.id },
        data: { trustlineStatus: "FAILED", onboardingError: message },
      });
      throw new HttpException({ error: message }, 502);
    }
  }

  toStroops(amount: string | number) {
    const value = String(amount).trim();
    if (!/^\d+(\.\d{1,7})?$/.test(value)) {
      throw new BadRequestException(
        "Amount must be a positive number with up to 7 decimals.",
      );
    }
    const [whole, fraction = ""] = value.split(".");
    const padded = (fraction + "0000000").slice(0, 7);
    return BigInt(whole) * 10000000n + BigInt(padded || "0");
  }

  protocolFee(amount: string | number) {
    try {
      const stroops = this.toStroops(amount);
      return Number((stroops * 5n) / 1000n) / 10000000;
    } catch {
      return 0;
    }
  }

  async verifyTransaction(
    txHash: string,
    rail: "SOROBAN" | "CLASSIC",
    expected: ExpectedTransaction = {},
  ) {
    if (!txHash) {
      throw new BadRequestException("A transaction hash is required.");
    }

    if (rail === "SOROBAN") {
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const result = await this.soroban.getTransaction(txHash);
        if (result.status === "SUCCESS") {
          this.assertSorobanPayment(result.envelopeXdr, expected);
          return { hash: txHash, ledger: result.ledger, success: true };
        }
        if (result.status === "FAILED") {
          throw new BadRequestException(
            "The transaction failed on the Stellar network.",
          );
        }
        await sleep(1000);
      }
      throw new BadRequestException(
        "The transaction is not confirmed yet. Try again in a moment.",
      );
    }

    try {
      const transaction = await this.horizon
        .transactions()
        .transaction(txHash)
        .call();
      if (!transaction.successful) {
        throw new BadRequestException(
          "The transaction failed on the Stellar network.",
        );
      }
      if (expected.recipient || expected.amountUsdc || expected.sender) {
        const operations = await this.horizon
          .operations()
          .forTransaction(txHash)
          .call();
        const payment = operations.records.find((operation: any) => {
          return (
            operation.type === "payment" &&
            operation.asset_code === this.usdcCode &&
            operation.asset_issuer === this.usdcIssuer
          );
        }) as any;
        if (!payment) {
          throw new BadRequestException(
            "The transaction does not contain a matching USDC payment.",
          );
        }
        if (expected.sender && payment.from !== expected.sender) {
          throw new BadRequestException(
            "The payment was not sent from the expected wallet.",
          );
        }
        if (expected.recipient && payment.to !== expected.recipient) {
          throw new BadRequestException(
            "The payment was not sent to the expected merchant wallet.",
          );
        }
        if (
          expected.amountUsdc &&
          this.toStroops(payment.amount) !== this.toStroops(expected.amountUsdc)
        ) {
          throw new BadRequestException(
            "The payment amount does not match the payment link.",
          );
        }
      }
      return {
        hash: transaction.hash,
        ledger: transaction.ledger,
        success: true,
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(
        "The transaction could not be verified on the Stellar network.",
      );
    }
  }

  private assertSorobanPayment(
    envelopeXdr: any,
    expected: ExpectedTransaction,
  ) {
    if (
      !expected.recipient &&
      !expected.amountUsdc &&
      !expected.contractId &&
      !expected.sender
    ) {
      return;
    }

    let parsed: any;
    try {
      parsed = TransactionBuilder.fromXDR(
        envelopeXdr.toXDR("base64"),
        this.networkPassphrase,
      );
    } catch {
      throw new BadRequestException(
        "The transaction envelope could not be decoded.",
      );
    }
    const transaction =
      parsed instanceof FeeBumpTransaction ? parsed.innerTransaction : parsed;
    const operation = (transaction.operations || []).find(
      (item: any) => item.type === "invokeHostFunction",
    ) as any;
    if (!operation || operation.func?.type !== "hostFunctionTypeInvokeContract") {
      throw new BadRequestException(
        "The transaction does not contain a contract payment.",
      );
    }

    const call = operation.func.invokeContract;
    const contractAddress = Address.fromScAddress(
      call.contractAddress,
    ).toString();
    const functionName = call.functionName.toString();
    if (functionName !== "pay_with_rules") {
      throw new BadRequestException(
        "The transaction does not call the payment contract.",
      );
    }
    if (expected.contractId && contractAddress !== expected.contractId) {
      throw new BadRequestException(
        "The transaction targets an unexpected contract.",
      );
    }

    const [sender, recipient, usdcToken, treasury, amount] = call.args.map(
      (arg: any) => scValToNative(arg),
    );
    if (expected.sender && String(sender) !== expected.sender) {
      throw new BadRequestException(
        "The payment was not sent from the expected wallet.",
      );
    }
    if (expected.recipient && String(recipient) !== expected.recipient) {
      throw new BadRequestException(
        "The payment was not sent to the expected merchant wallet.",
      );
    }
    if (expected.usdcSac && String(usdcToken) !== expected.usdcSac) {
      throw new BadRequestException("The transaction uses an unexpected token.");
    }
    if (expected.treasury && String(treasury) !== expected.treasury) {
      throw new BadRequestException(
        "The transaction uses an unexpected treasury.",
      );
    }
    if (
      expected.amountUsdc &&
      BigInt(amount) !== this.toStroops(expected.amountUsdc)
    ) {
      throw new BadRequestException(
        "The payment amount does not match the payment link.",
      );
    }
  }

  async buildContractPaymentXdr({
    senderPublicKey,
    recipient,
    amountUsdc,
    treasury,
    contractId,
    usdcSac,
  }: {
    senderPublicKey: string;
    recipient: string;
    amountUsdc: string;
    treasury: string;
    contractId: string;
    usdcSac: string;
  }) {
    if (!StrKey.isValidEd25519PublicKey(senderPublicKey)) {
      throw new BadRequestException("Connect a valid Stellar wallet.");
    }
    if (!StrKey.isValidEd25519PublicKey(recipient)) {
      throw new BadRequestException("The merchant address is invalid.");
    }
    if (!StrKey.isValidEd25519PublicKey(treasury)) {
      throw new BadRequestException("The treasury address is not configured.");
    }
    if (!contractId || !usdcSac) {
      throw new BadRequestException("The Soroban payment rail is not configured.");
    }

    const account = await this.soroban.getAccount(senderPublicKey);
    const contract = new Contract(contractId);
    const transaction = new TransactionBuilder(account, {
      fee: BASE_FEE.toString(),
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(
        contract.call(
          "pay_with_rules",
          new Address(senderPublicKey).toScVal(),
          new Address(recipient).toScVal(),
          new Address(usdcSac).toScVal(),
          new Address(treasury).toScVal(),
          nativeToScVal(this.toStroops(amountUsdc), { type: "i128" }),
        ),
      )
      .setTimeout(180)
      .build();

    return this.soroban.prepareTransaction(transaction);
  }

  relayInfo() {
    const keypair = this.relayerKeypair();
    return {
      configured: Boolean(keypair),
      publicKey: keypair ? keypair.publicKey() : null,
      network: this.networkName,
    };
  }

  async relay(xdr: string) {
    const relayer = this.relayerKeypair();
    if (!relayer) {
      throw new ServiceUnavailableException({
        error:
          "The fee sponsor is not configured. Set SOROBAN_RELAYER_SECRET_KEY on the API.",
      });
    }

    if (!xdr || typeof xdr !== "string" || xdr.length > 300_000) {
      throw new BadRequestException({
        error: "A valid transaction envelope XDR is required.",
      });
    }

    let inner: any;
    try {
      inner = TransactionBuilder.fromXDR(xdr, this.networkPassphrase);
    } catch {
      throw new BadRequestException({
        error:
          "The transaction envelope could not be decoded for this network.",
      });
    }

    if (inner instanceof FeeBumpTransaction) {
      throw new BadRequestException({
        error: "Nested fee bump transactions are not allowed.",
      });
    }

    const operations = inner.operations || [];
    if (operations.length === 0 || operations.length > 5) {
      throw new BadRequestException({
        error: "The inner transaction must contain between 1 and 5 operations.",
      });
    }

    if (
      !operations.every((operation: any) =>
        ALLOWED_OPERATIONS.has(operation.type),
      )
    ) {
      throw new BadRequestException({
        error:
          "This operation type is not eligible for fee sponsorship. Allowed: payments, trustlines, and Soroban contract calls.",
      });
    }

    let signedBySource = false;
    try {
      const sourceKeypair = Keypair.fromPublicKey(inner.source);
      const innerHash = inner.hash();
      signedBySource = inner.signatures.some((signature: any) => {
        const hintMatches = Buffer.from(signature.hint.value).equals(
          Buffer.from(sourceKeypair.signatureHint()),
        );
        return (
          hintMatches &&
          sourceKeypair.verify(
            innerHash,
            Buffer.from(signature.signature.value),
          )
        );
      });
    } catch {
      signedBySource = false;
    }
    if (!signedBySource) {
      throw new BadRequestException({
        error:
          "The inner transaction must be signed by its source account before sponsorship.",
      });
    }

    const now = Math.floor(Date.now() / 1000);
    if (inner.timeBounds?.maxTime && Number(inner.timeBounds.maxTime) < now) {
      throw new BadRequestException({
        error: "The transaction has expired. Build a fresh transaction.",
      });
    }

    const innerFee = Number(inner.fee);
    if (!Number.isFinite(innerFee) || innerFee <= 0 || innerFee > MAX_INNER_FEE) {
      throw new BadRequestException({
        error: "The inner transaction fee is outside the sponsorship limit.",
      });
    }

    const baseFee = Math.max(
      100_000,
      Math.ceil(innerFee / (operations.length + 1)) + 1_000,
    );
    if (baseFee > MAX_BASE_FEE) {
      throw new BadRequestException({
        error: "The requested fee exceeds the sponsor limit.",
      });
    }

    const isSoroban = operations.some(
      (operation: any) => operation.type === "invokeHostFunction",
    );

    if (isSoroban) {
      if (!this.contractId) {
        throw new ServiceUnavailableException({
          error:
            "Soroban fee sponsorship is not configured. Set SOROBAN_CONTRACT_ID.",
        });
      }

      for (const operation of operations as any[]) {
        if (operation.type !== "invokeHostFunction") continue;
        const invoke = operation.func?.invokeContract;
        if (!invoke) {
          throw new BadRequestException({
            error: "Only contract invocations are eligible for sponsorship.",
          });
        }
        const target = Address.fromScAddress(invoke.contractAddress).toString();
        if (target !== this.contractId) {
          throw new BadRequestException({
            error: "This contract is not eligible for fee sponsorship.",
          });
        }
        const functionName = Buffer.from(invoke.functionName.bytes).toString();
        if (functionName !== "pay_with_rules") {
          throw new BadRequestException({
            error: "This contract function is not eligible for sponsorship.",
          });
        }
      }
    }

    let feeBump: any;
    try {
      feeBump = TransactionBuilder.buildFeeBumpTransaction(
        relayer,
        String(baseFee),
        inner,
        this.networkPassphrase,
      );
      feeBump.sign(relayer);
    } catch (error) {
      throw new BadRequestException({ error: this.stellarErrorMessage(error) });
    }

    try {
      if (isSoroban) {
        const sent = await this.soroban.sendTransaction(feeBump);
        if (sent.status === "ERROR") {
          throw new BadGatewayException({
            error:
              "The Soroban RPC rejected the sponsored transaction. Check the contract call and simulation.",
          });
        }
        if (sent.status === "TRY_AGAIN_LATER") {
          throw new ServiceUnavailableException({
            error: "Soroban RPC is congested. Try again in a moment.",
          });
        }
        if (!sent.hash) {
          throw new BadGatewayException({
            error: "Soroban RPC did not return a transaction hash.",
          });
        }

        for (let attempt = 0; attempt < 12; attempt += 1) {
          await sleep(1000);
          const result = await this.soroban.getTransaction(sent.hash);
          if (result.status === "SUCCESS") {
            return {
              hash: sent.hash,
              status: "success",
              ledger: result.ledger,
              sponsored: true,
              feeSource: relayer.publicKey(),
              mode: "soroban",
            };
          }
          if (result.status === "FAILED") {
            throw new BadGatewayException({
              error: "The sponsored Soroban transaction failed on-chain.",
            });
          }
        }

        return {
          hash: sent.hash,
          status: "pending",
          sponsored: true,
          feeSource: relayer.publicKey(),
          mode: "soroban",
        };
      }

      const result = await this.horizon.submitTransaction(feeBump);
      return {
        hash: result.hash,
        status: "success",
        ledger: result.ledger,
        sponsored: true,
        feeSource: relayer.publicKey(),
        mode: "classic",
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadGatewayException({ error: this.stellarErrorMessage(error) });
    }
  }

  stellarErrorMessage(error: any) {
    if (!error) return "Something went wrong.";
    const data = error.response?.data;
    const codes = data?.extras?.result_codes;
    if (codes) {
      const parts = [codes.transaction, ...(codes.operations || [])].filter(
        Boolean,
      );
      if (parts.length) {
        return `Stellar rejected the transaction: ${parts.join(", ")}.`;
      }
    }
    if (data?.detail) return data.detail;
    if (data?.title) return data.title;
    if (typeof error === "string") return error;
    return error.message || "Stellar network request failed.";
  }

  private relayerKeypair() {
    const secret = this.config.get("SOROBAN_RELAYER_SECRET_KEY");
    if (!secret) return null;
    try {
      return Keypair.fromSecret(String(secret).trim());
    } catch {
      this.logger.warn("SOROBAN_RELAYER_SECRET_KEY is not a valid secret key.");
      return null;
    }
  }

  private encryptionKey() {
    const configured = this.config.get("WALLET_ENCRYPTION_KEY");
    if (!configured) {
      throw new Error("WALLET_ENCRYPTION_KEY is not configured.");
    }
    const key = Buffer.from(String(configured), "base64");
    if (key.length !== 32) {
      throw new Error("WALLET_ENCRYPTION_KEY must decode to exactly 32 bytes.");
    }
    return key;
  }
}
