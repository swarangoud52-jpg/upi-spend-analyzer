import type { FlaggedTransaction } from '../types/transaction';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula injection and apply RFC-4180 CSV escaping.
 * Any value starting with =, +, -, @, tab, or CR (even after leading spaces)
 * is prefixed with a single quote so Excel/Sheets treat it as plain text.
 */
export function sanitizeCsvCell(value: string | number): string {
  const raw = String(value);
  const trimmedStart = raw.replace(/^ +/, '');
  const safe =
    FORMULA_PREFIX.test(raw) || FORMULA_PREFIX.test(trimmedStart)
      ? `'${raw}`
      : raw;

  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Convert categorized & flagged transactions into a safe CSV string.
 */
export function transactionsToCsv(transactions: FlaggedTransaction[]): string {
  const headers = [
    'Date',
    'Merchant',
    'Category',
    'Type',
    'Debit',
    'Credit',
    'Flags',
    'Flag Reasons',
    'Description',
  ];

  const lines = [headers.map(sanitizeCsvCell).join(',')];

  for (const tx of transactions) {
    const row = [
      tx.date,
      tx.merchant,
      tx.category,
      tx.type,
      tx.debit > 0 ? tx.debit.toFixed(2) : '',
      tx.credit > 0 ? tx.credit.toFixed(2) : '',
      tx.flags.map((f) => f.label).join('; '),
      tx.flags.map((f) => f.reason).join('; '),
      tx.description,
    ];
    lines.push(row.map(sanitizeCsvCell).join(','));
  }

  return lines.join('\r\n');
}

/**
 * Trigger a browser-only CSV download without touching any server.
 */
export function downloadCsv(
  csvContent: string,
  filename = 'upi-spend-analyzed.csv',
): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
