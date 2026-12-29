import { useMemo, useState } from 'react';
import { CategoryRulesEditor } from './components/CategoryRulesEditor';
import { CsvUploader } from './components/CsvUploader';
import { Dashboard } from './components/Dashboard';
import { TransactionTable } from './components/TransactionTable';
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

      {categorized.length > 0 && (
        <>
          <Dashboard transactions={categorized} />
          <TransactionTable transactions={categorized} />
        </>
      )}

      <CategoryRulesEditor rules={rules} onChange={setRules} />
    </main>
  );
}

export default App;
