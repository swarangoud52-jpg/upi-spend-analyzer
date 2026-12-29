import Papa from 'papaparse';
import type {
  ColumnMapping,
  ParsedTransaction,
  ParseTransactionsResult,
  RawCsvResult,
  RawCsvRow,
  RowError,
} from '../../types/transaction';

const HEADER_CANDIDATES: Record<keyof ColumnMapping, string[]> = {
  date: ['date', 'txn date', 'transaction date', 'value date', 'posting date'],
  description: ['description', 'narration', 'particulars', 'remarks', 'details', 'merchant'],
  debit: ['debit', 'withdrawal', 'withdrawal amt', 'debit amount', 'dr', 'paid out'],
  credit: ['credit', 'deposit', 'deposit amt', 'credit amount', 'cr', 'paid in'],
};

/**
 * Parse raw CSV text into headers and row objects using Papa Parse.
 * Returns clear error messages for empty files or malformed CSV.
 */
export function parseCsvText(csvText: string): RawCsvResult {
  const trimmed = csvText.trim();
  if (!trimmed) {
    return {
      headers: [],
      rows: [],
      errors: ['The CSV file is empty. Please upload a bank statement CSV or try sample data.'],
    };
  }

  const parsed = Papa.parse<RawCsvRow>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
    transform: (value) => value.trim(),
  });

  const headers = (parsed.meta.fields ?? []).filter((h) => h.length > 0);
  if (headers.length === 0) {
    return {
      headers: [],
      rows: [],
      errors: ['No column headers were found in this CSV file.'],
    };
  }

  const rows = parsed.data.filter((row) =>
    Object.values(row).some((value) => (value ?? '').trim().length > 0),
  );

  if (rows.length === 0) {
    return {
      headers,
      rows: [],
      errors: ['The CSV file has headers, but no transaction rows.'],
    };
  }

  const parseErrors = parsed.errors
    .filter((err) => err.type !== 'FieldMismatch' || err.code !== 'TooFewFields')
    .map((err) => `Row ${(err.row ?? 0) + 1}: ${err.message}`);

  return {
    headers,
    rows,
    errors: parseErrors,
  };
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Guess which CSV column matches Date, Description, Debit, and Credit.
 * Uses exact matches first, then partial matches so Indian bank variations work.
 */
export function detectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    date: null,
    description: null,
    debit: null,
    credit: null,
  };
  const used = new Set<string>();

  const fields = Object.keys(HEADER_CANDIDATES) as Array<keyof ColumnMapping>;

  // Pass 1: exact normalized match
  for (const field of fields) {
    const candidates = HEADER_CANDIDATES[field];
    const match = headers.find(
      (header) => !used.has(header) && candidates.includes(normalizeHeader(header)),
    );
    if (match) {
      mapping[field] = match;
      used.add(match);
    }
  }

  // Pass 2: substring match for headers like "Withdrawal Amt (INR)"
  for (const field of fields) {
    if (mapping[field]) continue;
    const candidates = HEADER_CANDIDATES[field];
    const match = headers.find((header) => {
      if (used.has(header)) return false;
      const normalized = normalizeHeader(header);
      return candidates.some((candidate) => normalized.includes(candidate));
    });
    if (match) {
      mapping[field] = match;
      used.add(match);
    }
  }

  return mapping;
}

/**
 * Parse a money string like "1,23,456.78", "₹ 350.00", or "" into a number.
 * Returns 0 for blank cells and null for invalid text.
 */
export function parseAmount(raw: string | undefined): number | null {
  if (raw === undefined) return 0;

  let cleaned = raw.trim();
  if (!cleaned) return 0;

  // Handle currency symbols/codes commonly seen in Indian statements.
  cleaned = cleaned.replace(/₹|rs\.?|inr/gi, '').trim();

  // Remove Indian or international thousands separators and spaces.
  cleaned = cleaned.replace(/[,\s]/g, '');

  // Reject anything that isn't a valid plain decimal number (optionally negative).
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return null;
  }

  return Math.abs(value);
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse common bank statement date formats into ISO "YYYY-MM-DD":
 * - DD/MM/YYYY or DD-MM-YYYY
 * - DD/MM/YY or DD-MM-YY
 * - YYYY-MM-DD or YYYY/MM/DD
 * Returns null if the string cannot be parsed or is not a real calendar date.
 */
export function parseDate(raw: string | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;

  // Match DD/MM/YYYY, DD-MM-YYYY, DD/MM/YY, DD-MM-YY
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/.exec(value);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    let year = Number(dmyMatch[3]);
    if (dmyMatch[3].length === 2) {
      year += year >= 70 ? 1900 : 2000;
    }
    if (!isValidCalendarDate(year, month, day)) return null;
    return formatIsoDate(year, month, day);
  }

  // Match YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(value);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (!isValidCalendarDate(year, month, day)) return null;
    return formatIsoDate(year, month, day);
  }

  return null;
}

/**
 * Convert raw CSV rows into typed transactions using the chosen column mapping.
 * Skips invalid rows and reports clear, row-numbered error reasons.
 */
export function mapRowsToTransactions(
  rows: RawCsvRow[],
  mapping: ColumnMapping,
): ParseTransactionsResult {
  const missing: string[] = [];
  if (!mapping.date) missing.push('Date');
  if (!mapping.description) missing.push('Description');
  if (!mapping.debit && !mapping.credit) missing.push('Debit or Credit');

  if (missing.length > 0) {
    return {
      transactions: [],
      errors: [],
      mappingError: `Please map the missing required column(s): ${missing.join(', ')}.`,
    };
  }

  const transactions: ParsedTransaction[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    const rawDate = mapping.date ? (row[mapping.date] ?? '') : '';
    const date = parseDate(rawDate);

    if (!date) {
      errors.push({
        rowNumber,
        reason: `Invalid or missing date: "${rawDate || '(empty)'}"`,
        rawRow: row,
      });
      return;
    }

    const description = mapping.description ? (row[mapping.description] ?? '').trim() : '';
    if (!description) {
      errors.push({
        rowNumber,
        reason: 'Missing description.',
        rawRow: row,
      });
      return;
    }

    const rawDebit = mapping.debit ? row[mapping.debit] : undefined;
    const rawCredit = mapping.credit ? row[mapping.credit] : undefined;
    const debit = parseAmount(rawDebit);
    const credit = parseAmount(rawCredit);

    if (debit === null) {
      errors.push({
        rowNumber,
        reason: `Invalid debit amount: "${rawDebit ?? ''}"`,
        rawRow: row,
      });
      return;
    }

    if (credit === null) {
      errors.push({
        rowNumber,
        reason: `Invalid credit amount: "${rawCredit ?? ''}"`,
        rawRow: row,
      });
      return;
    }

    if (debit === 0 && credit === 0) {
      errors.push({
        rowNumber,
        reason: 'Both debit and credit amounts are empty or zero.',
        rawRow: row,
      });
      return;
    }

    const isDebit = debit > 0;
    transactions.push({
      id: `${date}-${rowNumber}`,
      date,
      rawDate: rawDate.trim(),
      description,
      debit,
      credit,
      type: isDebit ? 'debit' : 'credit',
      amount: isDebit ? debit : credit,
    });
  });

  return {
    transactions,
    errors,
    mappingError: null,
  };
}
