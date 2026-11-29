import {
  Address,
  Asset,
  BASE_FEE,
  Contract,
  Horizon,
  Keypair,
  Operation,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
} from "@stellar/stellar-sdk";
import * as bip39 from "bip39";
import { derivePath } from "ed25519-hd-key";
import { Buffer } from "buffer";
import { config } from "./config.js";

if (typeof globalThis !== "undefined" && !globalThis.Buffer) {
  globalThis.Buffer = Buffer;
}

const TX_FEE = "100000";
const DERIVATION_PATH = "m/44'/148'/0'";

let cachedSac = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getHorizon() {
  return new Horizon.Server(config.horizonUrl);
}

export function getSoroban() {
  return new rpc.Server(config.sorobanRpcUrl);
}

export function getUsdcAsset() {
  if (!config.usdcIssuer) {
    throw new Error("USDC issuer is not configured. Set NEXT_PUBLIC_USDC_ISSUER_PUBKEY.");
  }
  return new Asset(config.usdcCode, config.usdcIssuer);
}

export function getUsdcSac() {
  if (config.usdcSac) return config.usdcSac;
  if (!cachedSac) {
    cachedSac = getUsdcAsset().contractId(config.networkPassphrase);
  }
  return cachedSac;
}

export function isUsdcBalance(balance) {
  return (
    balance?.asset_code === config.usdcCode &&
    balance?.asset_issuer === config.usdcIssuer
  );
}

export function stellarErrorMessage(error) {
  if (!error) return "Something went wrong.";
  const data = error.response?.data;
  const codes = data?.extras?.result_codes;
  if (codes) {
    const parts = [codes.transaction, ...(codes.operations || [])].filter(Boolean);
    if (parts.length) {
      return `Stellar rejected the transaction: ${parts.join(", ")}.`;
    }
  }
  if (data?.detail) return data.detail;
  if (data?.title) return data.title;
  if (typeof error === "string") return error;
  return error.message || "Stellar network request failed.";
}

export async function deriveKeypairFromMnemonic(mnemonic) {
  const clean = String(mnemonic || "").trim().replace(/\s+/g, " ");
  if (!bip39.validateMnemonic(clean)) {
    throw new Error("That recovery phrase is not a valid BIP-39 mnemonic.");
  }
  const seed = await bip39.mnemonicToSeed(clean);
  const derived = derivePath(DERIVATION_PATH, Buffer.from(seed).toString("hex"));
  return Keypair.fromRawEd25519Seed(Buffer.from(derived.key));
}

export async function generateBusinessWallet() {
  const mnemonic = bip39.generateMnemonic(256);
  const keypair = await deriveKeypairFromMnemonic(mnemonic);
  return { mnemonic, publicKey: keypair.publicKey() };
}

export function keypairFromSecret(secret) {
  return Keypair.fromSecret(String(secret || "").trim());
}

export async function fetchAccount(publicKey) {
  try {
    return await getHorizon().loadAccount(publicKey);
  } catch (error) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
}

export async function fetchBalances(publicKey) {
  const account = await fetchAccount(publicKey);
  if (!account) {
    return {
      exists: false,
      accountId: publicKey,
      native: null,
      assets: [],
      usdc: null,
      raw: null,
    };
  }

  const nativeBalance = account.balances.find((item) => item.asset_type === "native");
  const assets = account.balances
    .filter((item) => item.asset_type !== "native")
    .map((item) => ({
      code: item.asset_code,
      issuer: item.asset_issuer,
      balance: item.balance,
      limit: item.limit,
      authorized: item.is_authorized !== false,
      isUsdc: isUsdcBalance(item),
      raw: item,
    }));

  return {
    exists: true,
    accountId: account.accountId(),
    sequence: account.sequenceNumber(),
    native: nativeBalance
      ? {
          code: "XLM",
          balance: nativeBalance.balance,
          buyingLiabilities: nativeBalance.buying_liabilities,
          sellingLiabilities: nativeBalance.selling_liabilities,
        }
      : null,
    assets,
    usdc: assets.find((asset) => asset.isUsdc) || null,
    raw: account,
  };
}

export async function fundWithFriendbot(publicKey) {
  const response = await fetch(
    `${config.friendbotUrl}?addr=${encodeURIComponent(publicKey)}`,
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

export async function waitForAccount(publicKey, attempts = 10, delay = 1500) {
  for (let i = 0; i < attempts; i += 1) {
    const account = await fetchAccount(publicKey);
    if (account) return account;
    await sleep(delay);
  }
  return null;
}

export async function ensureFunded(publicKey) {
  const existing = await fetchAccount(publicKey);
  if (existing) return false;
  await fundWithFriendbot(publicKey);
  const funded = await waitForAccount(publicKey);
  if (!funded) {
    throw new Error(
      "Friendbot accepted the request, but the account is not visible yet. Try again in a few seconds.",
    );
  }
  return true;
}

async function submitClassic(transaction) {
  const response = await getHorizon().submitTransaction(transaction);
  return { hash: response.hash, ledger: response.ledger };
}

export async function addTrustlineForKeypair(keypair, asset = null) {
  const target = asset || getUsdcAsset();
  const account = await getHorizon().loadAccount(keypair.publicKey());
  const transaction = new TransactionBuilder(account, {
    fee: TX_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(Operation.changeTrust({ asset: target }))
    .setTimeout(180)
    .build();

  transaction.sign(keypair);
  return submitClassic(transaction);
}

export async function addUsdcTrustline(mnemonic) {
  const keypair = await deriveKeypairFromMnemonic(mnemonic);
  return addTrustlineForKeypair(keypair, getUsdcAsset());
}

export async function removeUsdcTrustline(mnemonic) {
  const keypair = await deriveKeypairFromMnemonic(mnemonic);
  const account = await getHorizon().loadAccount(keypair.publicKey());
  const balance = account.balances.find(
    (item) =>
      item.asset_code === config.usdcCode &&
      item.asset_issuer === config.usdcIssuer,
  );

  if (!balance) {
    throw new Error("This wallet does not have a USDC trustline.");
  }

  const hasFunds = Number(balance.balance) !== 0;
  const hasLiabilities =
    Number(balance.buying_liabilities || 0) !== 0 ||
    Number(balance.selling_liabilities || 0) !== 0;

  if (hasFunds || hasLiabilities) {
    throw new Error(
      "Move or spend the full USDC balance before removing this trustline.",
    );
  }

  const transaction = new TransactionBuilder(account, {
    fee: TX_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      Operation.changeTrust({ asset: getUsdcAsset(), limit: "0" }),
    )
    .setTimeout(180)
    .build();

  transaction.sign(keypair);
  return submitClassic(transaction);
}

export async function ensureUsdcTrustline(keypair) {
  const account = await getHorizon().loadAccount(keypair.publicKey());
  const exists = account.balances.some(
    (item) =>
      item.asset_code === config.usdcCode &&
      item.asset_issuer === config.usdcIssuer,
  );
  if (exists) return false;
  await addTrustlineForKeypair(keypair, getUsdcAsset());
  return true;
}

export async function sendUsdcPayment({
  mnemonic,
  keypair,
  destination,
  amount,
}) {
  if (!StrKey.isValidEd25519PublicKey(destination)) {
    throw new Error("Enter a valid Stellar destination address.");
  }
  const sender = keypair || (await deriveKeypairFromMnemonic(mnemonic));
  const account = await getHorizon().loadAccount(sender.publicKey());
  const transaction = new TransactionBuilder(account, {
    fee: TX_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination,
        asset: getUsdcAsset(),
        amount: String(amount),
      }),
    )
    .setTimeout(180)
    .build();

  transaction.sign(sender);
  return submitClassic(transaction);
}

export function toStroops(amount) {
  const value = String(amount).trim();
  if (!/^\d+(\.\d{1,7})?$/.test(value)) {
    throw new Error("Amount must be a positive number with up to 7 decimals.");
  }
  const [whole, fraction = ""] = value.split(".");
  const padded = (fraction + "0000000").slice(0, 7);
  return BigInt(whole) * 10000000n + BigInt(padded || "0");
}

export function protocolFee(amount) {
  try {
    const stroops = toStroops(amount);
    return Number((stroops * 5n) / 1000n) / 10000000;
  } catch {
    return 0;
  }
}

async function prepareContractPayment({
  senderPublicKey,
  recipient,
  amountUsdc,
  treasury,
  contractId,
  usdcSac,
}) {
  if (!StrKey.isValidEd25519PublicKey(senderPublicKey)) {
    throw new Error("Connect a valid Stellar wallet before paying.");
  }
  if (!StrKey.isValidEd25519PublicKey(recipient)) {
    throw new Error("The merchant address is invalid.");
  }
  if (!StrKey.isValidEd25519PublicKey(treasury)) {
    throw new Error("The protocol treasury address is not configured.");
  }
  if (!contractId) {
    throw new Error("The Soroban payment contract is not configured.");
  }
  if (!usdcSac) {
    throw new Error("The USDC contract address is not configured.");
  }

  const server = getSoroban();
  const account = await server.getAccount(senderPublicKey);
  const contract = new Contract(contractId);

  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE.toString(),
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      contract.call(
        "pay_with_rules",
        new Address(senderPublicKey).toScVal(),
        new Address(recipient).toScVal(),
        new Address(usdcSac).toScVal(),
        new Address(treasury).toScVal(),
        nativeToScVal(toStroops(amountUsdc), { type: "i128" }),
      ),
    )
    .setTimeout(180)
    .build();

  return server.prepareTransaction(transaction);
}

export async function buildContractPaymentXdr({
  sender,
  recipient,
  amountUsdc,
  treasury,
  contractId,
  usdcSac,
}) {
  const prepared = await prepareContractPayment({
    senderPublicKey: sender.publicKey(),
    recipient,
    amountUsdc,
    treasury,
    contractId,
    usdcSac,
  });
  prepared.sign(sender);
  return prepared.toXDR();
}

export async function buildContractPaymentXdrForWallet({
  senderPublicKey,
  recipient,
  amountUsdc,
  treasury,
  contractId,
  usdcSac,
}) {
  const prepared = await prepareContractPayment({
    senderPublicKey,
    recipient,
    amountUsdc,
    treasury,
    contractId,
    usdcSac,
  });
  return prepared.toXDR();
}

export async function buildUsdcPaymentXdrForWallet({
  senderPublicKey,
  destination,
  amount,
}) {
  if (!StrKey.isValidEd25519PublicKey(senderPublicKey)) {
    throw new Error("Connect a valid Stellar wallet before paying.");
  }
  if (!StrKey.isValidEd25519PublicKey(destination)) {
    throw new Error("The merchant address is invalid.");
  }

  const account = await getHorizon().loadAccount(senderPublicKey);
  const transaction = new TransactionBuilder(account, {
    fee: TX_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination,
        asset: getUsdcAsset(),
        amount: String(amount),
      }),
    )
    .setTimeout(180)
    .build();

  return transaction.toXDR();
}

export async function findIncomingUsdcPayment({
  destination,
  amount,
  since = 0,
  memo = "",
}) {
  if (!StrKey.isValidEd25519PublicKey(destination)) return null;

  let target;
  try {
    target = toStroops(amount);
  } catch {
    return null;
  }

  const payments = await getHorizon()
    .payments()
    .forAccount(destination)
    .order("desc")
    .limit(25)
    .call();

  const sinceTime = since ? new Date(since).getTime() : 0;

  const candidate =
    payments.records.find((record) => {
      if (record.type !== "payment") return false;
      if (record.to !== destination) return false;
      if (
        record.asset_code !== config.usdcCode ||
        record.asset_issuer !== config.usdcIssuer
      ) {
        return false;
      }
      if (record.transaction_successful === false) return false;

      let recordStroops;
      try {
        recordStroops = toStroops(record.amount);
      } catch {
        return false;
      }
      if (recordStroops < target) return false;
      if (sinceTime && new Date(record.created_at).getTime() < sinceTime) {
        return false;
      }
      return true;
    }) || null;

  if (!candidate || !memo) return candidate;

  try {
    const transaction = await getHorizon()
      .transactions()
      .transaction(candidate.transaction_hash)
      .call();
    if (transaction.memo_type !== "text" || transaction.memo !== memo) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

export async function relayTransaction({ xdr }) {
  const response = await fetch("/api/relay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ xdr }),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || "The relayer could not sponsor this transaction.");
  }
  return data;
}

export async function settleUsdcPaymentOnChain({
  merchantMnemonic,
  customerMnemonic,
  amountUsdc,
  treasury,
  contractId,
  usdcSac,
  onStage = () => {},
  onCustomerMnemonic = () => {},
}) {
  if (!contractId) {
    throw new Error("The Soroban payment contract is not configured.");
  }
  if (!treasury) {
    throw new Error("A treasury address is required for the contract call.");
  }

  let amountStroops;
  try {
    amountStroops = toStroops(amountUsdc);
  } catch {
    throw new Error("Enter a valid payment amount with up to 7 decimals.");
  }
  if (amountStroops <= 0n) {
    throw new Error("Enter a payment amount greater than zero.");
  }

  onStage("Preparing demo customer wallet");
  const merchant = await deriveKeypairFromMnemonic(merchantMnemonic);
  const demoMnemonic = customerMnemonic || bip39.generateMnemonic(128);
  if (!customerMnemonic) onCustomerMnemonic(demoMnemonic);
  const customer = await deriveKeypairFromMnemonic(demoMnemonic);

  const funded = await ensureFunded(customer.publicKey());
  if (funded) onStage("Funding demo customer with testnet XLM");
  await ensureUsdcTrustline(customer);

  const merchantBalances = await fetchBalances(merchant.publicKey());
  const merchantUsdc = merchantBalances.usdc;
  if (!merchantUsdc || toStroops(merchantUsdc.balance) < amountStroops) {
    throw new Error(
      `On-chain demo needs at least ${amountUsdc} USDC in the merchant wallet.`,
    );
  }

  onStage("Seeding the demo customer with USDC");
  await sendUsdcPayment({
    keypair: merchant,
    destination: customer.publicKey(),
    amount: String(amountUsdc),
  });

  try {
    onStage("Submitting Soroban payment with a sponsored fee");
    const xdr = await buildContractPaymentXdr({
      sender: customer,
      recipient: merchant.publicKey(),
      amountUsdc,
      treasury,
      contractId,
      usdcSac,
    });

    const relay = await relayTransaction({ xdr });
    if (!relay?.hash) {
      throw new Error("The relayer did not return a transaction hash.");
    }

    return {
      hash: relay.hash,
      ledger: relay.ledger,
      status: relay.status || "success",
      feeSource: relay.feeSource,
      mode: "onchain",
    };
  } catch (error) {
    try {
      const customerBalances = await fetchBalances(customer.publicKey());
      if (
        customerBalances.usdc &&
        toStroops(customerBalances.usdc.balance) >= amountStroops
      ) {
        await sendUsdcPayment({
          keypair: customer,
          destination: merchant.publicKey(),
          amount: String(amountUsdc),
        });
      }
    } catch (recoveryError) {
      void recoveryError;
    }
    throw error;
  }
}

export function simulateTxHash() {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}
