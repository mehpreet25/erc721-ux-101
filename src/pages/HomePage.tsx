import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatUnits } from "viem";
import { useWallet } from "../context/WalletContext";
import { useTx } from "../context/TxContext";
import { sepoliaClient } from "../lib/clients";
import { addressExplorerUrl, CONTRACTS, evaluatorAbi, tdTokenAbi } from "../lib/contracts";

interface ProgressState {
  submitted: boolean;
  ex1: boolean;
  ex2: boolean;
  ex3: boolean;
  points: bigint;
}

const EMPTY_PROGRESS: ProgressState = {
  submitted: false,
  ex1: false,
  ex2: false,
  ex3: false,
  points: 0n,
};

export function HomePage() {
  const { address, ensName, isConnected, isSepolia, walletClient, connectInjected, connectWalletConnect, switchToSepolia } =
    useWallet();
  const { runTx } = useTx();
  const [progress, setProgress] = useState<ProgressState>(EMPTY_PROGRESS);
  const [loading, setLoading] = useState(false);

  const loadProgress = useCallback(async () => {
    if (!address) {
      setProgress(EMPTY_PROGRESS);
      return;
    }
    setLoading(true);
    try {
      const [submitted, ex1, ex2, ex3, points] = await Promise.all([
        sepoliaClient.readContract({
          address: CONTRACTS.evaluator,
          abi: evaluatorAbi,
          functionName: "hasSubmitted",
          args: [address],
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.evaluator,
          abi: evaluatorAbi,
          functionName: "exerciseProgression",
          args: [address, 1n],
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.evaluator,
          abi: evaluatorAbi,
          functionName: "exerciseProgression",
          args: [address, 2n],
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.evaluator,
          abi: evaluatorAbi,
          functionName: "exerciseProgression",
          args: [address, 3n],
        }),
        sepoliaClient.readContract({
          address: CONTRACTS.tdToken,
          abi: tdTokenAbi,
          functionName: "balanceOf",
          args: [address],
        }),
      ]);
      setProgress({ submitted, ex1, ex2, ex3, points });
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  const callEvaluator = async (
    label: string,
    functionName: "submitExercise" | "ex1_claimedFakeBAYC" | "ex2_boughtFakeNefturians" | "ex3_claimedFakeMeebits"
  ) => {
    if (!walletClient || !address) return;
    if (!isSepolia) {
      await switchToSepolia();
      return;
    }
    const hash = await runTx(label, () =>
      walletClient.writeContract({
        address: CONTRACTS.evaluator,
        abi: evaluatorAbi,
        functionName,
        account: address,
        chain: walletClient.chain,
      })
    );
    if (hash) {
      await loadProgress();
    }
  };

  return (
    <>
      <section className="card">
        <h1>ERC721 UX 101 — Sepolia Dashboard</h1>
        <p className="muted">
          Frontend companion for the <strong>Elli610/Blockchain-101</strong> workshop on Ethereum Sepolia.
          Connect your wallet using direct <code>window.ethereum</code> or WalletConnect v2 (no wagmi/RainbowKit),
          interact with FakeBAYC, FakeNefturians, and FakeMeebits, and validate your automatic points on the Evaluator.
        </p>

        {!isConnected ? (
          <div className="row">
            <button className="btn btn-primary" onClick={() => void connectInjected()}>
              Connect Browser Wallet
            </button>
            <button className="btn" onClick={() => void connectWalletConnect()}>
              Connect with WalletConnect QR
            </button>
          </div>
        ) : (
          <div className="kv">
            <span className="muted">Connected account</span>
            <strong>{ensName ? `${ensName} (${address})` : address}</strong>
            <span className="muted">TD-ERC721-UX-101 Points</span>
            <strong>{loading ? "Loading…" : `${formatUnits(progress.points, 18)} pts`}</strong>
            <span className="muted">Network status</span>
            <strong>
              {isSepolia ? (
                <span className="success">Ethereum Sepolia (11155111)</span>
              ) : (
                <span className="error">Wrong network — switch to Sepolia</span>
              )}
            </strong>
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>Automatic Evaluator Progression (8 pts)</h2>
          {isConnected && (
            <button className="btn btn-sm" onClick={() => void loadProgress()} disabled={loading}>
              Refresh
            </button>
          )}
        </div>

        <div className="step-list">
          <div className="step-item">
            <div>
              <strong>0. Register wallet</strong> (<code>submitExercise()</code>)
              <span className={`badge ${progress.submitted ? "badge-done" : "badge-open"}`}>
                {progress.submitted ? "Done (+2)" : "2 pts"}
              </span>
            </div>
            <button
              className="btn btn-sm btn-primary"
              disabled={!isConnected || progress.submitted}
              onClick={() => void callEvaluator("submitExercise()", "submitExercise")}
            >
              {progress.submitted ? "Registered" : "Submit Exercise"}
            </button>
          </div>

          <div className="step-item">
            <div>
              <strong>1. Hold a FakeBAYC token</strong> (<code>ex1_claimedFakeBAYC()</code>)
              <span className={`badge ${progress.ex1 ? "badge-done" : "badge-open"}`}>
                {progress.ex1 ? "Done (+2)" : "2 pts"}
              </span>
              <div>
                <Link to="/fakeBayc">Go to /fakeBayc →</Link>
              </div>
            </div>
            <button
              className="btn btn-sm btn-primary"
              disabled={!isConnected || !progress.submitted || progress.ex1}
              onClick={() => void callEvaluator("ex1_claimedFakeBAYC()", "ex1_claimedFakeBAYC")}
            >
              {progress.ex1 ? "Validated" : "Validate ex1"}
            </button>
          </div>

          <div className="step-item">
            <div>
              <strong>2. Buy a FakeNefturians token</strong> (<code>ex2_boughtFakeNefturians()</code>)
              <span className={`badge ${progress.ex2 ? "badge-done" : "badge-open"}`}>
                {progress.ex2 ? "Done (+2)" : "2 pts"}
              </span>
              <div>
                <Link to="/fakeNefturians">Go to /fakeNefturians →</Link>
              </div>
            </div>
            <button
              className="btn btn-sm btn-primary"
              disabled={!isConnected || !progress.submitted || progress.ex2}
              onClick={() => void callEvaluator("ex2_boughtFakeNefturians()", "ex2_boughtFakeNefturians")}
            >
              {progress.ex2 ? "Validated" : "Validate ex2"}
            </button>
          </div>

          <div className="step-item">
            <div>
              <strong>3. Claim a signed FakeMeebits token</strong> (<code>ex3_claimedFakeMeebits()</code>)
              <span className={`badge ${progress.ex3 ? "badge-done" : "badge-open"}`}>
                {progress.ex3 ? "Done (+2)" : "2 pts"}
              </span>
              <div>
                <Link to="/fakeMeebits">Go to /fakeMeebits →</Link>
              </div>
            </div>
            <button
              className="btn btn-sm btn-primary"
              disabled={!isConnected || !progress.submitted || progress.ex3}
              onClick={() => void callEvaluator("ex3_claimedFakeMeebits()", "ex3_claimedFakeMeebits")}
            >
              {progress.ex3 ? "Validated" : "Validate ex3"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Sepolia Contract Addresses (<code>Elli610/Blockchain-101</code>)</h2>
        <div className="kv">
          {Object.entries(CONTRACTS).map(([name, addr]) => (
            <div key={name} style={{ display: "contents" }}>
              <span className="muted">{name}</span>
              <a href={addressExplorerUrl(addr)} target="_blank" rel="noreferrer">
                <code>{addr}</code> ↗
              </a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
