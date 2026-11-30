/**
 * Core deterministic nickname generation & remix engine.
 */

import { createRng, generateRandomSeed } from './rng.js';
import { getUniverseById, UNIVERSES, isCleanWord } from './wordPools.js';
import { formatNameParts } from './formats.js';
import { validateConfig, matchesConstraints } from './constraints.js';
import { applyAlchemyStrategy } from './alchemy.js';
import { selectWeightedWord, DEFAULT_DNA } from './dna.js';
import { normalizeForDedupe, sanitizeWordList, sanitizeUserText } from './normalize.js';

export function buildActiveConfig(rawConfig = {}) {
  rawConfig = rawConfig ?? {};
  const customWords = sanitizeWordList(rawConfig.alchemy?.customWordsText || '');
  const avoidTerms = sanitizeWordList(rawConfig.alchemy?.avoidText || '');
  const includeTerm = sanitizeUserText(rawConfig.alchemy?.includeTerm || '', 24).replace(
    /[^a-zA-Z0-9_-]/g,
    '',
  );
  const initials = sanitizeUserText(rawConfig.alchemy?.initials || '', 6).replace(/[^a-zA-Z]/g, '');
  const prefix = sanitizeUserText(rawConfig.alchemy?.prefix || '', 12).replace(/[^a-zA-Z0-9]/g, '');
  const suffix = sanitizeUserText(rawConfig.alchemy?.suffix || '', 12).replace(/[^a-zA-Z0-9]/g, '');

  return {
    primaryThemeId: getUniverseById(rawConfig.primaryThemeId).id,
    secondaryThemeId: rawConfig.secondaryThemeId
      ? getUniverseById(rawConfig.secondaryThemeId).id
      : '',
    fusionRatio: Number(rawConfig.fusionRatio ?? 65),
    batchSize: [8, 16, 32, 50].includes(Number(rawConfig.batchSize))
      ? Number(rawConfig.batchSize)
      : 8,
    lengthPreset: rawConfig.lengthPreset || 'medium',
    caseMode: rawConfig.caseMode || 'capitalize',
    numbersMode: rawConfig.numbersMode || 'auto',
    customNumber: sanitizeUserText(rawConfig.customNumber || '', 6).replace(/[^a-zA-Z0-9]/g, ''),
    minLength: Number(rawConfig.minLength ?? 3),
    maxLength: Number(rawConfig.maxLength ?? 24),
    charset: rawConfig.charset || 'allowSeparators',
    isAdvanced: Boolean(rawConfig.isAdvanced),
    seed: rawConfig.seed ? sanitizeUserText(String(rawConfig.seed), 32) : '',
    dna: Object.fromEntries(
      Object.entries(DEFAULT_DNA).map(([key, fallback]) => [
        key,
        Math.max(
          0,
          Math.min(
            100,
            Number.isFinite(Number(rawConfig.dna?.[key])) ? Number(rawConfig.dna[key]) : fallback,
          ),
        ),
      ]),
    ),
    alchemy: {
      customWords,
      customWordsText:
        typeof rawConfig.alchemy?.customWordsText === 'string'
          ? rawConfig.alchemy.customWordsText.slice(0, 8192)
          : '',
      initials,
      prefix,
      suffix,
      includeTerm,
      avoidTerms,
      avoidText:
        typeof rawConfig.alchemy?.avoidText === 'string'
          ? rawConfig.alchemy.avoidText.slice(0, 8192)
          : '',
      strategy: rawConfig.alchemy?.strategy || 'concat',
      exactMatch: Boolean(rawConfig.alchemy?.exactMatch),
    },
  };
}

function getPoolForUniverse(universe, avoidSet) {
  return universe.words.filter((w) => isCleanWord(w) && !avoidSet.has(normalizeForDedupe(w)));
}

export function generateBatch(rawConfig, options = {}) {
  const config = buildActiveConfig(rawConfig);
  const validation = validateConfig(config);
  const seedUsed = config.seed || generateRandomSeed();

  if (!validation.valid) {
    return {
      items: [],
      seedUsed,
      exhausted: false,
      impossibleReason: validation.errors[0],
      errors: validation.errors,
      warnings: validation.warnings,
    };
  }

  const rng = createRng(seedUsed);
  const primary = getUniverseById(config.primaryThemeId);
  const secondary =
    config.secondaryThemeId && config.secondaryThemeId !== primary.id
      ? getUniverseById(config.secondaryThemeId)
      : null;

  const avoidSet = new Set(config.alchemy.avoidTerms.map(normalizeForDedupe).filter(Boolean));
  const primaryPool = getPoolForUniverse(primary, avoidSet);
  const secondaryPool = secondary ? getPoolForUniverse(secondary, avoidSet) : [];

  if (primaryPool.length === 0 && secondaryPool.length === 0) {
    return {
      items: [],
      seedUsed,
      exhausted: true,
      impossibleReason: 'All words in the selected universe were filtered out by your avoid list.',
      errors: [],
      warnings: validation.warnings,
    };
  }

  const lockedMap = new Map();
  const seenNormalized = new Set();
  const recentSet = new Set((options.excludeNormalized || []).map(normalizeForDedupe));

  if (Array.isArray(options.lockedItems)) {
    for (const entry of options.lockedItems) {
      if (entry && entry.item && entry.index >= 0 && entry.index < config.batchSize) {
        lockedMap.set(entry.index, { ...entry.item, locked: true });
        seenNormalized.add(normalizeForDedupe(entry.item.value));
      }
    }
  }

  const results = new Array(config.batchSize).fill(null);
  for (const [idx, lockedItem] of lockedMap.entries()) {
    results[idx] = lockedItem;
  }

  const targetCount = config.batchSize;
  const maxAttempts = Math.max(300, targetCount * 40);
  let attempts = 0;

  const pickUniversePool = () => {
    if (!primaryPool.length && secondaryPool.length)
      return { universe: secondary, pool: secondaryPool };
    if (!secondary || secondaryPool.length === 0) return { universe: primary, pool: primaryPool };
    const usePrimary = rng.next() * 100 < config.fusionRatio;
    return usePrimary
      ? { universe: primary, pool: primaryPool }
      : { universe: secondary, pool: secondaryPool };
  };

  for (let slot = 0; slot < targetCount; slot++) {
    if (results[slot]) continue;

    while (attempts < maxAttempts) {
      attempts++;
      const firstPick = pickUniversePool();
      const secondPick = secondary ? pickUniversePool() : firstPick;

      const wordA = selectWeightedWord(
        firstPick.pool.length ? firstPick.pool : primaryPool,
        config.dna,
        rng,
      );
      let wordB = null;

      const wantsTwoParts =
        config.lengthPreset !== 'short' ||
        config.dna.complexity >= 65 ||
        ['overlap', 'syllable'].includes(config.alchemy.strategy);

      if (wantsTwoParts) {
        const poolB = secondPick.pool.length ? secondPick.pool : primaryPool;
        wordB = selectWeightedWord(poolB, config.dna, rng, wordA);
        if (wordB === wordA && poolB.length > 1) {
          wordB = rng.pick(poolB.filter((w) => w !== wordA)) || null;
        }
      }

      const customWord =
        config.alchemy.customWords.length > 0 ? rng.pick(config.alchemy.customWords) : '';

      // If user specified an includeTerm and no customWord, weave it in on some attempts so constrained searches succeed
      const effectiveCustom =
        customWord ||
        (config.alchemy.includeTerm && !config.alchemy.customWords.length
          ? config.alchemy.includeTerm
          : '');

      let { parts, origin, strategyLabel } = applyAlchemyStrategy({
        strategy: config.alchemy.strategy,
        wordA,
        wordB,
        customWord: effectiveCustom,
        initials: config.alchemy.initials,
        prefix: config.alchemy.prefix,
        suffix: config.alchemy.suffix,
        exactMatch: config.alchemy.exactMatch,
      });

      if (secondary && !customWord) {
        strategyLabel = `${strategyLabel} · Fusion`;
      }

      // Complexity > 78 occasionally adds a universe affix if no user prefix/suffix is set
      if (
        config.dna.complexity >= 78 &&
        !config.alchemy.prefix &&
        !config.alchemy.suffix &&
        parts.length === 1 &&
        rng.chance(0.45)
      ) {
        const aff = rng.pick(firstPick.universe.suffixes || []);
        if (aff) parts = [`${parts[0]}${aff}`];
      }

      const numberValue = rng.int(1, 99);
      const formatted = formatNameParts(parts, {
        caseMode: config.caseMode,
        numbersMode: config.numbersMode,
        lengthPreset: config.lengthPreset,
        customNumber: config.customNumber,
        numberValue,
        isAdvanced: config.isAdvanced,
      });

      const norm = normalizeForDedupe(formatted);
      if (!norm || seenNormalized.has(norm)) continue;
      // Avoid recent items during first 70% of budget
      if (attempts < maxAttempts * 0.7 && recentSet.has(norm)) continue;
      if (!matchesConstraints(formatted, config)) continue;

      seenNormalized.add(norm);
      const themeLabel = secondary ? `${primary.label} × ${secondary.label}` : primary.label;
      const vibeTags = Array.from(
        new Set([...primary.vibe.slice(0, 2), ...(secondary ? [secondary.vibe[0]] : [])]),
      );

      results[slot] = {
        id: `${seedUsed}-${slot}-${norm}`,
        value: formatted,
        parts,
        rootWord: effectiveCustom || wordA,
        partnerWord: wordB,
        themeId: primary.id,
        secondaryThemeId: secondary?.id || null,
        themeLabel,
        accent: primary.accent,
        strategy: strategyLabel,
        origin,
        vibeTags,
        locked: false,
      };
      break;
    }
  }

  const finalItems = results.filter(Boolean);
  const exhausted = finalItems.length < targetCount;

  return {
    items: finalItems,
    seedUsed,
    exhausted,
    impossibleReason:
      exhausted && finalItems.length === 0
        ? 'No candidates matched all active constraints. Try widening the length range or relaxing filters.'
        : null,
    guidance: exhausted
      ? `Generated ${finalItems.length} of ${targetCount} unique names before reaching the search limit. Widen length limits, allow numbers, or clear avoid terms for more.`
      : null,
    errors: [],
    warnings: validation.warnings,
  };
}

export function remixName(targetItem, action, rawConfig, remixSeed) {
  const config = buildActiveConfig(rawConfig);
  const rng = createRng(remixSeed || generateRandomSeed());
  const currentUniverse = getUniverseById(targetItem.themeId || config.primaryThemeId);

  let nextUniverse = currentUniverse;
  if (action === 'switchTheme') {
    const others = UNIVERSES.filter((u) => u.id !== currentUniverse.id);
    nextUniverse = rng.pick(others) || currentUniverse;
  }

  const avoidSet = new Set(config.alchemy.avoidTerms.map(normalizeForDedupe).filter(Boolean));
  const pool = getPoolForUniverse(nextUniverse, avoidSet);
  const root = (targetItem.rootWord || targetItem.parts?.[0] || 'nova').toLowerCase();

  let dna = { ...config.dna };
  if (action === 'soften') dna.softness = Math.min(100, dna.softness + 30);
  if (action === 'sharpen') dna.softness = Math.max(0, dna.softness - 30);

  let parts = [root];
  let strategyLabel = 'Remix · Root Kept';

  if (action === 'shorten') {
    parts = [root.length > 5 ? root.slice(0, Math.max(3, Math.ceil(root.length * 0.65))) : root];
    strategyLabel = 'Remix · Shortened';
  } else if (action === 'extend') {
    const partner = selectWeightedWord(pool, dna, rng, root);
    parts = [...(targetItem.parts?.length ? targetItem.parts : [root]), partner];
    strategyLabel = 'Remix · Extended';
  } else if (action === 'affix') {
    const usePre = rng.chance(0.5);
    const aff = usePre
      ? rng.pick(nextUniverse.prefixes || ['neo'])
      : rng.pick(nextUniverse.suffixes || ['ix']);
    parts = usePre ? [aff, root] : [`${root}${aff}`];
    strategyLabel = 'Remix · Affix Shift';
  } else if (action === 'restyle') {
    parts = targetItem.parts?.length ? [...targetItem.parts] : [root];
    strategyLabel = 'Remix · Restyled';
  } else {
    const partner = selectWeightedWord(pool, dna, rng, root);
    parts = [root, partner];
    strategyLabel =
      action === 'switchTheme' ? `Remix · ${nextUniverse.label}` : 'Remix · Root Kept';
  }

  const caseOptions =
    action === 'restyle'
      ? rng.pick(['lower', 'capitalize', 'pascal', 'camel', 'snake', 'kebab'])
      : config.caseMode;

  if (config.alchemy.prefix && parts[0]?.toLowerCase() !== config.alchemy.prefix.toLowerCase())
    parts.unshift(config.alchemy.prefix);
  if (config.alchemy.suffix && parts.at(-1)?.toLowerCase() !== config.alchemy.suffix.toLowerCase())
    parts.push(config.alchemy.suffix);
  const formatted = formatNameParts(parts, {
    caseMode: caseOptions,
    numbersMode: config.numbersMode,
    lengthPreset: action === 'shorten' ? 'short' : config.lengthPreset,
    customNumber: config.customNumber,
    numberValue: rng.int(1, 99),
    isAdvanced: config.isAdvanced,
  });

  if (!matchesConstraints(formatted, config)) return targetItem;
  if (action === 'shorten' && formatted.length >= targetItem.value.length) return targetItem;
  if (action === 'extend' && formatted.length <= targetItem.value.length) return targetItem;
  return {
    ...targetItem,
    id: `${targetItem.id}-rmx-${rng.int(100, 999)}`,
    value: formatted || targetItem.value,
    parts,
    rootWord: root,
    themeId: nextUniverse.id,
    themeLabel: nextUniverse.label,
    accent: nextUniverse.accent,
    strategy: strategyLabel,
    origin: targetItem.origin === 'User-Anchored' ? 'User-Anchored' : 'Remixed Variant',
    vibeTags: nextUniverse.vibe.slice(0, 3),
  };
}
