import { useTx } from "../context/TxContext";
import { txExplorerUrl } from "../lib/contracts";

export function TxHistory() {
  const { transactions, clearHistory } = useTx();

  if (transactions.length === 0) {
    return null;
  }

  return (
    <section className="card tx-history">
      <div className="section-head">
        <h2>Recent Transactions</h2>
        <button className="btn btn-sm" onClick={clearHistory}>
          Clear
        </button>
      </div>
      <ul className="tx-list">
        {transactions.map((tx) => (
          <li key={tx.id} className={`tx-item tx-${tx.status}`}>
            <div>
              <strong>{tx.label}</strong>
              <span className={`badge badge-${tx.status}`}>{tx.status}</span>
              {tx.error && <p className="tx-error">{tx.error}</p>}
            </div>
            {tx.hash && (
              <a href={txExplorerUrl(tx.hash)} target="_blank" rel="noreferrer" className="tx-link">
                Etherscan ↗
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
