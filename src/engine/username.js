/**
 * Username Studio — local handle formatting, validation, and safe variants.
 * Platform rules are documented as local approximations; no live availability claims.
 */

import { toSafeHandle } from './normalize.js';

export const HANDLE_PRESETS = [
  {
    id: 'general',
    label: 'General Handle',
    min: 3,
    max: 20,
    pattern: /^[a-z0-9_]+$/,
    separator: '_',
    rulesNote: 'Local approximation: 3–20 chars, lowercase letters, digits, underscore.',
  },
  {
    id: 'github',
    label: 'GitHub-style',
    min: 1,
    max: 39,
    pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/,
    separator: '-',
    rulesNote:
      'Local approximation: 1–39 chars, alphanumeric & single hyphens (no leading/trailing).',
  },
  {
    id: 'x',
    label: 'X / Social-style',
    min: 4,
    max: 15,
    pattern: /^[a-z0-9_]+$/,
    separator: '_',
    rulesNote: 'Local approximation: 4–15 chars, letters, digits, underscore.',
  },
  {
    id: 'discord',
    label: 'Discord-style',
    min: 2,
    max: 32,
    pattern: /^(?!.*\.\.)[a-z0-9_.]+$/,
    separator: '.',
    rulesNote: 'Local approximation: 2–32 chars, lowercase, digits, underscore, single periods.',
  },
  {
    id: 'instagram',
    label: 'Instagram-style',
    min: 1,
    max: 30,
    pattern: /^(?!.*\.\.)[a-z0-9_](?:[a-z0-9_.]*[a-z0-9_])?$/,
    separator: '.',
    rulesNote:
      'Local approximation: 1–30 chars, lowercase, digits, underscore, non-trailing periods.',
  },
];

export function getHandlePreset(id) {
  return HANDLE_PRESETS.find((p) => p.id === id) || HANDLE_PRESETS[0];
}

export function validateHandle(rawName, presetId = 'general') {
  const preset = getHandlePreset(presetId);
  const input = String(rawName || '').trim();
  const normalized = toSafeHandle(input, preset.separator);
  const issues = [];

  if (!input) {
    issues.push('Enter or select a name to validate.');
  } else {
    if (input !== normalized) {
      issues.push(
        'Contains uppercase, spaces, or non-ASCII characters; normalized for handle use.',
      );
    }
    if (normalized.length < preset.min) {
      issues.push(`Too short (${normalized.length}/${preset.min} min chars for ${preset.label}).`);
    }
    if (normalized.length > preset.max) {
      issues.push(
        `Exceeds ${preset.max} characters (${normalized.length} chars) for ${preset.label}.`,
      );
    }
    if (normalized && !preset.pattern.test(normalized)) {
      issues.push(`Contains character placement not permitted by ${preset.label} rules.`);
    }
  }

  const trimmedToMax = normalized.slice(0, preset.max).replace(/[._-]+$/, '');
  const valid =
    Boolean(normalized) &&
    normalized.length >= preset.min &&
    normalized.length <= preset.max &&
    preset.pattern.test(normalized);

  return {
    preset,
    raw: input,
    normalizedHandle: trimmedToMax,
    valid,
    issues,
    charCount: normalized.length,
  };
}

export function generateHandleVariants(rawName, presetId = 'general') {
  const preset = getHandlePreset(presetId);
  const sep = preset.separator;
  const base = toSafeHandle(rawName, sep) || 'nymora';
  const compact = base.replace(/[._-]/g, '');

  const candidates = [
    base,
    compact,
    `${base}${sep}hq`,
    `its${sep}${compact}`,
    `${compact}${sep}studio`,
    `${compact}01`,
  ];

  const unique = [];
  const seen = new Set();
  for (const c of candidates) {
    const clipped = c.slice(0, preset.max).replace(/[._-]+$/, '');
    if (clipped.length >= preset.min && preset.pattern.test(clipped) && !seen.has(clipped)) {
      seen.add(clipped);
      unique.push(clipped);
    }
  }
  return unique;
}
