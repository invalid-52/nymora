/**
 * Constraint validation & impossible-configuration detection.
 */

import { normalizeForDedupe } from './normalize.js';

export function validateConfig(config) {
  const errors = [];
  const warnings = [];

  const minLen = Number(config.minLength ?? 3);
  const maxLen = Number(config.maxLength ?? 24);
  const includeTerm = (config.alchemy?.includeTerm || '').trim();
  const avoidTerms = config.alchemy?.avoidTerms || [];
  const charset = config.charset || 'allowSeparators';
  const caseMode = config.caseMode || 'capitalize';
  const numbersMode = config.numbersMode || 'auto';

  if (
    !Number.isInteger(minLen) ||
    !Number.isInteger(maxLen) ||
    minLen < 2 ||
    maxLen > 40 ||
    minLen > maxLen
  ) {
    errors.push(
      `Invalid length range (${minLen}–${maxLen}). Minimum must be at least 2 and no greater than maximum.`,
    );
  }

  if (includeTerm) {
    if (includeTerm.length > maxLen) {
      errors.push(
        `Required term "${includeTerm}" (${includeTerm.length} chars) exceeds maximum length (${maxLen}).`,
      );
    }
    const normInclude = normalizeForDedupe(includeTerm);
    const conflict = avoidTerms.find(
      (a) => normalizeForDedupe(a) && normInclude.includes(normalizeForDedupe(a)),
    );
    if (conflict) {
      errors.push(`Required term "${includeTerm}" conflicts with avoided term "${conflict}".`);
    }
    if (charset === 'lettersOnly' && /[^a-zA-Z]/.test(includeTerm)) {
      errors.push(
        `Required term "${includeTerm}" contains non-letter characters, which conflicts with "Letters Only".`,
      );
    }
  }

  if (
    charset === 'lettersOnly' &&
    (numbersMode === 'on' || (numbersMode === 'custom' && config.customNumber))
  ) {
    errors.push('Numbers are enabled while "Letters Only" character set is active.');
  }

  if (charset === 'lettersOnly' && ['snake', 'kebab', 'dot', 'plain'].includes(caseMode)) {
    warnings.push(
      `${caseMode} separator is stripped or incompatible with "Letters Only"; switch to "Letters, Numbers & _ - ." or choose PascalCase/lowercase.`,
    );
  }

  if (charset === 'alphanumeric' && ['snake', 'kebab', 'dot', 'plain'].includes(caseMode)) {
    warnings.push(`${caseMode} uses separators that are disallowed by "Letters & Numbers".`);
  }

  if (config.isAdvanced && numbersMode === 'off' && config.lengthPreset === 'long') {
    warnings.push(
      'Numbers are explicitly OFF in Advanced mode, overriding the Long preset number suffix.',
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function matchesConstraints(candidate, config) {
  if (!candidate) return false;
  const minLen = Number(config.minLength ?? 3);
  const maxLen = Number(config.maxLength ?? 24);
  const len = candidate.length;
  if (len < minLen || len > maxLen) return false;

  const charset = config.charset || 'allowSeparators';
  if (charset === 'lettersOnly' && !/^[a-zA-Z]+$/.test(candidate)) return false;
  if (charset === 'alphanumeric' && !/^[a-zA-Z0-9]+$/.test(candidate)) return false;
  if (charset === 'allowSeparators' && !/^[a-zA-Z0-9_.\-\s]+$/.test(candidate)) return false;

  const norm = normalizeForDedupe(candidate);
  const includeTerm = (config.alchemy?.includeTerm || '').trim();
  if (includeTerm) {
    const normInclude = normalizeForDedupe(includeTerm);
    if (normInclude && !norm.includes(normInclude)) return false;
  }

  const avoidTerms = config.alchemy?.avoidTerms || [];
  for (const avoid of avoidTerms) {
    const normAvoid = normalizeForDedupe(avoid);
    if (normAvoid && norm.includes(normAvoid)) return false;
  }

  return true;
}
