import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { SEPOLIA_CHAIN_ID } from "../lib/contracts";

export function WrongNetworkPage() {
  const { chainId, isConnected, isSepolia, switchToSepolia } = useWallet();
  const navigate = useNavigate();

  useEffect(() => {
    if (isConnected && isSepolia) {
      navigate("/chain-info", { replace: true });
    }
  }, [isConnected, isSepolia, navigate]);

  return (
    <section className="card">
      <h1 className="error">Wrong Network</h1>
      <p>
        Connected chain ID: <strong>{chainId ?? "Not connected"}</strong>
      </p>
      <p>
        Expected network: <strong>Ethereum Sepolia ({SEPOLIA_CHAIN_ID})</strong>
      </p>
      <p className="muted">
        Click below to switch automatically via <code>wallet_switchEthereumChain</code> (with{" "}
        <code>wallet_addEthereumChain</code> fallback).
      </p>
      <div className="row">
        <button className="btn btn-primary" onClick={() => void switchToSepolia()}>
          Switch to Sepolia
        </button>
        <Link to="/" className="btn">
          Back to Dashboard
        </Link>
      </div>
    </section>
  );
}
