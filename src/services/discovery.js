/**
 * Discovery Mode — deterministic Universe of the Day & curated creative presets.
 */

import { UNIVERSES } from '../engine/wordPools.js';
import { hashSeed, createRng } from '../engine/rng.js';

export const DISCOVERY_PRESETS = [
  {
    id: 'midnight-observatory',
    title: 'Midnight Observatory',
    description: 'Cosmic × Noir fusion with high mystery and smooth vowel cadence.',
    config: {
      primaryThemeId: 'cosmic',
      secondaryThemeId: 'noir',
      fusionRatio: 60,
      caseMode: 'capitalize',
      lengthPreset: 'medium',
      dna: { softness: 65, energy: 45, mystery: 88, complexity: 58 },
      alchemy: { strategy: 'overlap' },
    },
  },
  {
    id: 'neon-reflex',
    title: 'Neon Reflex',
    description: 'Cyberpunk × Gamer sharp-consonant tags built for kinetic handles.',
    config: {
      primaryThemeId: 'cyberpunk',
      secondaryThemeId: 'gamer',
      fusionRatio: 55,
      caseMode: 'pascal',
      lengthPreset: 'medium',
      dna: { softness: 20, energy: 90, mystery: 55, complexity: 50 },
      alchemy: { strategy: 'syllable' },
    },
  },
  {
    id: 'botanical-hearth',
    title: 'Botanical Hearth',
    description: 'Nature × Cozy blend with warm, grounded, readable names.',
    config: {
      primaryThemeId: 'nature',
      secondaryThemeId: 'cozy',
      fusionRatio: 55,
      caseMode: 'lower',
      lengthPreset: 'medium',
      dna: { softness: 85, energy: 25, mystery: 30, complexity: 40 },
      alchemy: { strategy: 'concat' },
    },
  },
  {
    id: 'sovereign-prism',
    title: 'Sovereign Prism',
    description: 'Royal × Ethereal editorial identities with luminous poise.',
    config: {
      primaryThemeId: 'royal',
      secondaryThemeId: 'ethereal',
      fusionRatio: 60,
      caseMode: 'capitalize',
      lengthPreset: 'medium',
      dna: { softness: 72, energy: 55, mystery: 72, complexity: 64 },
      alchemy: { strategy: 'overlap' },
    },
  },
  {
    id: 'monolith-zero',
    title: 'Monolith Zero',
    description: 'Minimal × Futuristic compact 1-word and short-syllable tags.',
    config: {
      primaryThemeId: 'minimal',
      secondaryThemeId: 'futuristic',
      fusionRatio: 65,
      caseMode: 'lower',
      lengthPreset: 'short',
      dna: { softness: 45, energy: 65, mystery: 50, complexity: 22 },
      alchemy: { strategy: 'concat' },
    },
  },
  {
    id: 'pelagic-lore',
    title: 'Pelagic Lore',
    description: 'Oceanic × Fantasy fluid mythic blends.',
    config: {
      primaryThemeId: 'oceanic',
      secondaryThemeId: 'fantasy',
      fusionRatio: 55,
      caseMode: 'pascal',
      lengthPreset: 'medium',
      dna: { softness: 75, energy: 50, mystery: 78, complexity: 60 },
      alchemy: { strategy: 'syllable' },
    },
  },
];

export function getUniverseOfTheDay(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const idx = hashSeed(key) % UNIVERSES.length;
  return {
    universe: UNIVERSES[idx],
    dateLabel: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  };
}

export function createSurpriseConfig(seedStr) {
  const rng = createRng(seedStr || String(Date.now()));
  const primary = rng.pick(UNIVERSES);
  const others = UNIVERSES.filter((u) => u.id !== primary.id);
  const secondary = rng.chance(0.75) ? rng.pick(others) : null;
  const strategy = rng.pick(['concat', 'overlap', 'syllable']);
  const caseMode = rng.pick(['capitalize', 'pascal', 'lower', 'snake', 'kebab']);

  return {
    primaryThemeId: primary.id,
    secondaryThemeId: secondary ? secondary.id : '',
    fusionRatio: rng.int(45, 75),
    caseMode,
    lengthPreset: rng.pick(['short', 'medium']),
    dna: {
      softness: rng.int(20, 85),
      energy: rng.int(25, 90),
      mystery: rng.int(25, 90),
      complexity: rng.int(25, 75),
    },
    alchemy: { strategy },
  };
}
