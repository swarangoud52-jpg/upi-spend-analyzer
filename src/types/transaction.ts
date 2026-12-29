export type ColumnField = 'date' | 'description' | 'debit' | 'credit';

export interface ColumnMapping {
  date: string | null;
  description: string | null;
  debit: string | null;
  credit: string | null;
}

export type RawCsvRow = Record<string, string>;

export interface RawCsvResult {
  headers: string[];
  rows: RawCsvRow[];
  errors: string[];
}

export type TransactionType = 'debit' | 'credit';

export interface ParsedTransaction {
  id: string;
  /** Normalized ISO date (YYYY-MM-DD) for easy sorting and grouping. */
  date: string;
  /** Original date text from the CSV. */
  rawDate: string;
  description: string;
  debit: number;
  credit: number;
  type: TransactionType;
  /** Always positive; check `type` to know whether money went out or came in. */
  amount: number;
}

export interface RowError {
  /** 1-based data row number (excluding the header row). */
  rowNumber: number;
  reason: string;
  rawRow: RawCsvRow;
}

export interface ParseTransactionsResult {
  transactions: ParsedTransaction[];
  errors: RowError[];
  mappingError: string | null;
}

export type Category = 'Food' | 'Travel' | 'Bills' | 'Shopping' | 'Transfers' | 'Other';

export const CATEGORIES: readonly Category[] = [
  'Food',
  'Travel',
  'Bills',
  'Shopping',
  'Transfers',
  'Other',
];

export interface CategoryRule {
  category: Exclude<Category, 'Other'>;
  keywords: string[];
}

export interface CategorizedTransaction extends ParsedTransaction {
  merchant: string;
  category: Category;
}

export type FlagType = 'recurring' | 'duplicate' | 'large';

export interface TransactionFlag {
  type: FlagType;
  label: string;
  reason: string;
}

export interface FlaggedTransaction extends CategorizedTransaction {
  flags: TransactionFlag[];
}
