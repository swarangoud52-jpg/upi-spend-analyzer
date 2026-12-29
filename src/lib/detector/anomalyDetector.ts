import { formatINR } from '../analytics';
import type {
  CategorizedTransaction,
  FlaggedTransaction,
  TransactionFlag,
} from '../../types/transaction';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseIsoUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function diffDays(dateA: string, dateB: string): number {
  return Math.abs(parseIsoUtc(dateA) - parseIsoUtc(dateB)) / MS_PER_DAY;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function amountsRoughlyEqual(a: number, b: number, toleranceRatio = 0.05): boolean {
  const maxVal = Math.max(a, b);
  if (maxVal === 0) return true;
  return Math.abs(a - b) / maxVal <= toleranceRatio;
}

function pushFlag(
  flagMap: Map<string, TransactionFlag[]>,
  id: string,
  flag: TransactionFlag,
): void {
  const list = flagMap.get(id) ?? [];
  list.push(flag);
  flagMap.set(id, list);
}

/**
 * Detect recurring debit payments: same merchant with similar amount (±5%)
 * across 2+ different calendar months (or roughly monthly/weekly spacing).
 */
export function detectRecurring(
  transactions: CategorizedTransaction[],
): Map<string, TransactionFlag> {
  const flags = new Map<string, TransactionFlag>();
  const byMerchant = new Map<string, CategorizedTransaction[]>();

  for (const tx of transactions) {
    if (tx.debit <= 0) continue;
    const key = tx.merchant.trim().toLowerCase();
    const list = byMerchant.get(key) ?? [];
    list.push(tx);
    byMerchant.set(key, list);
  }

  for (const group of byMerchant.values()) {
    if (group.length < 2) continue;

    // Cluster transactions with roughly equal amounts (±5%).
    const clusters: CategorizedTransaction[][] = [];
    for (const tx of group) {
      const existing = clusters.find((cluster) =>
        amountsRoughlyEqual(cluster[0].debit, tx.debit),
      );
      if (existing) {
        existing.push(tx);
      } else {
        clusters.push([tx]);
      }
    }

    for (const cluster of clusters) {
      if (cluster.length < 2) continue;
      const distinctMonths = new Set(cluster.map((tx) => tx.date.slice(0, 7)));
      if (distinctMonths.size >= 2) {
        const merchant = cluster[0].merchant;
        const avgAmount =
          cluster.reduce((sum, tx) => sum + tx.debit, 0) / cluster.length;
        const reason = `Paid ${formatINR(Math.round(avgAmount * 100) / 100)} to ${merchant} across ${distinctMonths.size} months (possible recurring payment).`;
        for (const tx of cluster) {
          flags.set(tx.id, {
            type: 'recurring',
            label: 'Recurring',
            reason,
          });
        }
      }
    }
  }

  return flags;
}

/**
 * Detect possible duplicate debit payments: same merchant, exact same amount,
 * and occurring on the same day or within 1 day of each other.
 */
export function detectDuplicates(
  transactions: CategorizedTransaction[],
  maxDayGap = 1,
): Map<string, TransactionFlag> {
  const flags = new Map<string, TransactionFlag>();
  const byKey = new Map<string, CategorizedTransaction[]>();

  for (const tx of transactions) {
    if (tx.debit <= 0) continue;
    const key = `${tx.merchant.trim().toLowerCase()}|${tx.debit.toFixed(2)}`;
    const list = byKey.get(key) ?? [];
    list.push(tx);
    byKey.set(key, list);
  }

  for (const group of byKey.values()) {
    if (group.length < 2) continue;

    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date));
    const matchedIds = new Set<string>();

    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (diffDays(sorted[i].date, sorted[j].date) <= maxDayGap) {
          matchedIds.add(sorted[i].id);
          matchedIds.add(sorted[j].id);
        }
      }
    }

    if (matchedIds.size >= 2) {
      const sample = sorted.find((tx) => matchedIds.has(tx.id))!;
      const reason = `Same amount (${formatINR(sample.debit)}) to ${sample.merchant} within ${maxDayGap} day(s) (${matchedIds.size} matching transactions).`;
      for (const id of matchedIds) {
        flags.set(id, {
          type: 'duplicate',
          label: 'Duplicate',
          reason,
        });
      }
    }
  }

  return flags;
}

/**
 * Detect unusually large debit expenses using the median (robust against outliers).
 * Requires at least 4 debit transactions and flags amounts >= max(3 × median, minThreshold).
 */
export function detectLargeExpenses(
  transactions: CategorizedTransaction[],
  multiplier = 3,
  minThreshold = 2000,
): Map<string, TransactionFlag> {
  const flags = new Map<string, TransactionFlag>();
  const debits = transactions.filter((tx) => tx.debit > 0);
  if (debits.length < 4) return flags;

  const med = median(debits.map((tx) => tx.debit));
  const threshold = Math.max(med * multiplier, minThreshold);

  for (const tx of debits) {
    if (tx.debit >= threshold) {
      const ratio = med > 0 ? (tx.debit / med).toFixed(1) : null;
      const reason = ratio
        ? `${formatINR(tx.debit)} is ${ratio}× your median expense of ${formatINR(Math.round(med * 100) / 100)}.`
        : `${formatINR(tx.debit)} exceeds the ${formatINR(threshold)} threshold.`;
      flags.set(tx.id, {
        type: 'large',
        label: 'Large expense',
        reason,
      });
    }
  }

  return flags;
}

/**
 * Run all anomaly detectors and attach any flags (with reasons) to each transaction.
 */
export function detectAnomalies(
  transactions: CategorizedTransaction[],
): FlaggedTransaction[] {
  const flagMap = new Map<string, TransactionFlag[]>();

  for (const [id, flag] of detectRecurring(transactions)) {
    pushFlag(flagMap, id, flag);
  }
  for (const [id, flag] of detectDuplicates(transactions)) {
    pushFlag(flagMap, id, flag);
  }
  for (const [id, flag] of detectLargeExpenses(transactions)) {
    pushFlag(flagMap, id, flag);
  }

  return transactions.map((tx) => ({
    ...tx,
    flags: flagMap.get(tx.id) ?? [],
  }));
}
