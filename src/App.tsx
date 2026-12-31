import { useEffect, useMemo, useState } from 'react';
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

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'upi-spend-theme';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>(DEFAULT_CATEGORY_RULES);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const categorized = useMemo(
    () => categorizeTransactions(transactions, rules),
    [transactions, rules],
  );

  const flagged = useMemo(() => detectAnomalies(categorized), [categorized]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <p className="brand-eyebrow">Private Statement Ledger</p>
          <h1>UPI Spend Analyzer</h1>
          <p className="muted">Private, in-browser analysis of bank statement CSVs.</p>
        </div>
        <button
          type="button"
          className="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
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
