import { describe, expect, it } from 'vitest';
import {
  computeCategoryTotals,
  computeMonthlyTrend,
  computeTopMerchants,
  computeTotals,
} from '../src/lib/analytics';
import type { CategorizedTransaction } from '../src/types/transaction';

const SAMPLE: CategorizedTransaction[] = [
  {
    id: '1',
    date: '2026-10-01',
    rawDate: '01/10/2026',
    description: 'UPI/SALARY/DEMO COMPANY',
    debit: 0,
    credit: 45000,
    type: 'credit',
    amount: 45000,
    merchant: 'Demo Company',
    category: 'Transfers',
  },
  {
    id: '2',
    date: '2026-10-03',
    rawDate: '03/10/2026',
    description: 'UPI/DEMO FOODS/demofood@upi',
    debit: 350,
    credit: 0,
    type: 'debit',
    amount: 350,
    merchant: 'Demo Foods',
    category: 'Food',
  },
  {
    id: '3',
    date: '2026-10-05',
    rawDate: '05/10/2026',
    description: 'UPI/DEMO STREAMING/stream@upi',
    debit: 199,
    credit: 0,
    type: 'debit',
    amount: 199,
    merchant: 'Demo Streaming',
    category: 'Bills',
  },
  {
    id: '4',
    date: '2026-11-05',
    rawDate: '05/11/2026',
    description: 'UPI/DEMO STREAMING/stream@upi',
    debit: 199,
    credit: 0,
    type: 'debit',
    amount: 199,
    merchant: 'Demo Streaming',
    category: 'Bills',
  },
];

describe('analytics', () => {
  it('computes totals accurately', () => {
    expect(computeTotals(SAMPLE)).toEqual({
      totalSpent: 748,
      totalReceived: 45000,
      net: 44252,
      count: 4,
    });
  });

  it('returns zeros for an empty list', () => {
    expect(computeTotals([])).toEqual({
      totalSpent: 0,
      totalReceived: 0,
      net: 0,
      count: 0,
    });
  });

  it('computes category totals sorted by spend (debits only)', () => {
    const categories = computeCategoryTotals(SAMPLE);
    expect(categories.map((c) => c.category)).toEqual(['Bills', 'Food']);
    expect(categories[0]).toMatchObject({ amount: 398, count: 2 });
    expect(categories[1]).toMatchObject({ amount: 350, count: 1 });
  });

  it('computes chronological monthly trend', () => {
    expect(computeMonthlyTrend(SAMPLE)).toEqual([
      { month: '2026-10', label: 'Oct 2026', spent: 549, received: 45000 },
      { month: '2026-11', label: 'Nov 2026', spent: 199, received: 0 },
    ]);
  });

  it('computes top merchants sorted by debit spend', () => {
    expect(computeTopMerchants(SAMPLE, 5)).toEqual([
      { merchant: 'Demo Streaming', amount: 398, count: 2 },
      { merchant: 'Demo Foods', amount: 350, count: 1 },
    ]);
  });
});
