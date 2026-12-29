import { useMemo } from 'react';
import { formatINR } from '../lib/analytics';
import type { FlaggedTransaction, FlagType } from '../types/transaction';

interface FlaggedAlertsProps {
  transactions: FlaggedTransaction[];
}

interface FlagGroup {
  type: FlagType;
  title: string;
  items: Array<{ tx: FlaggedTransaction; reason: string }>;
}

const FLAG_META: Record<FlagType, { title: string }> = {
  recurring: { title: 'Recurring payments' },
  duplicate: { title: 'Possible duplicates' },
  large: { title: 'Unusually large expenses' },
};

export function FlaggedAlerts({ transactions }: FlaggedAlertsProps) {
  const groups = useMemo<FlagGroup[]>(() => {
    const map: Record<FlagType, Array<{ tx: FlaggedTransaction; reason: string }>> = {
      recurring: [],
      duplicate: [],
      large: [],
    };

    for (const tx of transactions) {
      for (const flag of tx.flags) {
        map[flag.type].push({ tx, reason: flag.reason });
      }
    }

    return (['recurring', 'duplicate', 'large'] as FlagType[])
      .filter((type) => map[type].length > 0)
      .map((type) => ({
        type,
        title: FLAG_META[type].title,
        items: map[type],
      }));
  }, [transactions]);

  if (groups.length === 0) {
    return (
      <section className="card" aria-labelledby="alerts-heading">
        <h2 id="alerts-heading">Insights &amp; flags</h2>
        <p className="muted">
          No recurring payments, duplicates, or unusually large expenses detected.
        </p>
      </section>
    );
  }

  return (
    <section className="card" aria-labelledby="alerts-heading">
      <div>
        <h2 id="alerts-heading">Insights &amp; flags</h2>
        <p className="muted">
          Automatic checks run locally in your browser to highlight items worth reviewing.
        </p>
      </div>

      <div className="alerts-grid">
        {groups.map((group) => (
          <div key={group.type} className={`flag-panel flag-panel-${group.type}`}>
            <h3>
              {group.title}{' '}
              <span className="muted">({group.items.length})</span>
            </h3>
            <ul className="flag-list">
              {group.items.map(({ tx, reason }) => (
                <li key={`${group.type}-${tx.id}`}>
                  <div className="flag-item-head">
                    <strong>{tx.merchant}</strong>
                    <span className="num">{formatINR(tx.debit)}</span>
                  </div>
                  <div className="muted flag-item-meta">{tx.date}</div>
                  <div className="flag-item-reason">{reason}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
