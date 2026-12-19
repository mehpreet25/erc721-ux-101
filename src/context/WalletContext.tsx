import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Address, WalletClient } from "viem";
import { createWalletClient, custom } from "viem";
import { sepolia } from "viem/chains";
import EthereumProvider from "@walletconnect/ethereum-provider";
import QRCode from "qrcode";
import { ADD_SEPOLIA_PARAMS, SEPOLIA_CHAIN_ID, SEPOLIA_CHAIN_ID_HEX } from "../lib/contracts";
import { resolveEnsName, sepoliaClient } from "../lib/clients";
import { formatWeb3Error } from "../lib/errors";

export type WalletSource = "injected" | "walletconnect" | null;

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

interface WalletContextValue {
  address: Address | null;
  ensName: string | null;
  chainId: number | null;
  blockNumber: bigint | null;
  balanceWei: bigint | null;
  source: WalletSource;
  walletClient: WalletClient | null;
  isConnected: boolean;
  isSepolia: boolean;
  connecting: boolean;
  error: string | null;
  wcQrDataUrl: string | null;
  wcUri: string | null;
  wcProjectConfigured: boolean;
  connectInjected: () => Promise<void>;
  connectWalletConnect: () => Promise<void>;
  closeWcModal: () => void;
  switchToSepolia: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshChainData: () => Promise<void>;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

const WC_PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim() || "";

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = raw.startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [ensName, setEnsName] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [blockNumber, setBlockNumber] = useState<bigint | null>(null);
  const [balanceWei, setBalanceWei] = useState<bigint | null>(null);
  const [source, setSource] = useState<WalletSource>(null);
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wcQrDataUrl, setWcQrDataUrl] = useState<string | null>(null);
  const [wcUri, setWcUri] = useState<string | null>(null);

  const activeProviderRef = useRef<Eip1193Provider | null>(null);
  const wcProviderRef = useRef<InstanceType<typeof EthereumProvider> | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const isSepolia = chainId === SEPOLIA_CHAIN_ID;
  const isConnected = Boolean(address);

  const detachListeners = useCallback(() => {
    if (cleanupListenersRef.current) {
      cleanupListenersRef.current();
      cleanupListenersRef.current = null;
    }
  }, []);

  const resetState = useCallback(() => {
    detachListeners();
    activeProviderRef.current = null;
    setAddress(null);
    setEnsName(null);
    setChainId(null);
    setBalanceWei(null);
    setSource(null);
    setWalletClient(null);
    setWcQrDataUrl(null);
    setWcUri(null);
  }, [detachListeners]);

  const buildWalletClient = useCallback((provider: Eip1193Provider, account: Address) => {
    return createWalletClient({
      account,
      chain: sepolia,
      transport: custom(provider),
    });
  }, []);

  const refreshChainData = useCallback(async () => {
    try {
      const latestBlock = await sepoliaClient.getBlockNumber();
      setBlockNumber(latestBlock);
    } catch {
      // Non-fatal
    }
    if (address) {
      try {
        const bal = await sepoliaClient.getBalance({ address });
        setBalanceWei(bal);
      } catch {
        // Non-fatal
      }
    }
  }, [address]);

  useEffect(() => {
    void refreshChainData();
    const timer = window.setInterval(() => {
      void refreshChainData();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [refreshChainData]);

  useEffect(() => {
    let cancelled = false;
    if (!address) {
      setEnsName(null);
      return;
    }
    void resolveEnsName(address).then((name) => {
      if (!cancelled) setEnsName(name);
    });
    return () => {
      cancelled = true;
    };
  }, [address]);

  const attachProvider = useCallback(
    (provider: Eip1193Provider, walletSource: WalletSource, initialAccount: Address, initialChainId: number | null) => {
      detachListeners();
      activeProviderRef.current = provider;
      setSource(walletSource);
      setAddress(initialAccount);
      setChainId(initialChainId);
      setWalletClient(buildWalletClient(provider, initialAccount));

      const onAccountsChanged = (accountsRaw: unknown) => {
        const accounts = Array.isArray(accountsRaw) ? (accountsRaw as string[]) : [];
        if (accounts.length === 0) {
          resetState();
          return;
        }
        const nextAccount = accounts[0] as Address;
        setAddress(nextAccount);
        setWalletClient(buildWalletClient(provider, nextAccount));
      };

      const onChainChanged = (nextChainRaw: unknown) => {
        setChainId(parseChainId(nextChainRaw));
      };

      const onDisconnect = () => {
        resetState();
      };

      provider.on?.("accountsChanged", onAccountsChanged);
      provider.on?.("chainChanged", onChainChanged);
      provider.on?.("disconnect", onDisconnect);

      cleanupListenersRef.current = () => {
        provider.removeListener?.("accountsChanged", onAccountsChanged);
        provider.removeListener?.("chainChanged", onChainChanged);
        provider.removeListener?.("disconnect", onDisconnect);
      };
    },
    [buildWalletClient, detachListeners, resetState]
  );

  // Silently reconnect an already-authorized injected wallet on page load
  useEffect(() => {
    const injected = window.ethereum;
    if (!injected) return;
    let active = true;
    void (async () => {
      try {
        const accounts = (await injected.request({ method: "eth_accounts" })) as string[];
        if (!active || !accounts || accounts.length === 0) return;
        const rawChain = await injected.request({ method: "eth_chainId" });
        attachProvider(injected, "injected", accounts[0] as Address, parseChainId(rawChain));
      } catch {
        // Ignore silent reconnect failures
      }
    })();
    return () => {
      active = false;
    };
  }, [attachProvider]);

  const connectInjected = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setError("No browser wallet detected. Install MetaMask or connect with WalletConnect.");
      return;
    }
    setConnecting(true);
    try {
      const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
      if (!accounts || accounts.length === 0) {
        throw new Error("No account was returned by the wallet.");
      }
      const rawChain = await window.ethereum.request({ method: "eth_chainId" });
      attachProvider(window.ethereum, "injected", accounts[0] as Address, parseChainId(rawChain));
    } catch (err) {
      setError(formatWeb3Error(err));
    } finally {
      setConnecting(false);
    }
  }, [attachProvider]);

  const closeWcModal = useCallback(() => {
    setWcQrDataUrl(null);
    setWcUri(null);
  }, []);

  const connectWalletConnect = useCallback(async () => {
    setError(null);
    if (!WC_PROJECT_ID) {
      setError(
        "WalletConnect Project ID is missing. Set VITE_WALLETCONNECT_PROJECT_ID in .env.local (from dashboard.reown.com)."
      );
      return;
    }

    setConnecting(true);
    try {
      const sepoliaRpc = import.meta.env.VITE_SEPOLIA_RPC_URL?.trim() || "https://ethereum-sepolia-rpc.publicnode.com";
      const wcProvider = await EthereumProvider.init({
        projectId: WC_PROJECT_ID,
        chains: [SEPOLIA_CHAIN_ID],
        showQrModal: false,
        rpcMap: {
          [SEPOLIA_CHAIN_ID]: sepoliaRpc,
        },
        metadata: {
          name: "ERC721 UX 101",
          description: "Ethereum Sepolia ERC721 workshop dApp (Elli610/Blockchain-101)",
          url: window.location.origin,
          icons: [],
        },
      });
      wcProviderRef.current = wcProvider;

      wcProvider.on("display_uri", (uri: string) => {
        setWcUri(uri);
        void QRCode.toDataURL(uri, { width: 260, margin: 2 }).then(setWcQrDataUrl);
      });

      const accounts = (await wcProvider.enable()) as string[];
      setWcQrDataUrl(null);
      setWcUri(null);
      if (!accounts || accounts.length === 0) {
        throw new Error("WalletConnect session returned no accounts.");
      }
      const rawChain = await wcProvider.request({ method: "eth_chainId" });
      attachProvider(wcProvider as unknown as Eip1193Provider, "walletconnect", accounts[0] as Address, parseChainId(rawChain));
    } catch (err) {
      setWcQrDataUrl(null);
      setWcUri(null);
      setError(formatWeb3Error(err));
    } finally {
      setConnecting(false);
    }
  }, [attachProvider]);

  const switchToSepolia = useCallback(async () => {
    setError(null);
    const provider = activeProviderRef.current ?? window.ethereum;
    if (!provider) {
      setError("Connect a wallet before switching networks.");
      return;
    }
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      });
      setChainId(SEPOLIA_CHAIN_ID);
    } catch (switchErr) {
      const code = (switchErr as { code?: number })?.code;
      if (code === 4902) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [ADD_SEPOLIA_PARAMS],
          });
          setChainId(SEPOLIA_CHAIN_ID);
        } catch (addErr) {
          setError(formatWeb3Error(addErr));
        }
      } else {
        setError(formatWeb3Error(switchErr));
      }
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (source === "walletconnect" && wcProviderRef.current) {
      try {
        await wcProviderRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      wcProviderRef.current = null;
    }
    resetState();
  }, [resetState, source]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => () => detachListeners(), [detachListeners]);

  return (
    <WalletContext.Provider
      value={{
        address,
        ensName,
        chainId,
        blockNumber,
        balanceWei,
        source,
        walletClient,
        isConnected,
        isSepolia,
        connecting,
        error,
        wcQrDataUrl,
        wcUri,
        wcProjectConfigured: Boolean(WC_PROJECT_ID),
        connectInjected,
        connectWalletConnect,
        closeWcModal,
        switchToSepolia,
        disconnect,
        refreshChainData,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider.");
  return ctx;
}
