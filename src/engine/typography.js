/**
 * Typography Lab — Typeface previews, capitalization styles, and optional Unicode transforms.
 * Clearly distinguishes visual preview / Unicode styling from canonical plain-text handles.
 */

export const TYPEFACE_PRESETS = [
  {
    id: 'editorial',
    label: 'Editorial Sans',
    fontFamily: "'Space Grotesk', 'Inter', system-ui, -apple-system, sans-serif",
    letterSpacing: '-0.02em',
  },
  {
    id: 'serif',
    label: 'Modern Serif',
    fontFamily: "Georgia, 'Times New Roman', serif",
    letterSpacing: '-0.01em',
  },
  {
    id: 'mono',
    label: 'Technical Mono',
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    letterSpacing: '0.02em',
  },
  {
    id: 'wide',
    label: 'Wide Display',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    letterSpacing: '0.14em',
  },
];

export const UNICODE_STYLES = [
  { id: 'none', label: 'Plain (Handle-Safe)', handleSafe: true },
  { id: 'smallcaps', label: 'Sᴍᴀʟʟ Cᴀᴘs', handleSafe: false },
  { id: 'boldsans', label: '𝗕𝗼𝗹𝗱 𝗦𝗮𝗻𝘀', handleSafe: false },
  { id: 'monospace', label: '𝙼𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎', handleSafe: false },
  { id: 'fullwidth', label: 'Ｆｕｌｌｗｉｄｔｈ', handleSafe: false },
];

const SMALL_CAPS_MAP = {
  a: 'ᴀ',
  b: 'ʙ',
  c: 'ᴄ',
  d: 'ᴅ',
  e: 'ᴇ',
  f: 'ғ',
  g: 'ɢ',
  h: 'ʜ',
  i: 'ɪ',
  j: 'ᴊ',
  k: 'ᴋ',
  l: 'ʟ',
  m: 'ᴍ',
  n: 'ɴ',
  o: 'ᴏ',
  p: 'ᴘ',
  q: 'ǫ',
  r: 'ʀ',
  s: 's',
  t: 'ᴛ',
  u: 'ᴜ',
  v: 'ᴠ',
  w: 'ᴡ',
  x: 'x',
  y: 'ʏ',
  z: 'ᴢ',
};

function shiftRange(str, upperStart, lowerStart, digitStart = null) {
  return Array.from(str)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (digitStart !== null && code >= 48 && code <= 57) {
        return String.fromCodePoint(digitStart + (code - 48));
      }
      return ch;
    })
    .join('');
}

export function applyUnicodeTransform(text, styleId) {
  const input = String(text || '');
  switch (styleId) {
    case 'smallcaps':
      return Array.from(input)
        .map((ch) => SMALL_CAPS_MAP[ch.toLowerCase()] || ch)
        .join('');
    case 'boldsans':
      return shiftRange(input, 0x1d5d4, 0x1d5ee, 0x1d7ec);
    case 'monospace':
      return shiftRange(input, 0x1d670, 0x1d68a, 0x1d7f6);
    case 'fullwidth':
      return Array.from(input)
        .map((ch) => {
          const c = ch.charCodeAt(0);
          if (c >= 33 && c <= 126) return String.fromCodePoint(0xff01 + (c - 33));
          if (c === 32) return '\u3000';
          return ch;
        })
        .join('');
    case 'none':
    default:
      return input;
  }
}

export function applyDisplayCasing(text, casingId) {
  const input = String(text || '');
  switch (casingId) {
    case 'lower':
      return input.toLowerCase();
    case 'upper':
      return input.toUpperCase();
    case 'title':
      return input.replace(/\b\w/g, (c) => c.toUpperCase());
    case 'spaced':
      return Array.from(input).join(' ');
    case 'original':
    default:
      return input;
  }
}
