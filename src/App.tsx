import { useMemo, useState } from 'react';
import { CategoryRulesEditor } from './components/CategoryRulesEditor';
import { CsvUploader } from './components/CsvUploader';
import { Dashboard } from './components/Dashboard';
import { FlaggedAlerts } from './components/FlaggedAlerts';
import { TransactionTable } from './components/TransactionTable';
import {
  categorizeTransactions,
  DEFAULT_CATEGORY_RULES,
} from './lib/categorizer/categorizer';
import { detectAnomalies } from './lib/detector/anomalyDetector';
import type { CategoryRule, ParsedTransaction } from './types/transaction';

function App() {
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>(DEFAULT_CATEGORY_RULES);

  const categorized = useMemo(
    () => categorizeTransactions(transactions, rules),
    [transactions, rules],
  );

  const flagged = useMemo(() => detectAnomalies(categorized), [categorized]);

  return (
    <main className="app">
      <header className="app-header">
        <h1>UPI Spend Analyzer</h1>
        <p className="muted">Private, in-browser analysis of bank statement CSVs.</p>
      </header>

      <CsvUploader onTransactionsParsed={setTransactions} />

      {flagged.length > 0 && (
        <>
          <Dashboard transactions={flagged} />
          <FlaggedAlerts transactions={flagged} />
          <TransactionTable transactions={flagged} />
        </>
      )}

      <CategoryRulesEditor rules={rules} onChange={setRules} />
    </main>
  );
}

export default App;
