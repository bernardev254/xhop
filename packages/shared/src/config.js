import { Networks } from "@stellar/stellar-sdk";

const NETWORKS = {
  testnet: Networks.TESTNET,
  futurenet: Networks.FUTURENET,
  public: Networks.PUBLIC,
};

const network = process.env.NEXT_PUBLIC_STELLAR_NETWORK || "testnet";

export const config = {
  network,
  networkPassphrase: NETWORKS[network] || Networks.TESTNET,
  horizonUrl:
    process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL ||
    "https://horizon-testnet.stellar.org",
  sorobanRpcUrl:
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ||
    "https://soroban-testnet.stellar.org",
  friendbotUrl:
    process.env.NEXT_PUBLIC_FRIENDBOT_URL || "https://friendbot.stellar.org",
  usdcCode: process.env.NEXT_PUBLIC_USDC_ASSET_CODE || "USDC",
  usdcIssuer: process.env.NEXT_PUBLIC_USDC_ISSUER_PUBKEY || "",
  usdcSac:
    process.env.NEXT_PUBLIC_USDC_SAC_ADDRESS ||
    process.env.NEXT_PUBLIC_USDC_CONTRACT_ID ||
    "",
  contractId: process.env.NEXT_PUBLIC_SOROBAN_CONTRACT_ID || "",
  treasury: process.env.NEXT_PUBLIC_TREASURY_PUBKEY || "",
  explorerUrl: `https://stellar.expert/explorer/${network}`,
};

export const isContractConfigured = Boolean(config.contractId);
