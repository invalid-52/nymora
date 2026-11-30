/**
 * Local export utilities (JSON, TXT, CSV with formula-injection escaping) & clipboard helper.
 */

import { escapeCsvCell } from '../engine/normalize.js';

export function exportAsTxt(items) {
  return items.map((i) => i.value).join('\n');
}

export function exportAsJson(items, collections = []) {
  return JSON.stringify(
    {
      brand: 'NYMORA',
      exportedAt: new Date().toISOString(),
      collections,
      items,
    },
    null,
    2,
  );
}

export function exportAsCsv(items) {
  const header = ['Nickname', 'Universe', 'Collection', 'Tags', 'CreatedAt'].join(',');
  const rows = items.map((item) =>
    [
      escapeCsvCell(item.value),
      escapeCsvCell(item.themeLabel || item.themeId || ''),
      escapeCsvCell(item.collectionId || 'favorites'),
      escapeCsvCell((item.tags || []).join('; ')),
      escapeCsvCell(item.createdAt ? new Date(item.createdAt).toISOString() : ''),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

export function triggerTextDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyTextSafe(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch {
      // Fall through to legacy fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok ? { ok: true } : { ok: false, error: 'Clipboard access was denied by your browser.' };
  } catch {
    return { ok: false, error: 'Clipboard unavailable. Select and copy manually.' };
  }
}
