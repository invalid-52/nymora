/**
 * Word Alchemy & Phonetic Blending Strategies.
 * Supports concatenation, overlap fusion, syllable fusion, initials, and exact custom anchoring.
 */

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y']);

/**
 * Finds a 1-3 character overlap between the end of `a` and start of `b`.
 * Falls back to clean concatenation if no natural overlap exists.
 */
export function overlapBlend(a, b) {
  const first = String(a || '').toLowerCase();
  const second = String(b || '').toLowerCase();
  if (!first || !second) return first || second;

  const maxOverlap = Math.min(3, first.length - 1, second.length - 1);
  for (let len = maxOverlap; len >= 1; len--) {
    if (first.slice(-len) === second.slice(0, len)) {
      return first + second.slice(len);
    }
  }

  // Avoid harsh triple identical consonants
  if (first.slice(-1) === second.charAt(0) && !VOWELS.has(first.slice(-1))) {
    return first + second.slice(1);
  }
  return first + second;
}

/**
 * Splits a word into a front syllable chunk and tail syllable chunk.
 */
function splitSyllableBoundary(word) {
  const w = String(word || '').toLowerCase();
  if (w.length <= 3) return [w, w];
  const mid = Math.floor(w.length / 2);
  // Prefer splitting right after a vowel near the middle
  for (let offset = 0; offset <= 2; offset++) {
    const idx = mid + offset;
    if (idx > 1 && idx < w.length - 1 && VOWELS.has(w[idx - 1])) {
      return [w.slice(0, idx), w.slice(idx)];
    }
    const idxLeft = mid - offset;
    if (idxLeft > 1 && idxLeft < w.length - 1 && VOWELS.has(w[idxLeft - 1])) {
      return [w.slice(0, idxLeft), w.slice(idxLeft)];
    }
  }
  return [w.slice(0, mid), w.slice(mid)];
}

/**
 * Fuses the opening syllable(s) of `a` with the closing syllable(s) of `b`.
 */
export function syllableBlend(a, b) {
  const [headA] = splitSyllableBoundary(a);
  const [, tailB] = splitSyllableBoundary(b);
  const merged = overlapBlend(headA, tailB);
  // Guard against overly short or awkward blends
  if (merged.length < 4) return overlapBlend(a, b);
  return merged;
}

/**
 * Builds parts array according to the chosen alchemy strategy.
 */
export function applyAlchemyStrategy({
  strategy = 'concat',
  wordA,
  wordB,
  customWord = '',
  initials = '',
  prefix = '',
  suffix = '',
  exactMatch = false,
}) {
  const anchor = (customWord || '').trim().toLowerCase();
  const init = (initials || '').trim().toLowerCase();
  const pre = (prefix || '').trim().toLowerCase();
  const suf = (suffix || '').trim().toLowerCase();

  let parts = [];
  let origin = 'Curated Pool';
  let strategyLabel = 'Two-Word Forge';

  if (anchor) {
    origin = 'User-Anchored';
    if (exactMatch || strategy === 'exact') {
      parts = wordA && wordA !== anchor ? [anchor, wordA] : [anchor];
      strategyLabel = 'Custom Exact Anchor';
    } else if (strategy === 'overlap') {
      parts = [overlapBlend(anchor, wordA)];
      origin = 'Invented Blend';
      strategyLabel = 'Alchemy Overlap';
    } else if (strategy === 'syllable') {
      parts = [syllableBlend(anchor, wordA)];
      origin = 'Invented Blend';
      strategyLabel = 'Syllable Fusion';
    } else {
      parts = [anchor, wordA].filter(Boolean);
      strategyLabel = 'Custom Concatenation';
    }
  } else if (strategy === 'initials' && init) {
    origin = 'User-Anchored';
    parts = [init, wordA].filter(Boolean);
    strategyLabel = 'Initials Forge';
  } else if (strategy === 'overlap' && wordA && wordB) {
    parts = [overlapBlend(wordA, wordB)];
    origin = 'Invented Blend';
    strategyLabel = 'Overlap Fusion';
  } else if (strategy === 'syllable' && wordA && wordB) {
    parts = [syllableBlend(wordA, wordB)];
    origin = 'Invented Blend';
    strategyLabel = 'Syllable Fusion';
  } else {
    parts = wordB ? [wordA, wordB] : [wordA];
    strategyLabel = wordB ? 'Two-Word Forge' : 'Single Root';
  }

  if (pre) {
    parts = [pre, ...parts];
  }
  if (suf) {
    parts = [...parts, suf];
  }

  return { parts, origin, strategyLabel };
}
