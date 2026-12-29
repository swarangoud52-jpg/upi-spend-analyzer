import { useMemo, useState } from 'react';
import { CategoryRulesEditor } from './components/CategoryRulesEditor';
import { CsvUploader } from './components/CsvUploader';
import {
  categorizeTransactions,
  DEFAULT_CATEGORY_RULES,
} from './lib/categorizer/categorizer';
import type { CategoryRule, ParsedTransaction } from './types/transaction';

function App() {
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>(DEFAULT_CATEGORY_RULES);

  const categorized = useMemo(
    () => categorizeTransactions(transactions, rules),
    [transactions, rules],
  );

  return (
    <main className="app">
      <header className="app-header">
        <h1>UPI Spend Analyzer</h1>
        <p className="muted">Private, in-browser analysis of bank statement CSVs.</p>
      </header>

      <CsvUploader onTransactionsParsed={setTransactions} />

      <CategoryRulesEditor rules={rules} onChange={setRules} />

      {categorized.length > 0 && (
        <section className="card" aria-labelledby="categorized-heading">
          <h2 id="categorized-heading">
            Categorized preview ({categorized.length} transaction
            {categorized.length === 1 ? '' : 's'})
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th className="num">Debit</th>
                  <th className="num">Credit</th>
                </tr>
              </thead>
              <tbody>
                {categorized.map((tx) => (
                  <tr key={tx.id}>
                    <td>{tx.date}</td>
                    <td>{tx.merchant}</td>
                    <td>
                      <span className="badge">{tx.category}</span>
                    </td>
                    <td className="num">
                      {tx.debit > 0 ? `₹${tx.debit.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="num">
                      {tx.credit > 0 ? `₹${tx.credit.toLocaleString('en-IN')}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

export default App;
