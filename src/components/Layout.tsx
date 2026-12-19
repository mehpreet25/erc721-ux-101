import React, { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { useTx } from "../context/TxContext";
import { shortAddress, txExplorerUrl } from "../lib/contracts";
import { TxHistory } from "./TxHistory";

const THEME_KEY = "erc721-ux-theme";

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    address,
    ensName,
    chainId,
    isConnected,
    isSepolia,
    connecting,
    error,
    wcQrDataUrl,
    wcUri,
    wcProjectConfigured,
    connectInjected,
    connectWalletConnect,
    closeWcModal,
    switchToSepolia,
    disconnect,
    clearError,
  } = useWallet();
  const { latestTx, dismissLatest } = useTx();

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const displayName = ensName || (address ? shortAddress(address) : "");

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            ERC721 UX 101 <span className="chip-network">Sepolia</span>
          </Link>

          <nav className="nav">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/chain-info">Chain Info</NavLink>
            <NavLink to="/fakeBayc">FakeBAYC</NavLink>
            <NavLink to="/fakeNefturians">FakeNefturians</NavLink>
            <NavLink to="/fakeMeebits">FakeMeebits</NavLink>
          </nav>

          <div className="wallet-bar">
            <button
              className="btn btn-sm"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              title="Toggle light/dark theme"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>

            {isConnected ? (
              <>
                {!isSepolia && (
                  <button className="btn btn-sm btn-warn" onClick={() => void switchToSepolia()}>
                    Switch to Sepolia ({chainId ?? "?"})
                  </button>
                )}
                <span className="account-pill" title={address ?? undefined}>
                  {displayName}
                </span>
                <button className="btn btn-sm" onClick={() => void disconnect()}>
                  Disconnect
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-sm btn-primary" disabled={connecting} onClick={() => void connectInjected()}>
                  {connecting ? "Connecting…" : "Browser Wallet"}
                </button>
                <button
                  className="btn btn-sm"
                  disabled={connecting}
                  onClick={() => void connectWalletConnect()}
                  title={
                    wcProjectConfigured
                      ? "Connect via WalletConnect v2 QR code"
                      : "Set VITE_WALLETCONNECT_PROJECT_ID in .env.local"
                  }
                >
                  WalletConnect
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {error && (
          <div className="banner banner-error" role="alert">
            <span>{error}</span>
            <button className="btn-icon" onClick={clearError} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}

        {latestTx && (
          <div className={`banner banner-${latestTx.status}`} role="status">
            <div>
              <strong>{latestTx.label}:</strong>{" "}
              {latestTx.status === "signing" && "Confirm in your wallet…"}
              {latestTx.status === "pending" && "Transaction pending confirmation…"}
              {latestTx.status === "confirmed" && "Confirmed on Sepolia!"}
              {latestTx.status === "error" && (latestTx.error || "Transaction failed.")}
              {latestTx.hash && (
                <>
                  {" "}
                  <a href={txExplorerUrl(latestTx.hash)} target="_blank" rel="noreferrer">
                    View on Etherscan ↗
                  </a>
                </>
              )}
            </div>
            <button className="btn-icon" onClick={dismissLatest} aria-label="Dismiss status">
              ×
            </button>
          </div>
        )}

        {children}
        <TxHistory />
      </main>

      {wcQrDataUrl && (
        <div className="modal-backdrop" onClick={closeWcModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Scan with your mobile wallet</h2>
            <p className="muted">WalletConnect v2 direct session (Ethereum Sepolia)</p>
            <img src={wcQrDataUrl} alt="WalletConnect QR code" className="wc-qr" />
            {wcUri && (
              <button
                className="btn btn-sm"
                onClick={() => void navigator.clipboard.writeText(wcUri)}
              >
                Copy pairing URI
              </button>
            )}
            <button className="btn btn-primary" onClick={closeWcModal}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
