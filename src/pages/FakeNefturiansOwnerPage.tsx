import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isAddress } from "viem";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, fakeNefturiansAbi } from "../lib/contracts";
import { fetchNftMetadata, type NftMetadata } from "../lib/metadata";
import { NftImage } from "../components/NftImage";

interface NeftItem {
  tokenId: bigint;
  metadata: NftMetadata | null;
}

export function FakeNefturiansOwnerPage() {
  const { address = "" } = useParams();
  const [items, setItems] = useState<NeftItem[]>([]);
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
          address: CONTRACTS.fakeNefturians,
          abi: fakeNefturiansAbi,
          functionName: "balanceOf",
          args: [address],
        });

        const count = Number(balance);
        if (count === 0) return;

        const ids = await Promise.all(
          Array.from({ length: count }, (_, idx) =>
            sepoliaClient.readContract({
              address: CONTRACTS.fakeNefturians,
              abi: fakeNefturiansAbi,
              functionName: "tokenOfOwnerByIndex",
              args: [address, BigInt(idx)],
            })
          )
        );

        if (!cancelled) {
          setItems(ids.map((tokenId) => ({ tokenId, metadata: null })));
        }

        await Promise.all(
          ids.map(async (tokenId, idx) => {
            try {
              const uri = await sepoliaClient.readContract({
                address: CONTRACTS.fakeNefturians,
                abi: fakeNefturiansAbi,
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
              // Token ID remains listed even if external metadata endpoint is unavailable
            }
          })
        );
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load tokens.");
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
      <h1>FakeNefturians Portfolio</h1>
      <p className="muted">
        Owner: <code>{address}</code>
      </p>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading owned tokens…</p>}

      {!loading && !error && items.length === 0 && (
        <p className="muted">This address does not own any FakeNefturians tokens on Sepolia.</p>
      )}

      {items.length > 0 && (
        <div className="grid">
          {items.map((item) => (
            <div key={item.tokenId.toString()} className="token-card">
              <NftImage src={item.metadata?.image} alt={item.metadata?.name || `FakeNefturian #${item.tokenId}`} />
              <strong>{item.metadata?.name || `FakeNefturian #${item.tokenId.toString()}`}</strong>
              <span className="muted">Token ID: {item.tokenId.toString()}</span>
              {item.metadata?.description && <p className="muted">{item.metadata.description}</p>}
            </div>
          ))}
        </div>
      )}

      <div className="row">
        <Link to="/fakeNefturians" className="btn">
          ← Back to FakeNefturians
        </Link>
      </div>
    </section>
  );
}
