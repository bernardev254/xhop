import { Horizon, Keypair } from "@stellar/stellar-sdk";
import * as bip39 from "bip39";
import { derivePath } from "ed25519-hd-key";

const horizonUrl =
  process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL ||
  "https://horizon-testnet.stellar.org";
const friendbotUrl =
  process.env.NEXT_PUBLIC_FRIENDBOT_URL || "https://friendbot.stellar.org";
const server = new Horizon.Server(horizonUrl);

async function checkAndFundAccount(mnemonicPhrase) {
  if (!bip39.validateMnemonic(mnemonicPhrase)) {
    throw new Error("Invalid BIP-39 mnemonic phrase.");
  }

  const seedBuffer = await bip39.mnemonicToSeed(mnemonicPhrase);
  const derived = derivePath("m/44'/148'/0'", seedBuffer.toString("hex"));
  const keypair = Keypair.fromRawEd25519Seed(derived.key);
  const publicKey = keypair.publicKey();

  console.log("------------------------------------------");
  console.log("Derived Public Address:", publicKey);

  try {
    const account = await server.loadAccount(publicKey);
    console.log("\nAccount found. Balances:");
    account.balances.forEach((balance) => {
      if (balance.asset_type === "native") {
        console.log(`- XLM: ${balance.balance}`);
      } else {
        console.log(
          `- ${balance.asset_code}: ${balance.balance} (issuer ${balance.asset_issuer})`,
        );
      }
    });
  } catch (error) {
    if (error.response?.status !== 404) {
      throw error;
    }

    console.log("\nAccount does not exist on-chain yet.");
    console.log("Funding account via Testnet Friendbot...");
    const response = await fetch(
      `${friendbotUrl}?addr=${encodeURIComponent(publicKey)}`,
    );
    if (!response.ok) {
      throw new Error(await response.text());
    }

    const fundedAccount = await server.loadAccount(publicKey);
    console.log("\nNew account balances:");
    fundedAccount.balances.forEach((balance) => {
      console.log(`- ${balance.asset_type}: ${balance.balance}`);
    });
  }
  console.log("------------------------------------------");
}

const seedPhrase = process.env.STELLAR_MNEMONIC;

if (!seedPhrase) {
  console.error(
    "Set STELLAR_MNEMONIC in .env.local before running this script.",
  );
  process.exit(1);
}

checkAndFundAccount(seedPhrase).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
