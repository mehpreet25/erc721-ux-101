import React, { createContext, useCallback, useContext, useState } from "react";
import type { Hash } from "viem";
import { sepoliaClient } from "../lib/clients";
import { formatWeb3Error } from "../lib/errors";

export type TxStatus = "signing" | "pending" | "confirmed" | "error";

export interface TxRecord {
  id: string;
  label: string;
  status: TxStatus;
  hash?: Hash;
  error?: string;
  timestamp: number;
}

interface TxContextValue {
  transactions: TxRecord[];
  latestTx: TxRecord | null;
  runTx: (label: string, sendFn: () => Promise<Hash>) => Promise<Hash | null>;
  clearHistory: () => void;
  dismissLatest: () => void;
}

const TxContext = createContext<TxContextValue | null>(null);

export function TxProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<TxRecord[]>([]);
  const [latestTx, setLatestTx] = useState<TxRecord | null>(null);

  const upsert = useCallback((record: TxRecord) => {
    setLatestTx(record);
    setTransactions((prev) => {
      const idx = prev.findIndex((item) => item.id === record.id);
      if (idx === -1) return [record, ...prev].slice(0, 20);
      const copy = [...prev];
      copy[idx] = record;
      return copy;
    });
  }, []);

  const runTx = useCallback(
    async (label: string, sendFn: () => Promise<Hash>): Promise<Hash | null> => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const base: TxRecord = { id, label, status: "signing", timestamp: Date.now() };
      upsert(base);

      try {
        const hash = await sendFn();
        upsert({ ...base, status: "pending", hash });
        const receipt = await sepoliaClient.waitForTransactionReceipt({ hash });
        if (receipt.status === "reverted") {
          upsert({
            ...base,
            status: "error",
            hash,
            error: "Transaction was mined but reverted on-chain.",
          });
          return null;
        }
        upsert({ ...base, status: "confirmed", hash });
        return hash;
      } catch (err) {
        upsert({ ...base, status: "error", error: formatWeb3Error(err) });
        return null;
      }
    },
    [upsert]
  );

  const clearHistory = useCallback(() => {
    setTransactions([]);
    setLatestTx(null);
  }, []);

  const dismissLatest = useCallback(() => setLatestTx(null), []);

  return (
    <TxContext.Provider value={{ transactions, latestTx, runTx, clearHistory, dismissLatest }}>
      {children}
    </TxContext.Provider>
  );
}

export function useTx(): TxContextValue {
  const ctx = useContext(TxContext);
  if (!ctx) throw new Error("useTx must be used inside TxProvider.");
  return ctx;
}
