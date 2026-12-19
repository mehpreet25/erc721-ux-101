import type { Address } from "viem";
import { createPublicClient, fallback, http } from "viem";
import { mainnet, sepolia } from "viem/chains";

const sepoliaCustomRpc = import.meta.env.VITE_SEPOLIA_RPC_URL?.trim();
const mainnetCustomRpc = import.meta.env.VITE_MAINNET_RPC_URL?.trim();

const sepoliaTransports = [
  ...(sepoliaCustomRpc ? [http(sepoliaCustomRpc)] : []),
  http("https://ethereum-sepolia-rpc.publicnode.com"),
  http("https://rpc.sepolia.org"),
];

const mainnetTransports = [
  ...(mainnetCustomRpc ? [http(mainnetCustomRpc)] : []),
  http("https://ethereum-rpc.publicnode.com"),
];

export const sepoliaClient = createPublicClient({
  chain: sepolia,
  transport: fallback(sepoliaTransports),
  batch: { multicall: true },
});

export const mainnetClient = createPublicClient({
  chain: mainnet,
  transport: fallback(mainnetTransports),
});

const ensCache = new Map<string, string | null>();

export async function resolveEnsName(address: Address): Promise<string | null> {
  const key = address.toLowerCase();
  if (ensCache.has(key)) {
    return ensCache.get(key) ?? null;
  }
  try {
    const name = await mainnetClient.getEnsName({ address });
    ensCache.set(key, name);
    return name;
  } catch {
    return null;
  }
}
