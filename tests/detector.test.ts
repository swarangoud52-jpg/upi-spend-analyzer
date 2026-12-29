import { describe, expect, it } from 'vitest';
import {
  detectAnomalies,
  detectDuplicates,
  detectLargeExpenses,
  detectRecurring,
} from '../src/lib/detector/anomalyDetector';
import type { CategorizedTransaction } from '../src/types/transaction';

function makeTx(
  id: string,
  date: string,
  merchant: string,
  debit: number,
  credit = 0,
): CategorizedTransaction {
  return {
    id,
    date,
    rawDate: date,
    description: `UPI/${merchant}`,
    debit,
    credit,
    type: debit > 0 ? 'debit' : 'credit',
    amount: debit > 0 ? debit : credit,
    merchant,
    category: 'Other',
  };
}

describe('anomalyDetector', () => {
  it('flags recurring payments across different months with a reason', () => {
    const txs = [
      makeTx('1', '2026-10-05', 'Demo Streaming', 199),
      makeTx('2', '2026-11-05', 'Demo Streaming', 199),
      makeTx('3', '2026-12-05', 'Demo Streaming', 199),
      makeTx('4', '2026-10-12', 'Demo Foods', 350),
      makeTx('5', '2026-10-12', 'Demo Foods', 350),
    ];

    const flags = detectRecurring(txs);
    expect(flags.size).toBe(3);
    expect(flags.get('1')?.label).toBe('Recurring');
    expect(flags.get('1')?.reason).toMatch(/3 months/i);
    // Same-day Demo Foods should NOT be flagged as recurring
    expect(flags.has('4')).toBe(false);
    expect(flags.has('5')).toBe(false);
  });

  it('flags possible duplicates on the same day or next day', () => {
    const txs = [
      makeTx('1', '2026-10-12', 'Demo Foods', 350),
      makeTx('2', '2026-10-12', 'Demo Foods', 350),
      makeTx('3', '2026-10-20', 'Demo Foods', 350), // 8 days later, not duplicate
    ];

    const flags = detectDuplicates(txs);
    expect(flags.size).toBe(2);
    expect(flags.get('1')?.label).toBe('Duplicate');
    expect(flags.get('2')?.label).toBe('Duplicate');
    expect(flags.has('3')).toBe(false);
  });

  it('flags unusually large expenses compared to the median debit', () => {
    const txs = [
      makeTx('1', '2026-10-03', 'Demo Foods', 350),
      makeTx('2', '2026-10-05', 'Demo Streaming', 199),
      makeTx('3', '2026-10-08', 'Demo Cabs', 220),
      makeTx('4', '2026-10-18', 'Demo Electricity', 1240),
      makeTx('5', '2026-10-25', 'Demo Store', 8999),
    ];

    const flags = detectLargeExpenses(txs);
    expect(flags.size).toBe(1);
    expect(flags.get('5')?.label).toBe('Large expense');
    expect(flags.get('5')?.reason).toMatch(/median/i);
  });

  it('does not flag large expenses when fewer than 4 debits exist', () => {
    const txs = [
      makeTx('1', '2026-10-01', 'Shop', 100),
      makeTx('2', '2026-10-02', 'Shop', 5000),
    ];
    expect(detectLargeExpenses(txs).size).toBe(0);
  });

  it('combines all flags cleanly in detectAnomalies', () => {
    const txs = [
      makeTx('sal', '2026-10-01', 'Demo Company', 0, 45000),
      makeTx('f1', '2026-10-03', 'Demo Foods', 350),
      makeTx('s1', '2026-10-05', 'Demo Streaming', 199),
      makeTx('c1', '2026-10-08', 'Demo Cabs', 220),
      makeTx('f2', '2026-10-12', 'Demo Foods', 350),
      makeTx('f3', '2026-10-12', 'Demo Foods', 350),
      makeTx('e1', '2026-10-18', 'Demo Electricity', 1240),
      makeTx('st1', '2026-10-25', 'Demo Store', 8999),
      makeTx('s2', '2026-11-05', 'Demo Streaming', 199),
      makeTx('s3', '2026-12-05', 'Demo Streaming', 199),
    ];

    const flagged = detectAnomalies(txs);
    const byId = new Map(flagged.map((tx) => [tx.id, tx.flags.map((f) => f.type)]));

    expect(byId.get('sal')).toEqual([]);
    expect(byId.get('s1')).toEqual(['recurring']);
    expect(byId.get('f2')).toEqual(['duplicate']);
    expect(byId.get('f3')).toEqual(['duplicate']);
    expect(byId.get('st1')).toEqual(['large']);
  });
});
