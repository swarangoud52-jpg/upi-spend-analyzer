const NOISE_TOKENS = new Set([
  'upi',
  'upiar',
  'upii',
  'dr',
  'cr',
  'imps',
  'neft',
  'rtgs',
  'pos',
  'atm',
  'pay',
  'payment',
  'txn',
  'ref',
  'remarks',
  'salary',
  'rev',
  'transfer',
]);

function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

function isReferenceNumber(token: string): boolean {
  // Pure digits or very long alphanumeric reference IDs (e.g. 423456789012 or TXN9823412345)
  if (/^\d+$/.test(token)) return true;
  if (/^[a-z0-9]{10,}$/i.test(token) && /\d{5,}/.test(token)) return true;
  return false;
}

function isNoiseToken(token: string): boolean {
  const lower = token.toLowerCase();
  if (NOISE_TOKENS.has(lower)) return true;
  if (isReferenceNumber(token)) return true;
  // Short all-caps bank codes like HDF, SBIN, UTIB, ICICI when seen in slash-separated UPI strings
  if (/^[a-z]{4}$/i.test(token) && lower === 'hdfc') return true;
  return false;
}

function nameFromVpa(vpa: string): string {
  const localPart = vpa.split('@')[0] ?? '';
  const cleaned = localPart.replace(/[._-]+/g, ' ').replace(/\d{4,}/g, '').trim();
  return cleaned ? toTitleCase(cleaned) : vpa;
}

/**
 * Extract a clean merchant or payee name from a bank/UPI description.
 *
 * Examples:
 * - "UPI/DEMO FOODS/demofood@upi" -> "Demo Foods"
 * - "UPI/SALARY/DEMO COMPANY" -> "Demo Company"
 * - "UPI/DR/423456789012/SWIGGY/HDFC/swiggy@axisbank/Pay" -> "Swiggy"
 * - "UPI/john.doe@okicici" -> "John Doe"
 */
export function extractMerchant(description: string): string {
  const trimmed = description.trim();
  if (!trimmed) return 'Unknown';

  // Split slash-separated UPI narrations into parts.
  if (trimmed.includes('/')) {
    const parts = trimmed
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean);

    // Prefer the first meaningful human-readable part (not a UPI ID, not noise, not a ref number).
    const readable = parts.find(
      (part) => !part.includes('@') && !isNoiseToken(part),
    );
    if (readable) {
      return toTitleCase(readable.replace(/[_-]+/g, ' '));
    }

    // Fallback: use the handle before "@" in a UPI ID like name@upi.
    const vpa = parts.find((part) => part.includes('@'));
    if (vpa) {
      return nameFromVpa(vpa);
    }
  }

  // Non-slash description: if it's just a UPI ID, clean it up.
  if (/^[^\s/]+@[^\s/]+$/.test(trimmed)) {
    return nameFromVpa(trimmed);
  }

  // Otherwise return a neat title-cased version of the description.
  return toTitleCase(trimmed.replace(/\s+/g, ' '));
}
