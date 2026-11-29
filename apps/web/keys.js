import { Keypair } from "@stellar/stellar-sdk";
import * as bip39 from "bip39";
import { derivePath } from "ed25519-hd-key";

async function deriveStellarKeypair(mnemonicPhrase) {
  if (!bip39.validateMnemonic(mnemonicPhrase)) {
    throw new Error("Invalid BIP-39 mnemonic phrase.");
  }

  const seedBuffer = await bip39.mnemonicToSeed(mnemonicPhrase);
  const derived = derivePath("m/44'/148'/0'", seedBuffer.toString("hex"));
  const keypair = Keypair.fromRawEd25519Seed(derived.key);

  console.log("------------------------------------------");
  console.log("Derived Stellar Public Address (Account ID):");
  console.log(keypair.publicKey());
  if (process.env.SHOW_SECRETS === "true") {
    console.log("\nDerived Stellar Secret Key:");
    console.log(keypair.secret());
  } else {
    console.log("\nSecret key hidden. Set SHOW_SECRETS=true to print it.");
  }
  console.log("------------------------------------------");

  return keypair;
}

const seedPhrase = process.env.STELLAR_MNEMONIC;

if (!seedPhrase) {
  console.error(
    "Set STELLAR_MNEMONIC in .env.local before running this script.",
  );
  process.exit(1);
}

deriveStellarKeypair(seedPhrase).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
