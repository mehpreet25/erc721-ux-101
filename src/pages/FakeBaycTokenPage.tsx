import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, fakeBaycAbi } from "../lib/contracts";
import { fetchNftMetadata, type NftMetadata } from "../lib/metadata";
import { NftImage } from "../components/NftImage";

export function FakeBaycTokenPage() {
  const { tokenId = "" } = useParams();
  const [metadata, setMetadata] = useState<NftMetadata | null>(null);
  const [tokenUri, setTokenUri] = useState<string>("");
  const [owner, setOwner] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setMetadata(null);

    void (async () => {
      try {
        if (!/^\d+$/.test(tokenId)) {
          throw new Error(`"${tokenId}" is not a valid token ID.`);
        }
        const id = BigInt(tokenId);
        const total = await sepoliaClient.readContract({
          address: CONTRACTS.fakeBayc,
          abi: fakeBaycAbi,
          functionName: "tokenCounter",
        });

        if (id >= total) {
          throw new Error(
            `FakeBAYC token #${tokenId} does not exist yet (minted range: 0 to ${total > 0n ? (total - 1n).toString() : "none"}).`
          );
        }

        const [uri, tokenOwner] = await Promise.all([
          sepoliaClient.readContract({
            address: CONTRACTS.fakeBayc,
            abi: fakeBaycAbi,
            functionName: "tokenURI",
            args: [id],
          }),
          sepoliaClient.readContract({
            address: CONTRACTS.fakeBayc,
            abi: fakeBaycAbi,
            functionName: "ownerOf",
            args: [id],
          }),
        ]);

        if (cancelled) return;
        setTokenUri(uri);
        setOwner(tokenOwner);

        const meta = await fetchNftMetadata(uri);
        if (!cancelled) setMetadata(meta);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load token.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tokenId]);

  if (loading) {
    return (
      <section className="card">
        <h1>FakeBAYC #{tokenId}</h1>
        <p className="muted">Loading on-chain token URI and IPFS metadata…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="card">
        <h1>Token Not Found</h1>
        <p className="error">{error}</p>
        <Link to="/fakeBayc" className="btn">
          ← Back to FakeBAYC
        </Link>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>{metadata?.name || `FakeBAYC #${tokenId}`}</h1>
      <div className="grid-2">
        <div>
          <NftImage src={metadata?.image} alt={metadata?.name || `FakeBAYC #${tokenId}`} />
        </div>
        <div>
          {metadata?.description && <p>{metadata.description}</p>}
          <div className="kv">
            <span className="muted">Owner</span>
            <Link to={`/fakeBayc/gallery/${owner}`}>
              <code>{owner}</code>
            </Link>
            <span className="muted">Token URI</span>
            <code>{tokenUri}</code>
          </div>

          <h3 style={{ marginTop: "1.2rem" }}>Attributes</h3>
          {metadata?.attributes && metadata.attributes.length > 0 ? (
            <div className="attr-grid">
              {metadata.attributes.map((attr, idx) => (
                <div key={`${attr.trait_type ?? "trait"}-${idx}`} className="attr-card">
                  <span className="attr-label">{attr.trait_type || "Trait"}</span>
                  <span className="attr-value">{String(attr.value ?? "—")}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No attributes found in metadata.</p>
          )}
        </div>
      </div>
      <div className="row">
        <Link to="/fakeBayc" className="btn">
          ← Back to FakeBAYC
        </Link>
      </div>
    </section>
  );
}
