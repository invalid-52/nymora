import test from 'node:test';
import assert from 'node:assert/strict';

import { UNIVERSES } from '../src/engine/wordPools.js';
import { formatNameParts, CASE_MODES } from '../src/engine/formats.js';
import { generateBatch, remixName } from '../src/engine/generate.js';
import { normalizeForDedupe, escapeCsvCell, sanitizeUserText } from '../src/engine/normalize.js';
import { validateHandle } from '../src/engine/username.js';
import { applyUnicodeTransform } from '../src/engine/typography.js';
import {
  LEGACY_FAVS_KEY,
  COLLECTIONS_KEY,
  loadAndMigrateFavorites,
  validateCollectionImport,
} from '../src/services/storage.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('16 curated universes exist with >= 30 words each', () => {
  assert.equal(UNIVERSES.length, 16);
  for (const u of UNIVERSES) {
    assert.ok(u.words.length >= 30, `${u.id} should have at least 30 words`);
  }
});

test('deterministic seed produces identical batch', () => {
  const cfg = {
    primaryThemeId: 'cosmic',
    secondaryThemeId: 'noir',
    seed: 'alpha-99',
    batchSize: 16,
  };
  const a = generateBatch(cfg);
  const b = generateBatch(cfg);
  assert.equal(a.items.length, 16);
  assert.deepEqual(
    a.items.map((i) => i.value),
    b.items.map((i) => i.value),
  );
});

test('all 9 case modes and numbers override in advanced mode', () => {
  for (const mode of CASE_MODES) {
    const out = formatNameParts(['neon', 'drift'], { caseMode: mode.id, numbersMode: 'off' });
    assert.ok(out.length > 0, `case mode ${mode.id} produced empty output`);
  }

  const noNumLong = formatNameParts(['neon', 'drift'], {
    caseMode: 'pascal',
    lengthPreset: 'long',
    numbersMode: 'off',
    numberValue: 42,
    isAdvanced: true,
  });
  assert.equal(noNumLong, 'NeonDrift');
});

test('impossible constraints and pool exhaustion are handled honestly', () => {
  const badRange = generateBatch({ minLength: 20, maxLength: 5 });
  assert.equal(badRange.items.length, 0);
  assert.ok(badRange.impossibleReason);

  const conflictTerm = generateBatch({
    alchemy: { includeTerm: 'nova', avoidText: 'nova' },
  });
  assert.equal(conflictTerm.items.length, 0);
  assert.ok(conflictTerm.impossibleReason);

  // Tight length constraint that may exhaust 50-item batch
  const tight = generateBatch({
    primaryThemeId: 'minimal',
    lengthPreset: 'short',
    minLength: 3,
    maxLength: 3,
    batchSize: 50,
    seed: 'tight-3',
  });
  assert.ok(tight.items.length > 0 && tight.items.length < 50);
  assert.equal(tight.exhausted, true);
  assert.ok(tight.guidance);
});

test('deduplication prevents normalized duplicates in batch', () => {
  const res = generateBatch({ primaryThemeId: 'cyberpunk', batchSize: 32, seed: 'dedupe-test' });
  const norms = res.items.map((i) => normalizeForDedupe(i.value));
  assert.equal(new Set(norms).size, norms.length);
});

test('locks are preserved during regeneration and remix updates single item', () => {
  const initial = generateBatch({ primaryThemeId: 'mythic', batchSize: 8, seed: 'lock-1' });
  const lockedEntry = { ...initial.items[2], locked: true };
  const next = generateBatch(
    { primaryThemeId: 'mythic', batchSize: 8, seed: 'lock-2' },
    { lockedItems: [{ index: 2, item: lockedEntry }] },
  );
  assert.equal(next.items[2].value, lockedEntry.value);
  assert.equal(next.items[2].locked, true);

  const remixed = remixName(initial.items[0], 'shorten', { primaryThemeId: 'mythic' }, 'rmx-1');
  assert.ok(remixed.value.length > 0);
  assert.notEqual(remixed.id, initial.items[0].id);
});

test('legacy favorites migration preserves data and handles malformed storage', () => {
  const mem = createMemoryStorage({
    [LEGACY_FAVS_KEY]: JSON.stringify(['NeonGhost', 'AstralVega']),
  });
  const migrated = loadAndMigrateFavorites(mem);
  assert.equal(migrated.items.length, 2);
  assert.deepEqual(
    migrated.items.map((i) => i.value),
    ['NeonGhost', 'AstralVega'],
  );
  assert.ok(mem.getItem(COLLECTIONS_KEY));

  // Malformed storage should not crash
  const broken = createMemoryStorage({ [LEGACY_FAVS_KEY]: '{broken-json' });
  const safe = loadAndMigrateFavorites(broken);
  assert.deepEqual(safe.items, []);
});

test('CSV formula injection escaping and input sanitization', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+123'), `'+123`);
  assert.equal(escapeCsvCell('-123'), `'-123`);
  assert.equal(escapeCsvCell('@SUM(A1)'), `'@SUM(A1)`);
  assert.equal(sanitizeUserText('<script>alert(1)</script>'), 'scriptalert(1)/script');
});

test('JSON import validation rejects malformed imports and accepts valid ones', () => {
  assert.equal(validateCollectionImport('not json').valid, false);
  assert.equal(validateCollectionImport(JSON.stringify({ wrong: true })).valid, false);
  const ok = validateCollectionImport(
    JSON.stringify({ items: [{ value: 'LumenDrift' }, 'OrbKai'] }),
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.items.length, 2);
});

test('Username Studio validation and Typography Unicode transforms', () => {
  const gh = validateHandle('Neon Drift!', 'github');
  assert.equal(gh.normalizedHandle, 'neon-drift');
  assert.equal(gh.valid, true);
  assert.ok(gh.issues.length > 0);
  const ghClean = validateHandle('neon-drift', 'github');
  assert.equal(ghClean.valid, true);
  assert.equal(ghClean.issues.length, 0);

  const styled = applyUnicodeTransform('Nymora', 'boldsans');
  assert.notEqual(styled, 'Nymora');
  assert.equal(applyUnicodeTransform('Nymora', 'none'), 'Nymora');
});
test('word roots, lengths and fusion endpoints are honored', () => {
  for (const ratio of [0, 100]) {
    const run = generateBatch({
      primaryThemeId: 'cyberpunk',
      secondaryThemeId: 'nature',
      fusionRatio: ratio,
      seed: 'fixed',
    });
    const words = UNIVERSES.find((u) => u.id === (ratio ? 'cyberpunk' : 'nature')).words;
    assert.ok(run.items.every((i) => i.parts.every((p) => words.includes(p))));
  }
  for (const raw of ['', '🔥<>', 'v'.repeat(50000), 'Nyra']) {
    const result = generateBatch({
      alchemy: { customWordsText: raw, prefix: 'Sol', suffix: 'ra', exactMatch: true },
      minLength: 4,
      maxLength: 40,
      seed: 'anchor',
    });
    assert.ok(result.items.length > 0);
    assert.ok(result.items.every((i) => /^Sol.*ra$/i.test(i.value) && i.value.length <= 40));
  }
  assert.ok(generateBatch({ minLength: 'invalid' }).errors.length);
});
test('history skips malformed entries and retains a valid seeded snapshot', async () => {
  const { saveHistory, loadHistory, HISTORY_KEY, loadPrefs, PREFS_KEY } =
    await import('../src/services/storage.js');
  const store = createMemoryStorage({ [PREFS_KEY]: '{"motionEnabled":"no","themeMode":null}' });
  const config = { seed: 'paper', primaryThemeId: 'royal' };
  const batch = generateBatch(config);
  saveHistory(
    [
      {
        config,
        batch,
        id: 'one',
        summary: 'Royal',
        seedUsed: 'paper',
        timestamp: 1,
        sample: [batch.items[0].value],
      },
    ],
    store,
  );
  const saved = JSON.parse(store.getItem(HISTORY_KEY));
  store.setItem(HISTORY_KEY, JSON.stringify([null, { sample: [] }, ...saved]));
  assert.equal(loadHistory(store).length, 1);
  assert.deepEqual(loadHistory(store)[0].batch.items, batch.items);
  assert.equal(loadPrefs(store).motionEnabled, true);
});
test('extending a name preserves its root and increases its length', () => {
  const config = { seed: 'print', lengthPreset: 'short', maxLength: 40 };
  const item = generateBatch(config).items[0];
  const longer = remixName(item, 'extend', config, 'longer');
  assert.ok(longer.value.length > item.value.length);
  assert.equal(longer.rootWord, item.rootWord);
});
