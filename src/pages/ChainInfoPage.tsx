import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { formatEther } from "viem";
import { useWallet } from "../context/WalletContext";
import { addressExplorerUrl, SEPOLIA_CHAIN_ID } from "../lib/contracts";

export function ChainInfoPage() {
  const {
    address,
    ensName,
    chainId,
    blockNumber,
    balanceWei,
    source,
    isConnected,
    isSepolia,
    connectInjected,
    connectWalletConnect,
    refreshChainData,
  } = useWallet();
  const navigate = useNavigate();

  useEffect(() => {
    if (isConnected && chainId !== null && !isSepolia) {
      navigate("/wrong-network", { replace: true });
    }
  }, [isConnected, chainId, isSepolia, navigate]);

  if (!isConnected) {
    return (
      <section className="card">
        <h1>Chain Info</h1>
        <p className="muted">Connect your wallet to inspect the active chain ID, latest Sepolia block, and address.</p>
        <div className="row">
          <button className="btn btn-primary" onClick={() => void connectInjected()}>
            Connect Browser Wallet
          </button>
          <button className="btn" onClick={() => void connectWalletConnect()}>
            Connect WalletConnect QR
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-head">
        <h1>Chain Info</h1>
        <button className="btn btn-sm" onClick={() => void refreshChainData()}>
          Refresh
        </button>
      </div>
      <div className="kv">
        <span className="muted">Chain ID</span>
        <strong>
          {chainId} (Expected: {SEPOLIA_CHAIN_ID} — Sepolia)
        </strong>
        <span className="muted">Last Block Number</span>
        <strong>{blockNumber !== null ? blockNumber.toString() : "Loading…"}</strong>
        <span className="muted">Connected Address</span>
        <a href={addressExplorerUrl(address!)} target="_blank" rel="noreferrer">
          <code>{address}</code> ↗
        </a>
        <span className="muted">ENS Reverse Name</span>
        <strong>{ensName || "No primary ENS name set"}</strong>
        <span className="muted">Sepolia ETH Balance</span>
        <strong>{balanceWei !== null ? `${Number(formatEther(balanceWei)).toFixed(6)} ETH` : "Loading…"}</strong>
        <span className="muted">Connection Method</span>
        <strong>{source === "walletconnect" ? "WalletConnect v2" : "Injected (window.ethereum)"}</strong>
      </div>
    </section>
  );
}
