import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { useTx } from "../context/TxContext";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, evaluatorAbi, fakeBaycAbi } from "../lib/contracts";

export function FakeBaycPage() {
  const { address, isConnected, isSepolia, walletClient, switchToSepolia } = useWallet();
  const { runTx } = useTx();
  const navigate = useNavigate();

  const [name, setName] = useState("Fake Bored Ape Yacht Club");
  const [total, setTotal] = useState<bigint | null>(null);
  const [owned, setOwned] = useState<bigint | null>(null);
  const [tokenInput, setTokenInput] = useState("0");
  const [galleryAddr, setGalleryAddr] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [colName, count] = await Promise.all([
        sepoliaClient.readContract({
          address: CONTRACTS.fakeBayc,
          abi: fakeBaycAbi,
          functionName: "name",
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.fakeBayc,
          abi: fakeBaycAbi,
          functionName: "tokenCounter",
        }),
      ]);
      setName(colName);
      setTotal(count);
      if (address) {
        const bal = await sepoliaClient.readContract({
          address: CONTRACTS.fakeBayc,
          abi: fakeBaycAbi,
          functionName: "balanceOf",
          args: [address],
        });
        setOwned(bal);
      } else {
        setOwned(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read FakeBAYC contract.");
    }
  }, [address]);

  useEffect(() => {
    void loadData();
    if (address && !galleryAddr) setGalleryAddr(address);
  }, [loadData, address, galleryAddr]);

  const handleClaim = async () => {
    if (!walletClient || !address) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    const hash = await runTx("FakeBAYC.claimAToken()", () =>
      walletClient.writeContract({
        address: CONTRACTS.fakeBayc,
        abi: fakeBaycAbi,
        functionName: "claimAToken",
        account: address,
        chain: walletClient.chain,
      })
    );
    if (hash) {
      await loadData();
    }
  };

  const handleValidate = async () => {
    if (!walletClient || !address) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    await runTx("Evaluator.ex1_claimedFakeBAYC()", () =>
      walletClient.writeContract({
        address: CONTRACTS.evaluator,
        abi: evaluatorAbi,
        functionName: "ex1_claimedFakeBAYC",
        account: address,
        chain: walletClient.chain,
      })
    );
  };

  return (
    <section className="card">
      <div className="section-head">
        <h1>{name}</h1>
        <button className="btn btn-sm" onClick={() => void loadData()}>
          Refresh
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="kv">
        <span className="muted">Contract</span>
        <code>{CONTRACTS.fakeBayc}</code>
        <span className="muted">Total minted</span>
        <strong>{total !== null ? total.toString() : "Loading…"}</strong>
        {isConnected && (
          <>
            <span className="muted">Your balance</span>
            <strong>{owned !== null ? owned.toString() : "Loading…"}</strong>
          </>
        )}
      </div>

      <div className="row">
        <button className="btn btn-primary" disabled={!isConnected} onClick={() => void handleClaim()}>
          Claim a Token (Free)
        </button>
        <button className="btn" disabled={!isConnected} onClick={() => void handleValidate()}>
          Validate ex1 on Evaluator
        </button>
      </div>

      <hr style={{ borderColor: "var(--border)", margin: "1.25rem 0" }} />

      <h3>Inspect Token Metadata</h3>
      <div className="row">
        <input
          type="number"
          min="0"
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          placeholder="Token ID (e.g. 0)"
        />
        <button
          className="btn"
          onClick={() => {
            if (tokenInput.trim() !== "") navigate(`/fakeBayc/${encodeURIComponent(tokenInput.trim())}`);
          }}
        >
          View Token
        </button>
      </div>

      <h3 style={{ marginTop: "1.25rem" }}>View Owner Gallery</h3>
      <div className="row">
        <input
          type="text"
          value={galleryAddr}
          onChange={(e) => setGalleryAddr(e.target.value)}
          placeholder="0x owner address"
        />
        <button
          className="btn"
          onClick={() => {
            if (galleryAddr.trim() !== "") navigate(`/fakeBayc/gallery/${encodeURIComponent(galleryAddr.trim())}`);
          }}
        >
          Open Gallery
        </button>
      </div>
    </section>
  );
}
