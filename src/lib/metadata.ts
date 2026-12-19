export interface NftAttribute {
  trait_type?: string;
  value?: string | number | boolean;
}

export interface NftMetadata {
  name?: string;
  description?: string;
  image?: string;
  attributes?: NftAttribute[];
}

const IPFS_GATEWAYS = [
  "https://ipfs.io/ipfs/",
  "https://gateway.pinata.cloud/ipfs/",
  "https://cloudflare-ipfs.com/ipfs/",
  "https://dweb.link/ipfs/",
];

const CACHE_PREFIX = "erc721-ux-meta:";
const memoryCache = new Map<string, NftMetadata>();

export function extractIpfsPath(uri: string): string | null {
  if (uri.startsWith("ipfs://")) {
    return uri.slice("ipfs://".length).replace(/^ipfs\//, "");
  }
  const match = uri.match(/\/ipfs\/(.+)$/);
  return match ? match[1] : null;
}

export function candidateUrls(uri: string): string[] {
  const ipfsPath = extractIpfsPath(uri);
  if (ipfsPath) {
    const primary = uri.startsWith("http") ? [uri] : [];
    const gateways = IPFS_GATEWAYS.map((gw) => gw + ipfsPath);
    return [...new Set([...primary, ...gateways])];
  }
  return [uri];
}

export function resolveImageUrl(uri: string | undefined): string {
  if (!uri) return "";
  const ipfsPath = extractIpfsPath(uri);
  if (ipfsPath) {
    return IPFS_GATEWAYS[0] + ipfsPath;
  }
  return uri;
}

async function fetchWithTimeout(url: string, timeoutMs = 7000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchNftMetadata(uri: string): Promise<NftMetadata> {
  if (memoryCache.has(uri)) {
    return memoryCache.get(uri)!;
  }

  try {
    const stored = sessionStorage.getItem(CACHE_PREFIX + uri);
    if (stored) {
      const parsed = JSON.parse(stored) as NftMetadata;
      memoryCache.set(uri, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }

  const urls = candidateUrls(uri);
  let lastError: unknown = new Error("Failed to fetch metadata.");

  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, 7000);
      if (!res.ok) {
        lastError = new Error(`Metadata HTTP ${res.status} from ${url}`);
        continue;
      }
      const data = (await res.json()) as NftMetadata;
      memoryCache.set(uri, data);
      try {
        sessionStorage.setItem(CACHE_PREFIX + uri, JSON.stringify(data));
      } catch {
        // Ignore quota errors
      }
      return data;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Metadata could not be loaded.");
}
