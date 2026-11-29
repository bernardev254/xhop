import { config } from "./config";

export async function connectFreighter() {
  const freighter = await import("@stellar/freighter-api");
  const connection = await freighter.isConnected();
  if (!connection.isConnected) {
    throw new Error(
      "Freighter is not installed. Install it from freighter.app and refresh.",
    );
  }
  const access = await freighter.requestAccess();
  if (access.error) {
    throw new Error(access.error.message || "Freighter denied access.");
  }
  if (!access.address) {
    throw new Error("Freighter did not return a wallet address.");
  }
  const network = await freighter.getNetworkDetails();
  if (network.error) {
    throw new Error(
      network.error.message || "Could not read the Freighter network.",
    );
  }
  if (
    network.networkPassphrase &&
    network.networkPassphrase !== config.networkPassphrase
  ) {
    throw new Error(`Switch Freighter to ${config.network} and try again.`);
  }
  return access.address;
}

export async function signWithFreighter(xdr, address) {
  const freighter = await import("@stellar/freighter-api");
  const result = await freighter.signTransaction(xdr, {
    networkPassphrase: config.networkPassphrase,
    address,
  });
  if (result.error) {
    throw new Error(result.error.message || "Freighter could not sign.");
  }
  const signed = result.signedTxXdr || result;
  if (typeof signed !== "string") {
    throw new Error("Freighter did not return a signed transaction.");
  }
  return signed;
}
