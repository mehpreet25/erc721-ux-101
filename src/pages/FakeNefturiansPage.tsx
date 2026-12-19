import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatEther } from "viem";
import { useWallet } from "../context/WalletContext";
import { useTx } from "../context/TxContext";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, evaluatorAbi, fakeNefturiansAbi } from "../lib/contracts";

export function FakeNefturiansPage() {
  const { address, isConnected, isSepolia, walletClient, switchToSepolia } = useWallet();
  const { runTx } = useTx();
  const navigate = useNavigate();

  const [priceWei, setPriceWei] = useState<bigint | null>(null);
  const [total, setTotal] = useState<bigint | null>(null);
  const [owned, setOwned] = useState<bigint | null>(null);
  const [ownerInput, setOwnerInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [price, count] = await Promise.all([
        sepoliaClient.readContract({
          address: CONTRACTS.fakeNefturians,
          abi: fakeNefturiansAbi,
          functionName: "tokenPrice",
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.fakeNefturians,
          abi: fakeNefturiansAbi,
          functionName: "tokenCounter",
        }),
      ]);
      setPriceWei(price);
      setTotal(count);
      if (address) {
        const bal = await sepoliaClient.readContract({
          address: CONTRACTS.fakeNefturians,
          abi: fakeNefturiansAbi,
          functionName: "balanceOf",
          args: [address],
        });
        setOwned(bal);
      } else {
        setOwned(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read FakeNefturians contract.");
    }
  }, [address]);

  useEffect(() => {
    void loadData();
    if (address && !ownerInput) setOwnerInput(address);
  }, [loadData, address, ownerInput]);

  const handleBuy = async () => {
    if (!walletClient || !address) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    const freshPrice = await sepoliaClient.readContract({
      address: CONTRACTS.fakeNefturians,
      abi: fakeNefturiansAbi,
      functionName: "tokenPrice",
    });
    const hash = await runTx(`FakeNefturians.buyAToken(${formatEther(freshPrice)} ETH)`, () =>
      walletClient.writeContract({
        address: CONTRACTS.fakeNefturians,
        abi: fakeNefturiansAbi,
        functionName: "buyAToken",
        value: freshPrice,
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
    await runTx("Evaluator.ex2_boughtFakeNefturians()", () =>
      walletClient.writeContract({
        address: CONTRACTS.evaluator,
        abi: evaluatorAbi,
        functionName: "ex2_boughtFakeNefturians",
        account: address,
        chain: walletClient.chain,
      })
    );
  };

  return (
    <section className="card">
      <div className="section-head">
        <h1>FakeNefturians</h1>
        <button className="btn btn-sm" onClick={() => void loadData()}>
          Refresh
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="kv">
        <span className="muted">Contract</span>
        <code>{CONTRACTS.fakeNefturians}</code>
        <span className="muted">Total minted</span>
        <strong>{total !== null ? total.toString() : "Loading…"}</strong>
        <span className="muted">Current token price</span>
        <strong>{priceWei !== null ? `${formatEther(priceWei)} ETH` : "Loading…"}</strong>
        {isConnected && (
          <>
            <span className="muted">Your balance</span>
            <strong>{owned !== null ? owned.toString() : "Loading…"}</strong>
          </>
        )}
      </div>

      <div className="row">
        <button className="btn btn-primary" disabled={!isConnected || priceWei === null} onClick={() => void handleBuy()}>
          Buy a Token ({priceWei !== null ? `${formatEther(priceWei)} ETH` : "…"})
        </button>
        <button className="btn" disabled={!isConnected} onClick={() => void handleValidate()}>
          Validate ex2 on Evaluator
        </button>
      </div>

      <hr style={{ borderColor: "var(--border)", margin: "1.25rem 0" }} />

      <h3>Inspect Owner Portfolio</h3>
      <div className="row">
        <input
          type="text"
          value={ownerInput}
          onChange={(e) => setOwnerInput(e.target.value)}
          placeholder="0x owner address"
        />
        <button
          className="btn"
          onClick={() => {
            if (ownerInput.trim() !== "") navigate(`/fakeNefturians/${encodeURIComponent(ownerInput.trim())}`);
          }}
        >
          View Owned Tokens
        </button>
      </div>
    </section>
  );
}
