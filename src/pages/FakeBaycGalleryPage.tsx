import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isAddress } from "viem";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, fakeBaycAbi } from "../lib/contracts";
import { fetchNftMetadata, type NftMetadata } from "../lib/metadata";
import { NftImage } from "../components/NftImage";

interface GalleryItem {
  tokenId: bigint;
  metadata: NftMetadata | null;
}

export function FakeBaycGalleryPage() {
  const { address = "" } = useParams();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setItems([]);

    void (async () => {
      try {
        if (!isAddress(address)) {
          throw new Error(`"${address}" is not a valid Ethereum address.`);
        }
        const balance = await sepoliaClient.readContract({
          address: CONTRACTS.fakeBayc,
          abi: fakeBaycAbi,
          functionName: "balanceOf",
          args: [address],
        });

        const count = Number(balance);
        if (count === 0) {
          if (!cancelled) setItems([]);
          return;
        }

        const ids = await Promise.all(
          Array.from({ length: count }, (_, idx) =>
            sepoliaClient.readContract({
              address: CONTRACTS.fakeBayc,
              abi: fakeBaycAbi,
              functionName: "tokenOfOwnerByIndex",
              args: [address, BigInt(idx)],
            })
          )
        );

        const initial: GalleryItem[] = ids.map((tokenId) => ({ tokenId, metadata: null }));
        if (!cancelled) setItems(initial);

        // Fetch metadata lazily per token without blocking the whole gallery
        await Promise.all(
          ids.map(async (tokenId, idx) => {
            try {
              const uri = await sepoliaClient.readContract({
                address: CONTRACTS.fakeBayc,
                abi: fakeBaycAbi,
                functionName: "tokenURI",
                args: [tokenId],
              });
              const meta = await fetchNftMetadata(uri);
              if (!cancelled) {
                setItems((prev) => {
                  const next = [...prev];
                  if (next[idx]) next[idx] = { tokenId, metadata: meta };
                  return next;
                });
              }
            } catch {
              // Keep token ID visible even if IPFS gateway times out
            }
          })
        );
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load gallery.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [address]);

  return (
    <section className="card">
      <h1>FakeBAYC Gallery</h1>
      <p className="muted">
        Owner: <code>{address}</code>
      </p>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading owned tokens…</p>}

      {!loading && !error && items.length === 0 && (
        <p className="muted">This address does not own any FakeBAYC tokens on Sepolia.</p>
      )}

      {items.length > 0 && (
        <div className="grid">
          {items.map((item) => (
            <Link key={item.tokenId.toString()} to={`/fakeBayc/${item.tokenId.toString()}`} className="token-card">
              <NftImage src={item.metadata?.image} alt={`FakeBAYC #${item.tokenId.toString()}`} />
              <strong>FakeBAYC #{item.tokenId.toString()}</strong>
              <span className="muted">{item.metadata?.attributes?.length ?? 0} traits</span>
            </Link>
          ))}
        </div>
      )}

      <div className="row">
        <Link to="/fakeBayc" className="btn">
          ← Back to FakeBAYC
        </Link>
      </div>
    </section>
  );
}
