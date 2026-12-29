import { type ChangeEvent, useMemo, useState } from 'react';
import {
  detectColumnMapping,
  mapRowsToTransactions,
  parseCsvText,
} from '../lib/parser/csvParser';
import type {
  ColumnField,
  ColumnMapping,
  ParsedTransaction,
  RawCsvResult,
} from '../types/transaction';

interface CsvUploaderProps {
  onTransactionsParsed: (transactions: ParsedTransaction[]) => void;
}

const FIELD_LABELS: Record<ColumnField, string> = {
  date: 'Date',
  description: 'Description',
  debit: 'Debit (spent)',
  credit: 'Credit (received)',
};

const MAPPING_FIELDS: ColumnField[] = ['date', 'description', 'debit', 'credit'];

export function CsvUploader({ onTransactionsParsed }: CsvUploaderProps) {
  const [sourceName, setSourceName] = useState<string | null>(null);
  const [csvResult, setCsvResult] = useState<RawCsvResult | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: null,
    description: null,
    debit: null,
    credit: null,
  });
  const [loadError, setLoadError] = useState<string | null>(null);

  const parsedResult = useMemo(() => {
    if (!csvResult || csvResult.rows.length === 0) return null;
    return mapRowsToTransactions(csvResult.rows, mapping);
  }, [csvResult, mapping]);

  function loadCsvText(text: string, name: string) {
    setLoadError(null);
    const result = parseCsvText(text);
    setSourceName(name);
    setCsvResult(result);

    const detected = detectColumnMapping(result.headers);
    setMapping(detected);

    if (result.rows.length > 0) {
      const initial = mapRowsToTransactions(result.rows, detected);
      onTransactionsParsed(initial.transactions);
    } else {
      onTransactionsParsed([]);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv') && file.type && !file.type.includes('csv')) {
      setLoadError('Please select a .csv bank statement file.');
      setCsvResult(null);
      setSourceName(file.name);
      onTransactionsParsed([]);
      event.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      loadCsvText(text, file.name);
    } catch {
      setLoadError('Could not read the selected file. Please try another CSV.');
      onTransactionsParsed([]);
    } finally {
      event.target.value = '';
    }
  }

  async function handleSampleData() {
    setLoadError(null);
    try {
      const sampleUrl = `${import.meta.env.BASE_URL}sample-data/sample.csv`;
      const response = await fetch(sampleUrl);
      if (!response.ok) {
        throw new Error('Sample file not found');
      }
      const text = await response.text();
      loadCsvText(text, 'sample.csv');
    } catch {
      setLoadError('Could not load the sample CSV file.');
      onTransactionsParsed([]);
    }
  }

  function handleMappingChange(field: ColumnField, value: string) {
    const nextMapping: ColumnMapping = {
      ...mapping,
      [field]: value || null,
    };
    setMapping(nextMapping);

    if (csvResult && csvResult.rows.length > 0) {
      const next = mapRowsToTransactions(csvResult.rows, nextMapping);
      onTransactionsParsed(next.transactions);
    }
  }

  return (
    <section className="card" aria-labelledby="upload-heading">
      <div className="upload-header">
        <div>
          <h2 id="upload-heading">1. Load bank statement CSV</h2>
          <p className="muted">
            Files are parsed strictly in your browser. Nothing is uploaded anywhere.
          </p>
        </div>
        <div className="upload-actions">
          <label className="button button-primary">
            Upload CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          <button type="button" className="button" onClick={handleSampleData}>
            Try with sample data
          </button>
        </div>
      </div>

      {sourceName && (
        <p className="status-text">
          Loaded: <strong>{sourceName}</strong>
        </p>
      )}

      {loadError && (
        <div role="alert" className="alert alert-error">
          {loadError}
        </div>
      )}

      {csvResult && csvResult.errors.length > 0 && (
        <div role="alert" className="alert alert-error">
          <strong>CSV issues:</strong>
          <ul>
            {csvResult.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {csvResult && csvResult.headers.length > 0 && (
        <div className="mapping-section">
          <h3>2. Check column mapping</h3>
          <p className="muted">
            We auto-detected these columns. Change any dropdown if your bank uses different names.
          </p>
          <div className="mapping-grid">
            {MAPPING_FIELDS.map((field) => (
              <label key={field} className="mapping-field">
                <span>{FIELD_LABELS[field]}</span>
                <select
                  value={mapping[field] ?? ''}
                  onChange={(e) => handleMappingChange(field, e.target.value)}
                >
                  <option value="">-- Not mapped --</option>
                  {csvResult.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {parsedResult?.mappingError && (
        <div role="alert" className="alert alert-error">
          {parsedResult.mappingError}
        </div>
      )}

      {parsedResult && parsedResult.errors.length > 0 && (
        <div role="alert" className="alert alert-warning">
          <strong>
            Skipped {parsedResult.errors.length} invalid row
            {parsedResult.errors.length === 1 ? '' : 's'}:
          </strong>
          <ul>
            {parsedResult.errors.slice(0, 5).map((err) => (
              <li key={err.rowNumber}>
                Row {err.rowNumber}: {err.reason}
              </li>
            ))}
          </ul>
          {parsedResult.errors.length > 5 && (
            <p className="muted">And {parsedResult.errors.length - 5} more…</p>
          )}
        </div>
      )}

      {parsedResult && parsedResult.transactions.length > 0 && (
        <div className="preview-section">
          <h3>
            Parsed {parsedResult.transactions.length} transaction
            {parsedResult.transactions.length === 1 ? '' : 's'}
          </h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th className="num">Debit</th>
                  <th className="num">Credit</th>
                </tr>
              </thead>
              <tbody>
                {parsedResult.transactions.slice(0, 10).map((tx) => (
                  <tr key={tx.id}>
                    <td>{tx.date}</td>
                    <td>{tx.description}</td>
                    <td className="num">{tx.debit > 0 ? `₹${tx.debit.toLocaleString('en-IN')}` : '—'}</td>
                    <td className="num">{tx.credit > 0 ? `₹${tx.credit.toLocaleString('en-IN')}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
