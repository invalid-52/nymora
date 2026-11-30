/**
 * Identity DNA — maps aesthetic/phonetic sliders into deterministic generation weights.
 * No psychometric or personality claims; purely phonetic & structural rules.
 */

import { computeWordTraits } from './wordPools.js';

export const DEFAULT_DNA = {
  softness: 55, // 0 = sharp/plosive, 100 = soft/fluid
  energy: 60, // 0 = calm/grounded, 100 = kinetic/punchy
  mystery: 65, // 0 = direct/clear, 100 = nocturnal/arcane
  complexity: 50, // 0 = minimal/short, 100 = layered/compound
};

const traitCache = new Map(); // Only curated pool words enter the sampler.

export function scoreWordForDna(word, dna = DEFAULT_DNA) {
  const traits = traitCache.get(word) ?? computeWordTraits(word);
  if (traitCache.size < 1024) traitCache.set(word, traits);
  const softDiff = Math.abs(traits.softness - (dna.softness ?? 55));
  const energyDiff = Math.abs(traits.energy - (dna.energy ?? 60));
  const mysteryDiff = Math.abs(traits.mystery - (dna.mystery ?? 65));
  const compDiff = Math.abs(traits.complexity - (dna.complexity ?? 50));

  // Higher score = closer match to DNA settings
  const avgDist = (softDiff + energyDiff + mysteryDiff + compDiff) / 4;
  return Math.max(1, 100 - avgDist);
}

export function selectWeightedWord(words, dna, rng, excludeWord = null) {
  const candidates = words.filter((w) => w !== excludeWord);
  if (candidates.length === 0) return words[0];

  const scored = candidates.map((w) => ({
    word: w,
    weight: Math.pow(scoreWordForDna(w, dna) / 25, 2),
  }));

  const totalWeight = scored.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const item of scored) {
    roll -= item.weight;
    if (roll <= 0) return item.word;
  }
  return scored[scored.length - 1].word;
}

export function describeDnaProfile(dna = DEFAULT_DNA) {
  const tags = [];
  if (dna.softness >= 65) tags.push('Fluid vowels');
  else if (dna.softness <= 35) tags.push('Sharp consonants');
  else tags.push('Balanced phonetics');

  if (dna.energy >= 65) tags.push('High-energy cadence');
  else if (dna.energy <= 35) tags.push('Calm cadence');

  if (dna.mystery >= 65) tags.push('Arcane / nocturnal');
  else if (dna.mystery <= 35) tags.push('Direct / clear');

  if (dna.complexity >= 68) tags.push('Layered structure');
  else if (dna.complexity <= 32) tags.push('Compact form');

  return tags;
}
