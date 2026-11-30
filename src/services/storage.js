/**
 * LocalStorage persistence, legacy favorites migration, preferences, and history.
 * Safe against unavailable storage, corrupted JSON, and React StrictMode double-mounts.
 */

import { buildActiveConfig } from '../engine/generate.js';
import { sanitizeUserText } from '../engine/normalize.js';

export const LEGACY_FAVS_KEY = 'nickname-generator-favs-v1';
export const COLLECTIONS_KEY = 'nymora-collections-v1';
export const HISTORY_KEY = 'nymora-history-v1';
export const PREFS_KEY = 'nymora-prefs-v1';

export const MAX_HISTORY = 25;
export const MAX_IMPORT_BYTES = 512 * 1024;
export const MAX_IMPORT_ITEMS = 500;

export const DEFAULT_COLLECTIONS = [
  { id: 'favorites', name: 'Favorites', builtIn: true },
  { id: 'shortlist', name: 'Shortlist', builtIn: false },
  { id: 'gaming', name: 'Gaming & Handles', builtIn: false },
];

export const DEFAULT_PREFS = {
  version: 1,
  themeMode: 'system', // 'dark' | 'light' | 'system'
  motionEnabled: true,
  historyEnabled: true,
  soundEnabled: false,
  studioMode: 'basic', // 'basic' | 'advanced'
};

function safeRead(storage, key) {
  try {
    if (!storage) return null;
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(storage, key, value) {
  try {
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadAndMigrateFavorites(storage = getBrowserStorage()) {
  const existingRaw = safeRead(storage, COLLECTIONS_KEY);
  const legacyRaw = safeRead(storage, LEGACY_FAVS_KEY);

  let data = {
    version: 1,
    collections: [...DEFAULT_COLLECTIONS],
    items: [],
    migratedFromLegacy: false,
  };

  if (existingRaw) {
    try {
      const parsed = JSON.parse(existingRaw);
      if (parsed && Array.isArray(parsed.items)) {
        data.items = parsed.items
          .filter((it) => typeof it?.value === 'string' && it.value.trim())
          .map((it, index) => ({
            ...it,
            id: typeof it.id === 'string' ? it.id : 'recovered-' + index,
            themeLabel: sanitizeUserText(it.themeLabel, 80),
            themeId: sanitizeUserText(it.themeId, 32),
            collectionId: sanitizeUserText(it.collectionId, 64) || 'favorites',
            tags: Array.isArray(it.tags) ? it.tags.filter((t) => typeof t === 'string') : [],
            createdAt: Number.isFinite(new Date(it.createdAt).getTime()) ? it.createdAt : 0,
          }));
        if (Array.isArray(parsed.collections) && parsed.collections.length > 0) {
          data.collections = parsed.collections.filter(
            (c) => typeof c?.id === 'string' && typeof c.name === 'string',
          );
          if (!data.collections.some((c) => c.id === 'favorites'))
            data.collections.unshift(DEFAULT_COLLECTIONS[0]);
        }
        data.migratedFromLegacy = Boolean(parsed.migratedFromLegacy);
      }
    } catch {
      // Corrupted new store: keep fallback empty or migrate legacy
    }
  }

  // Migrate legacy favorites if not yet migrated or if new store has no items yet
  if (legacyRaw && !data.migratedFromLegacy) {
    try {
      const legacyArr = JSON.parse(legacyRaw);
      if (Array.isArray(legacyArr)) {
        const existingValues = new Set(data.items.map((i) => i.value));
        const now = Date.now();
        const migrated = legacyArr
          .filter((v) => typeof v === 'string' && v.trim() && !existingValues.has(v))
          .map((v, idx) => ({
            id: `legacy-${idx}-${v}`,
            value: sanitizeUserText(v, 48),
            themeId: 'legacy',
            themeLabel: 'Migrated',
            collectionId: 'favorites',
            tags: ['Migrated'],
            createdAt: now - idx * 1000,
          }));
        data.items = [...migrated, ...data.items];
        data.migratedFromLegacy = true;
        safeWrite(storage, COLLECTIONS_KEY, JSON.stringify(data));
      }
    } catch {
      // Ignore malformed legacy data
    }
  }

  return data;
}

export function saveCollectionsData(data, storage = getBrowserStorage()) {
  return safeWrite(
    storage,
    COLLECTIONS_KEY,
    JSON.stringify({
      version: 1,
      collections: data.collections,
      items: data.items,
      migratedFromLegacy: Boolean(data.migratedFromLegacy),
    }),
  );
}

export function loadPrefs(storage = getBrowserStorage()) {
  const raw = safeRead(storage, PREFS_KEY);
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const parsed = JSON.parse(raw);
    const prefs = { ...DEFAULT_PREFS };
    if (['light', 'dark', 'system'].includes(parsed?.themeMode)) prefs.themeMode = parsed.themeMode;
    if (parsed?.studioMode === 'advanced') prefs.studioMode = 'advanced';
    for (const key of ['motionEnabled', 'historyEnabled', 'soundEnabled']) {
      if (typeof parsed?.[key] === 'boolean') prefs[key] = parsed[key];
    }
    return prefs;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs, storage = getBrowserStorage()) {
  return safeWrite(storage, PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, ...prefs, version: 1 }));
}

export function loadHistory(storage = getBrowserStorage()) {
  const raw = safeRead(storage, HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry) =>
          typeof entry?.seedUsed === 'string' &&
          typeof entry.summary === 'string' &&
          entry.config &&
          Array.isArray(entry.sample),
      )
      .slice(0, MAX_HISTORY)
      .map((entry) => {
        const config = buildActiveConfig(entry.config);
        const validBatch =
          Array.isArray(entry.batch?.items) &&
          entry.batch.items.length <= 50 &&
          entry.batch.items.every(
            (item) =>
              ['value', 'id', 'themeId', 'themeLabel', 'strategy', 'origin', 'rootWord'].every(
                (key) => typeof item?.[key] === 'string',
              ) &&
              [item.parts, item.vibeTags].every(
                (list) => Array.isArray(list) && list.every((x) => typeof x === 'string'),
              ),
          );
        return {
          id: String(entry.id),
          seedUsed: entry.seedUsed,
          summary: entry.summary,
          timestamp: Number(entry.timestamp) || 0,
          config,
          sample: entry.sample.filter((v) => typeof v === 'string'),
          batch: validBatch
            ? { items: entry.batch.items, seedUsed: entry.seedUsed, warnings: [] }
            : undefined,
        };
      });
  } catch {
    return [];
  }
}

export function saveHistory(history, storage = getBrowserStorage()) {
  return safeWrite(storage, HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
}

export function validateCollectionImport(jsonText) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    return { valid: false, error: 'Import file is empty.' };
  }
  if (jsonText.length > MAX_IMPORT_BYTES) {
    return { valid: false, error: 'Import file exceeds 512 KB limit.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { valid: false, error: 'Invalid JSON syntax. Existing collections were not modified.' };
  }

  const rawItems = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(rawItems)) {
    return {
      valid: false,
      error: 'JSON must contain an array of items or an { items: [...] } object.',
    };
  }

  const collections = Array.isArray(parsed?.collections)
    ? parsed.collections
        .slice(0, 500)
        .filter((c) => typeof c?.id === 'string' && typeof c.name === 'string')
        .map((c) => ({ id: sanitizeUserText(c.id, 64), name: sanitizeUserText(c.name, 24) }))
        .filter((c) => c.id && c.name)
    : [];
  const sanitized = [];
  const seen = new Set();
  for (const entry of rawItems.slice(0, MAX_IMPORT_ITEMS)) {
    const value = typeof entry === 'string' ? entry : entry?.value;
    const clean = sanitizeUserText(value, 48);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    sanitized.push({
      id: `imp-${Date.now()}-${sanitized.length}`,
      value: clean,
      themeId: sanitizeUserText(String(entry?.themeId || 'imported'), 24) || 'imported',
      themeLabel: sanitizeUserText(String(entry?.themeLabel || 'Imported'), 28) || 'Imported',
      collectionId: sanitizeUserText(String(entry?.collectionId || 'favorites'), 24) || 'favorites',
      tags: Array.isArray(entry?.tags)
        ? entry.tags
            .slice(0, 4)
            .map((t) => sanitizeUserText(String(t), 20))
            .filter(Boolean)
        : ['Imported'],
      createdAt: Number.isFinite(new Date(Number(entry?.createdAt)).getTime())
        ? Number(entry.createdAt)
        : Date.now(),
    });
  }

  if (sanitized.length === 0) {
    return { valid: false, error: 'No valid nickname entries found in import.' };
  }

  return {
    valid: true,
    items: sanitized,
    collections,
    truncated: rawItems.length > MAX_IMPORT_ITEMS,
  };
}
