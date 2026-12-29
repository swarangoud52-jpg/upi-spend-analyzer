import { useMemo, useState } from 'react';
import { formatINR } from '../lib/analytics';
import { downloadCsv, transactionsToCsv } from '../lib/exportCsv';
import {
  CATEGORIES,
  type Category,
  type FlaggedTransaction,
} from '../types/transaction';

interface TransactionTableProps {
  transactions: FlaggedTransaction[];
}

type TypeFilter = 'all' | 'debit' | 'credit';

export function TransactionTable({ transactions }: TransactionTableProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (flaggedOnly && tx.flags.length === 0) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (!query) return true;
        return (
          tx.merchant.toLowerCase().includes(query) ||
          tx.description.toLowerCase().includes(query) ||
          tx.category.toLowerCase().includes(query) ||
          tx.date.includes(query) ||
          tx.flags.some(
            (flag) =>
              flag.label.toLowerCase().includes(query) ||
              flag.reason.toLowerCase().includes(query),
          )
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, search, categoryFilter, typeFilter, flaggedOnly]);

  function handleExport() {
    const csv = transactionsToCsv(filtered);
    downloadCsv(csv, 'upi-spend-analyzed.csv');
  }

  return (
    <section className="card" aria-labelledby="transactions-heading">
      <div className="upload-header">
        <h2 id="transactions-heading">
          Transactions ({filtered.length} of {transactions.length})
        </h2>
        <div className="table-header-actions">
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={flaggedOnly}
              onChange={(e) => setFlaggedOnly(e.target.checked)}
            />
            Flagged only
          </label>
          <button
            type="button"
            className="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="table-controls">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search merchant, description, category, flag, or date…"
          aria-label="Search transactions"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | Category)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
          aria-label="Filter by transaction type"
        >
          <option value="all">All types</option>
          <option value="debit">Debits (spent)</option>
          <option value="credit">Credits (received)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="muted">No transactions match your current search or filters.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant</th>
                <th>Category</th>
                <th>Flags</th>
                <th>Description</th>
                <th className="num">Debit</th>
                <th className="num">Credit</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx) => (
                <tr key={tx.id}>
                  <td className="nowrap">{tx.date}</td>
                  <td>{tx.merchant}</td>
                  <td>
                    <span className="badge">{tx.category}</span>
                  </td>
                  <td>
                    {tx.flags.length === 0 ? (
                      <span className="muted">—</span>
                    ) : (
                      <div className="flag-badges">
                        {tx.flags.map((flag) => (
                          <span
                            key={flag.type}
                            className={`badge badge-${flag.type}`}
                            title={flag.reason}
                          >
                            {flag.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="desc-cell" title={tx.description}>
                    {tx.description}
                  </td>
                  <td className="num stat-debit">
                    {tx.debit > 0 ? formatINR(tx.debit) : '—'}
                  </td>
                  <td className="num stat-credit">
                    {tx.credit > 0 ? formatINR(tx.credit) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
