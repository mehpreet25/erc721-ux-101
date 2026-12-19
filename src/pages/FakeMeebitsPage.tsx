import { useCallback, useEffect, useMemo, useState } from "react";
import type { Hex } from "viem";
import { useWallet } from "../context/WalletContext";
import { useTx } from "../context/TxContext";
import { sepoliaClient } from "../lib/clients";
import { CONTRACTS, evaluatorAbi, fakeMeebitsAbi, fakeMeebitsClaimerAbi } from "../lib/contracts";

interface SignatureEntry {
  tokenNumber: number;
  signature: Hex;
}

export function FakeMeebitsPage() {
  const { address, isConnected, isSepolia, walletClient, switchToSepolia } = useWallet();
  const { runTx } = useTx();

  const [entries, setEntries] = useState<SignatureEntry[]>([]);
  const [claimedMap, setClaimedMap] = useState<Record<number, boolean>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<"unclaimed" | "all">("unclaimed");
  const [owned, setOwned] = useState<bigint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAvailability = useCallback(
    async (sigs: SignatureEntry[]) => {
      setError(null);
      try {
        const results = await sepoliaClient.multicall({
          contracts: sigs.map((entry) => ({
            address: CONTRACTS.fakeMeebitsClaimer,
            abi: fakeMeebitsClaimerAbi,
            functionName: "tokensThatWereClaimed" as const,
            args: [BigInt(entry.tokenNumber)],
          })),
          allowFailure: true,
        });

        const nextMap: Record<number, boolean> = {};
        let firstOpen: number | null = null;
        results.forEach((res, idx) => {
          const id = sigs[idx].tokenNumber;
          const claimed = res.status === "success" ? Boolean(res.result) : false;
          nextMap[id] = claimed;
          if (!claimed && firstOpen === null) firstOpen = id;
        });
        setClaimedMap(nextMap);
        setSelectedId((prev) => (prev !== null && !nextMap[prev] ? prev : firstOpen));

        if (address) {
          const bal = await sepoliaClient.readContract({
            address: CONTRACTS.fakeMeebits,
            abi: fakeMeebitsAbi,
            functionName: "balanceOf",
            args: [address],
          });
          setOwned(bal);
        } else {
          setOwned(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to check claimed FakeMeebits.");
      } finally {
        setLoading(false);
      }
    },
    [address]
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/data/output-sig.json");
        if (!res.ok) throw new Error("Failed to load output-sig.json");
        const data = (await res.json()) as SignatureEntry[];
        if (cancelled) return;
        setEntries(data);
        await loadAvailability(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load signature dataset.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAvailability]);

  const visibleEntries = useMemo(() => {
    return filter === "all" ? entries : entries.filter((e) => !claimedMap[e.tokenNumber]);
  }, [entries, claimedMap, filter]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.tokenNumber === selectedId) ?? null,
    [entries, selectedId]
  );

  const unclaimedCount = useMemo(
    () => entries.filter((e) => !claimedMap[e.tokenNumber]).length,
    [entries, claimedMap]
  );

  const handleClaim = async () => {
    if (!walletClient || !address || !selectedEntry) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    const hash = await runTx(`FakeMeebitsClaimer.claimAToken(#${selectedEntry.tokenNumber})`, () =>
      walletClient.writeContract({
        address: CONTRACTS.fakeMeebitsClaimer,
        abi: fakeMeebitsClaimerAbi,
        functionName: "claimAToken",
        args: [BigInt(selectedEntry.tokenNumber), selectedEntry.signature],
        account: address,
        chain: walletClient.chain,
      })
    );
    if (hash) {
      await loadAvailability(entries);
    }
  };

  const handleValidate = async () => {
    if (!walletClient || !address) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    await runTx("Evaluator.ex3_claimedFakeMeebits()", () =>
      walletClient.writeContract({
        address: CONTRACTS.evaluator,
        abi: evaluatorAbi,
        functionName: "ex3_claimedFakeMeebits",
        account: address,
        chain: walletClient.chain,
      })
    );
  };

  return (
    <section className="card">
      <div className="section-head">
        <h1>FakeMeebits Claimer</h1>
        <button className="btn btn-sm" disabled={entries.length === 0} onClick={() => void loadAvailability(entries)}>
          Refresh
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="kv">
        <span className="muted">FakeMeebits</span>
        <code>{CONTRACTS.fakeMeebits}</code>
        <span className="muted">FakeMeebitsClaimer</span>
        <code>{CONTRACTS.fakeMeebitsClaimer}</code>
        <span className="muted">Signatures loaded</span>
        <strong>
          {entries.length} ({unclaimedCount} unclaimed)
        </strong>
        {isConnected && (
          <>
            <span className="muted">Your balance</span>
            <strong>{owned !== null ? owned.toString() : "Loading…"}</strong>
          </>
        )}
      </div>

      <div className="row">
        <button
          className="btn btn-primary"
          disabled={!isConnected || !selectedEntry || Boolean(claimedMap[selectedEntry?.tokenNumber ?? -1])}
          onClick={() => void handleClaim()}
        >
          {selectedEntry ? `Claim Token #${selectedEntry.tokenNumber}` : "Select an unclaimed token"}
        </button>
        <button className="btn" disabled={!isConnected} onClick={() => void handleValidate()}>
          Validate ex3 on Evaluator
        </button>
        <select value={filter} onChange={(e) => setFilter(e.target.value as "unclaimed" | "all")} style={{ maxWidth: 200 }}>
          <option value="unclaimed">Show unclaimed only</option>
          <option value="all">Show all ({entries.length})</option>
        </select>
      </div>

      {loading ? (
        <p className="muted" style={{ marginTop: "1rem" }}>
          Reading claim status from Sepolia…
        </p>
      ) : (
        <div className="meebit-grid">
          {visibleEntries.map((entry) => {
            const isClaimed = Boolean(claimedMap[entry.tokenNumber]);
            const isSelected = selectedId === entry.tokenNumber;
            return (
              <button
                key={entry.tokenNumber}
                type="button"
                className={`meebit-chip ${isSelected ? "selected" : ""} ${isClaimed ? "claimed" : ""}`}
                onClick={() => setSelectedId(entry.tokenNumber)}
                title={isClaimed ? "Already claimed" : "Available to claim"}
              >
                #{entry.tokenNumber}
              </button>
            );
          })}
        </div>
      )}

      {selectedEntry && (
        <div style={{ marginTop: "1rem" }}>
          <span className="muted">Selected signature for token #{selectedEntry.tokenNumber}:</span>
          <div style={{ marginTop: "0.3rem" }}>
            <code>{selectedEntry.signature}</code>
          </div>
        </div>
      )}
    </section>
  );
}
