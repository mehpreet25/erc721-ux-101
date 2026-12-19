import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

export function formatWeb3Error(err: unknown): string {
  if (!err) return "Unknown error.";

  if (err instanceof BaseError) {
    const rejected = err.walk((e) => e instanceof UserRejectedRequestError);
    if (rejected) return "Transaction or request was rejected in your wallet.";

    const reverted = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const reason = reverted.reason || reverted.data?.errorName;
      if (reason) return `Contract reverted: ${reason}`;
      return "Contract execution reverted.";
    }

    return err.shortMessage || err.message;
  }

  if (err instanceof Error) {
    const msg = err.message;
    if (/user rejected|user denied|rejected the request/i.test(msg)) {
      return "Transaction or request was rejected in your wallet.";
    }
    if (/insufficient funds/i.test(msg)) {
      return "Insufficient Sepolia ETH to cover value and gas.";
    }
    if (msg.length > 220) {
      return `${msg.slice(0, 220)}…`;
    }
    return msg;
  }

  return String(err);
}
