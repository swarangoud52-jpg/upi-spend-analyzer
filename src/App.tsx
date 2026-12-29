import { useState } from 'react';
import { CsvUploader } from './components/CsvUploader';
import type { ParsedTransaction } from './types/transaction';

function App() {
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);

  return (
    <main className="app">
      <header className="app-header">
        <h1>UPI Spend Analyzer</h1>
        <p className="muted">Private, in-browser analysis of bank statement CSVs.</p>
      </header>

      <CsvUploader onTransactionsParsed={setTransactions} />

      {transactions.length > 0 && (
        <p className="muted status-text">
          Ready for categorization &amp; dashboard ({transactions.length} rows in memory).
        </p>
      )}
    </main>
  );
}

export default App;
