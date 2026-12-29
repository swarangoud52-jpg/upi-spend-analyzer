import type {
  CategorizedTransaction,
  Category,
  CategoryRule,
  ParsedTransaction,
} from '../../types/transaction';
import { extractMerchant } from './merchantExtractor';

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Food',
    keywords: [
      'food',
      'swiggy',
      'zomato',
      'restaurant',
      'cafe',
      'coffee',
      'dining',
      'pizza',
      'burger',
      'bakery',
      'grocery',
      'blinkit',
      'zepto',
      'instamart',
    ],
  },
  {
    category: 'Travel',
    keywords: [
      'cab',
      'uber',
      'ola',
      'rapido',
      'metro',
      'rail',
      'irctc',
      'flight',
      'airline',
      'fuel',
      'petrol',
      'diesel',
      'toll',
      'fastag',
      'travel',
    ],
  },
  {
    category: 'Bills',
    keywords: [
      'electricity',
      'power',
      'water',
      'gas',
      'broadband',
      'wifi',
      'fiber',
      'recharge',
      'mobile',
      'airtel',
      'jio',
      'bill',
      'streaming',
      'netflix',
      'spotify',
      'hotstar',
      'rent',
      'insurance',
    ],
  },
  {
    category: 'Shopping',
    keywords: [
      'store',
      'mart',
      'amazon',
      'flipkart',
      'myntra',
      'ajio',
      'mall',
      'shop',
      'retail',
      'electronics',
    ],
  },
  {
    category: 'Transfers',
    keywords: [
      'transfer',
      'salary',
      'neft',
      'imps',
      'rtgs',
      'friend',
      'family',
      'self',
      'sent to',
      'upi lite',
    ],
  },
];

/**
 * Convert a comma-separated keyword string into a clean list of unique lowercase keywords.
 */
export function parseKeywordsInput(input: string): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];

  for (const part of input.split(',')) {
    const cleaned = part.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    keywords.push(cleaned);
  }

  return keywords;
}

/**
 * Assign a category to a transaction by matching rule keywords (case-insensitive)
 * against the extracted merchant and full description. Falls back to "Other".
 */
export function categorizeTransaction(
  transaction: Pick<ParsedTransaction, 'description'>,
  merchant: string = extractMerchant(transaction.description),
  rules: CategoryRule[] = DEFAULT_CATEGORY_RULES,
): Category {
  const haystack = `${merchant} ${transaction.description}`.toLowerCase();

  for (const rule of rules) {
    const matched = rule.keywords.some((rawKeyword) => {
      const keyword = rawKeyword.trim().toLowerCase();
      return keyword.length > 0 && haystack.includes(keyword);
    });
    if (matched) {
      return rule.category;
    }
  }

  return 'Other';
}

/**
 * Enrich parsed transactions with extracted merchant names and categories.
 */
export function categorizeTransactions(
  transactions: ParsedTransaction[],
  rules: CategoryRule[] = DEFAULT_CATEGORY_RULES,
): CategorizedTransaction[] {
  return transactions.map((tx) => {
    const merchant = extractMerchant(tx.description);
    const category = categorizeTransaction(tx, merchant, rules);
    return {
      ...tx,
      merchant,
      category,
    };
  });
}
