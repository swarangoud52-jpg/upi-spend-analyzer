import { describe, expect, it } from 'vitest';
import {
  detectColumnMapping,
  mapRowsToTransactions,
  parseAmount,
  parseCsvText,
  parseDate,
} from '../src/lib/parser/csvParser';

describe('parseCsvText', () => {
  it('returns an error for empty or whitespace-only input', () => {
    expect(parseCsvText('').errors[0]).toMatch(/empty/i);
    expect(parseCsvText('   \n  ').rows).toHaveLength(0);
  });

  it('returns an error when headers exist but there are no rows', () => {
    const result = parseCsvText('Date,Description,Debit,Credit\n');
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toMatch(/no transaction rows/i);
  });

  it('parses headers, quoted Indian amounts, and rows', () => {
    const csv = [
      'Date,Description,Debit,Credit',
      '01/10/2026,UPI/SALARY/DEMO COMPANY,,"45,000.00"',
      '18/10/2026,UPI/DEMO ELECTRICITY/power@upi,"1,240.00",',
    ].join('\n');

    const result = parseCsvText(csv);
    expect(result.errors).toEqual([]);
    expect(result.headers).toEqual(['Date', 'Description', 'Debit', 'Credit']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].Credit).toBe('45,000.00');
  });
});

describe('detectColumnMapping', () => {
  it('detects standard headers', () => {
    expect(detectColumnMapping(['Date', 'Description', 'Debit', 'Credit'])).toEqual({
      date: 'Date',
      description: 'Description',
      debit: 'Debit',
      credit: 'Credit',
    });
  });

  it('detects common Indian bank header variations', () => {
    expect(
      detectColumnMapping(['Txn Date', 'Narration', 'Withdrawal Amt.', 'Deposit Amt.']),
    ).toEqual({
      date: 'Txn Date',
      description: 'Narration',
      debit: 'Withdrawal Amt.',
      credit: 'Deposit Amt.',
    });
  });

  it('leaves unrecognized fields as null', () => {
    expect(detectColumnMapping(['Timestamp', 'Memo'])).toEqual({
      date: null,
      description: null,
      debit: null,
      credit: null,
    });
  });
});

describe('parseAmount', () => {
  it('handles Indian comma grouping and currency symbols', () => {
    expect(parseAmount('1,23,456.78')).toBe(123456.78);
    expect(parseAmount('₹ 1,240.00')).toBe(1240);
    expect(parseAmount('Rs. 350')).toBe(350);
  });

  it('returns 0 for blank values', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('   ')).toBe(0);
    expect(parseAmount(undefined)).toBe(0);
  });

  it('returns null for invalid text', () => {
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('12.34.56')).toBeNull();
  });
});

describe('parseDate', () => {
  it('parses DD/MM/YYYY and DD-MM-YY formats', () => {
    expect(parseDate('05/10/2026')).toBe('2026-10-05');
    expect(parseDate('05-10-26')).toBe('2026-10-05');
    expect(parseDate('1/2/2026')).toBe('2026-02-01');
  });

  it('parses ISO YYYY-MM-DD format', () => {
    expect(parseDate('2026-12-29')).toBe('2026-12-29');
  });

  it('rejects impossible calendar dates', () => {
    expect(parseDate('31/02/2026')).toBeNull();
    expect(parseDate('32/01/2026')).toBeNull();
    expect(parseDate('not-a-date')).toBeNull();
  });
});

describe('mapRowsToTransactions', () => {
  it('returns a mappingError when required columns are missing', () => {
    const result = mapRowsToTransactions(
      [{ Date: '01/10/2026', Notes: 'Test' }],
      { date: 'Date', description: null, debit: null, credit: null },
    );
    expect(result.transactions).toHaveLength(0);
    expect(result.mappingError).toMatch(/Description/);
    expect(result.mappingError).toMatch(/Debit or Credit/);
  });

  it('maps valid rows and reports bad rows with clear reasons', () => {
    const rows = [
      { Date: '01/10/2026', Description: 'UPI/SALARY/DEMO', Debit: '', Credit: '45,000.00' },
      { Date: '03/10/2026', Description: 'UPI/DEMO FOODS', Debit: '350.00', Credit: '' },
      { Date: '31/02/2026', Description: 'Bad date row', Debit: '100', Credit: '' },
      { Date: '04/10/2026', Description: 'Bad amount row', Debit: 'nope', Credit: '' },
      { Date: '05/10/2026', Description: 'Zero row', Debit: '', Credit: '' },
    ];

    const result = mapRowsToTransactions(rows, {
      date: 'Date',
      description: 'Description',
      debit: 'Debit',
      credit: 'Credit',
    });

    expect(result.mappingError).toBeNull();
    expect(result.transactions).toHaveLength(2);
    expect(result.transactions[0]).toMatchObject({
      date: '2026-10-01',
      type: 'credit',
      amount: 45000,
    });
    expect(result.transactions[1]).toMatchObject({
      date: '2026-10-03',
      type: 'debit',
      amount: 350,
    });

    expect(result.errors).toHaveLength(3);
    expect(result.errors[0].rowNumber).toBe(3);
    expect(result.errors[0].reason).toMatch(/date/i);
    expect(result.errors[1].rowNumber).toBe(4);
    expect(result.errors[1].reason).toMatch(/debit/i);
    expect(result.errors[2].rowNumber).toBe(5);
    expect(result.errors[2].reason).toMatch(/empty or zero/i);
  });
});
