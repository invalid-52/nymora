/**
 * Name Intelligence — honest, deterministic structural analysis.
 * Never fabricates etymologies, meanings, or availability claims.
 */

export function analyzeReadability(name) {
  const clean = String(name || '')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase();
  if (!clean) return 'Symbolic';

  // Count max consecutive consonants
  let maxConsonants = 0;
  let current = 0;
  for (const ch of clean) {
    if ('aeiouy'.includes(ch)) {
      current = 0;
    } else {
      current++;
      if (current > maxConsonants) maxConsonants = current;
    }
  }

  if (clean.length <= 8 && maxConsonants <= 2) return 'Crisp';
  if (maxConsonants <= 3 && clean.length <= 15) return 'Balanced';
  return 'Dense';
}

export function analyzeName(item, config = {}) {
  const value = item.value || '';
  const readability = analyzeReadability(value);
  const constraintsMatched = [];

  const minLen = Number(config.minLength ?? 3);
  const maxLen = Number(config.maxLength ?? 24);
  if (value.length >= minLen && value.length <= maxLen) {
    constraintsMatched.push(`${minLen}–${maxLen} chars`);
  }

  if (/^[a-zA-Z]+$/.test(value)) {
    constraintsMatched.push('Letters only');
  } else if (/^[a-zA-Z0-9]+$/.test(value)) {
    constraintsMatched.push('Alphanumeric');
  } else {
    constraintsMatched.push('Separator-safe');
  }

  if (
    config.alchemy?.includeTerm &&
    value.toLowerCase().includes(config.alchemy.includeTerm.toLowerCase())
  ) {
    constraintsMatched.push(`Includes "${config.alchemy.includeTerm}"`);
  }

  const vibeTags = [...(item.vibeTags || [])];
  if (!vibeTags.includes(readability)) {
    vibeTags.push(readability);
  }

  return {
    value,
    length: value.length,
    strategy: item.strategy || 'Curated Forge',
    origin: item.origin || 'Curated Pool',
    components: item.parts || item.components || [],
    readability,
    vibeTags: vibeTags.slice(0, 4),
    constraintsMatched,
    themeLabel: item.themeLabel || '',
  };
}
