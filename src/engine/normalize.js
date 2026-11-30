/**
 * Input sanitization, normalization, deduplication, and safe export helpers.
 */

export function sanitizeUserText(input, maxLength = 40) {
  if (typeof input !== 'string') return '';
  // Strip HTML-like brackets, control characters, and collapse whitespace
  const cleaned = input
    .replace(/[<>`"'\\]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeWordList(input, maxItems = 12, maxWordLen = 24) {
  if (typeof input !== 'string') return [];
  return input
    .slice(0, 8192)
    .split(/[\s,;]+/)
    .map((w) => sanitizeUserText(w, maxWordLen).replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter((w) => w.length > 0)
    .slice(0, maxItems);
}

export function normalizeForDedupe(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function toSafeHandle(str, separator = '_') {
  const sep = separator === '-' || separator === '.' ? separator : '_';
  const ascii = String(str || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, sep)
    .replace(/[._-]{2,}/g, sep)
    .replace(/^[._-]+|[._-]+$/g, '');
  return ascii;
}

/**
 * Escapes a CSV cell and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function isPlainSafeText(str) {
  return /^[a-zA-Z0-9_.\-\s]+$/.test(String(str || ''));
}
