import { describe, expect, it } from 'vitest';
import {
  categorizeTransaction,
  categorizeTransactions,
  DEFAULT_CATEGORY_RULES,
  parseKeywordsInput,
} from '../src/lib/categorizer/categorizer';
import { extractMerchant } from '../src/lib/categorizer/merchantExtractor';
import type { CategoryRule, ParsedTransaction } from '../src/types/transaction';

describe('extractMerchant', () => {
  it('extracts merchant names from sample UPI descriptions', () => {
    expect(extractMerchant('UPI/SALARY/DEMO COMPANY')).toBe('Demo Company');
    expect(extractMerchant('UPI/DEMO FOODS/demofood@upi')).toBe('Demo Foods');
    expect(extractMerchant('UPI/DEMO STREAMING/stream@upi')).toBe('Demo Streaming');
    expect(extractMerchant('UPI/DEMO CABS/cabs@upi')).toBe('Demo Cabs');
    expect(extractMerchant('UPI/DEMO ELECTRICITY/power@upi')).toBe('Demo Electricity');
    expect(extractMerchant('UPI/DEMO STORE/store@upi')).toBe('Demo Store');
  });

  it('skips UPI noise prefixes, bank codes, and reference numbers', () => {
    expect(extractMerchant('UPI/DR/423456789012/SWIGGY/HDFC/swiggy@axisbank/Pay')).toBe('Swiggy');
  });

  it('falls back to cleaning the UPI handle when no readable part exists', () => {
    expect(extractMerchant('UPI/john.doe@okicici')).toBe('John Doe');
    expect(extractMerchant('coffee_shop@upi')).toBe('Coffee Shop');
  });

  it('handles blank and non-UPI descriptions cleanly', () => {
    expect(extractMerchant('   ')).toBe('Unknown');
    expect(extractMerchant('LOCAL BAKERY CARD')).toBe('Local Bakery Card');
  });
});

describe('parseKeywordsInput', () => {
  it('trims, lowercases, and deduplicates comma-separated keywords', () => {
    expect(parseKeywordsInput(' Swiggy, ZOMATO, , swiggy , Cafe ')).toEqual([
      'swiggy',
      'zomato',
      'cafe',
    ]);
  });
});

describe('categorizeTransaction', () => {
  it('categorizes transactions across all default categories', () => {
    expect(categorizeTransaction({ description: 'UPI/SALARY/DEMO COMPANY' })).toBe('Transfers');
    expect(categorizeTransaction({ description: 'UPI/DEMO FOODS/demofood@upi' })).toBe('Food');
    expect(categorizeTransaction({ description: 'UPI/DEMO CABS/cabs@upi' })).toBe('Travel');
    expect(categorizeTransaction({ description: 'UPI/DEMO ELECTRICITY/power@upi' })).toBe('Bills');
    expect(categorizeTransaction({ description: 'UPI/DEMO STORE/store@upi' })).toBe('Shopping');
  });

  it('falls back to Other when no keywords match', () => {
    expect(categorizeTransaction({ description: 'UPI/MYSTERY VENDOR/xyz@upi' })).toBe('Other');
  });

  it('respects custom editable keyword rules', () => {
    const customRules: CategoryRule[] = [
      { category: 'Food', keywords: ['mystery vendor'] },
      ...DEFAULT_CATEGORY_RULES,
    ];
    expect(
      categorizeTransaction({ description: 'UPI/MYSTERY VENDOR/xyz@upi' }, undefined, customRules),
    ).toBe('Food');
  });
});

describe('categorizeTransactions', () => {
  it('enriches parsed transactions with merchant and category', () => {
    const parsed: ParsedTransaction[] = [
      {
        id: '2026-10-03-1',
        date: '2026-10-03',
        rawDate: '03/10/2026',
        description: 'UPI/DEMO FOODS/demofood@upi',
        debit: 350,
        credit: 0,
        type: 'debit',
        amount: 350,
      },
    ];

    const result = categorizeTransactions(parsed);
    expect(result[0].merchant).toBe('Demo Foods');
    expect(result[0].category).toBe('Food');
  });
});
