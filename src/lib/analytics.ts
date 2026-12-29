import type { CategorizedTransaction, Category } from '../types/transaction';

export interface SpendTotals {
  totalSpent: number;
  totalReceived: number;
  net: number;
  count: number;
}

export interface CategoryTotal {
  category: Category;
  amount: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  month: string;
  label: string;
  spent: number;
  received: number;
}

export interface MerchantTotal {
  merchant: string;
  amount: number;
  count: number;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMonthLabel(isoMonth: string): string {
  const [year, month] = isoMonth.split('-');
  const monthIndex = Number(month) - 1;
  const shortName = MONTH_NAMES[monthIndex] ?? month;
  return `${shortName} ${year}`;
}

export function computeTotals(transactions: CategorizedTransaction[]): SpendTotals {
  let totalSpent = 0;
  let totalReceived = 0;

  for (const tx of transactions) {
    totalSpent += tx.debit;
    totalReceived += tx.credit;
  }

  return {
    totalSpent: roundCurrency(totalSpent),
    totalReceived: roundCurrency(totalReceived),
    net: roundCurrency(totalReceived - totalSpent),
    count: transactions.length,
  };
}

export function computeCategoryTotals(
  transactions: CategorizedTransaction[],
): CategoryTotal[] {
  const map = new Map<Category, { amount: number; count: number }>();
  let totalSpent = 0;

  for (const tx of transactions) {
    if (tx.debit <= 0) continue;
    totalSpent += tx.debit;
    const current = map.get(tx.category) ?? { amount: 0, count: 0 };
    map.set(tx.category, {
      amount: current.amount + tx.debit,
      count: current.count + 1,
    });
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: roundCurrency(data.amount),
      count: data.count,
      percentage: totalSpent > 0 ? roundCurrency((data.amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function computeMonthlyTrend(
  transactions: CategorizedTransaction[],
): MonthlyTrendPoint[] {
  const map = new Map<string, { spent: number; received: number }>();

  for (const tx of transactions) {
    const month = tx.date.slice(0, 7); // YYYY-MM
    if (!/^\d{4}-\d{2}$/.test(month)) continue;
    const current = map.get(month) ?? { spent: 0, received: 0 };
    map.set(month, {
      spent: current.spent + tx.debit,
      received: current.received + tx.credit,
    });
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      spent: roundCurrency(data.spent),
      received: roundCurrency(data.received),
    }));
}

export function computeTopMerchants(
  transactions: CategorizedTransaction[],
  limit = 5,
): MerchantTotal[] {
  const map = new Map<string, { amount: number; count: number }>();

  for (const tx of transactions) {
    if (tx.debit <= 0) continue;
    const current = map.get(tx.merchant) ?? { amount: 0, count: 0 };
    map.set(tx.merchant, {
      amount: current.amount + tx.debit,
      count: current.count + 1,
    });
  }

  return Array.from(map.entries())
    .map(([merchant, data]) => ({
      merchant,
      amount: roundCurrency(data.amount),
      count: data.count,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}
