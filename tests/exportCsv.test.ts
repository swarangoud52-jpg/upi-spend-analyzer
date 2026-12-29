import { describe, expect, it } from 'vitest';
import { sanitizeCsvCell, transactionsToCsv } from '../src/lib/exportCsv';
import type { FlaggedTransaction } from '../src/types/transaction';

describe('sanitizeCsvCell', () => {
  it('prefixes formula-injection triggers with a single quote', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-2*3')).toBe("'-2*3");
    expect(sanitizeCsvCell('@HYPERLINK("http://evil")')).toBe(
      `"'@HYPERLINK(""http://evil"")"`,
    );
    expect(sanitizeCsvCell('  =CMD()')).toBe("'  =CMD()");
    expect(sanitizeCsvCell('\t=1+1')).toBe("'\t=1+1");
  });

  it('escapes commas, double quotes, and newlines according to RFC 4180', () => {
    expect(sanitizeCsvCell('Cafe, "Best"')).toBe('"Cafe, ""Best"""');
    expect(sanitizeCsvCell('Line1\nLine2')).toBe('"Line1\nLine2"');
  });

  it('leaves normal values untouched', () => {
    expect(sanitizeCsvCell('Demo Foods')).toBe('Demo Foods');
    expect(sanitizeCsvCell(350)).toBe('350');
  });
});

describe('transactionsToCsv', () => {
  it('exports header row and sanitized transaction rows', () => {
    const txs: FlaggedTransaction[] = [
      {
        id: '1',
        date: '2026-10-12',
        rawDate: '12/10/2026',
        description: '=EVIL("payload")',
        debit: 350,
        credit: 0,
        type: 'debit',
        amount: 350,
        merchant: 'Demo Foods',
        category: 'Food',
        flags: [
          {
            type: 'duplicate',
            label: 'Duplicate',
            reason: 'Same amount within 1 day(s)',
          },
        ],
      },
    ];

    const csv = transactionsToCsv(txs);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'Date,Merchant,Category,Type,Debit,Credit,Flags,Flag Reasons,Description',
    );
    expect(lines[1]).toBe(
      `2026-10-12,Demo Foods,Food,debit,350.00,,Duplicate,Same amount within 1 day(s),"'=EVIL(""payload"")"`,
    );
  });
});
