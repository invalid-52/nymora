/**
 * Formatting, casing, separator, and character-set rules.
 */

export const LENGTH_PRESETS = [
  { id: 'short', label: 'Short', hint: '1 word' },
  { id: 'medium', label: 'Medium', hint: '2 parts' },
  { id: 'long', label: 'Long', hint: '2 parts + number' },
];

export const CASE_MODES = [
  { id: 'lower', label: 'lowercase' },
  { id: 'capitalize', label: 'Capitalize' },
  { id: 'pascal', label: 'PascalCase' },
  { id: 'camel', label: 'camelCase' },
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'snake', label: 'snake_case' },
  { id: 'kebab', label: 'kebab-case' },
  { id: 'dot', label: 'dot.case' },
  { id: 'plain', label: 'Plain Space' },
];

export const CHARSET_OPTIONS = [
  { id: 'alphanumeric', label: 'Letters & Numbers' },
  { id: 'lettersOnly', label: 'Letters Only' },
  { id: 'allowSeparators', label: 'Letters, Numbers & _ - .' },
];

export function formatNameParts(rawParts, options = {}) {
  const words = rawParts
    .map((part) =>
      String(part ?? '')
        .trim()
        .toLowerCase(),
    )
    .filter(Boolean);
  if (!words.length) return '';
  const mode = options.caseMode ?? 'capitalize';
  const title = (word) => word.slice(0, 1).toUpperCase() + word.slice(1);
  const separator = { snake: '_', kebab: '-', dot: '.', plain: ' ' }[mode] ?? '';
  const tokens = words.map((word, index) => {
    if (mode === 'upper') return word.toUpperCase();
    if (
      ['plain', 'pascal'].includes(mode) ||
      (mode === 'camel' && index > 0) ||
      (mode === 'capitalize' && index === 0)
    )
      return title(word);
    return word;
  });
  const numbers = options.numbersMode ?? 'auto';
  if (
    numbers === 'on' ||
    numbers === 'custom' ||
    (numbers === 'auto' && options.lengthPreset === 'long')
  ) {
    const suffix =
      numbers === 'custom'
        ? String(options.customNumber ?? '')
            .replace(/[^a-z0-9]/gi, '')
            .slice(0, 6)
        : String(options.numberValue ?? '');
    if (suffix) tokens.push(suffix);
  }
  return tokens.join(separator);
}
