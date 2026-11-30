import { useState } from 'react';
import {
  TYPEFACE_PRESETS,
  UNICODE_STYLES,
  applyUnicodeTransform,
  applyDisplayCasing,
} from '../engine/typography.js';
import { IconCheck, IconCopy } from './Icons.jsx';

export default function TypographyLab({ selectedName, onCopy, copiedKey }) {
  const [typefaceId, setTypefaceId] = useState('editorial');
  const [casingId, setCasingId] = useState('original');
  const [unicodeId, setUnicodeId] = useState('none');

  const rawText = selectedName || 'Nymora';
  const casedText = applyDisplayCasing(rawText, casingId);
  const finalStyled = applyUnicodeTransform(casedText, unicodeId);
  const activeFont = TYPEFACE_PRESETS.find((t) => t.id === typefaceId) || TYPEFACE_PRESETS[0];
  const activeUnicode = UNICODE_STYLES.find((u) => u.id === unicodeId) || UNICODE_STYLES[0];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div
        style={{
          padding: '28px 20px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--surface-panel)',
          border: '1px solid var(--border)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: activeFont.fontFamily,
            letterSpacing: activeFont.letterSpacing,
            fontSize: 'clamp(1.6rem, 3.5vw, 2.5rem)',
            fontWeight: 700,
            wordBreak: 'break-word',
          }}
        >
          {finalStyled}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
          Canonical plain text: <code>{rawText}</code>
        </div>
      </div>

      <div className="input-row-2">
        <div>
          <div className="control-label-row">
            <label htmlFor="typo-face" className="control-label">
              Typeface Preview
            </label>
          </div>
          <select
            id="typo-face"
            className="select-field"
            value={typefaceId}
            onChange={(e) => setTypefaceId(e.target.value)}
          >
            {TYPEFACE_PRESETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="control-label-row">
            <label htmlFor="typo-casing" className="control-label">
              Display Casing
            </label>
          </div>
          <select
            id="typo-casing"
            className="select-field"
            value={casingId}
            onChange={(e) => setCasingId(e.target.value)}
          >
            <option value="original">Original</option>
            <option value="lower">lowercase</option>
            <option value="upper">UPPERCASE</option>
            <option value="title">Title Case</option>
            <option value="spaced">S p a c e d</option>
          </select>
        </div>
      </div>

      <div>
        <div className="control-label" style={{ marginBottom: 8 }}>
          Optional Unicode Transform
        </div>
        <div className="segmented">
          {UNICODE_STYLES.map((u) => (
            <button
              key={u.id}
              type="button"
              className={`seg-btn${unicodeId === u.id ? ' active' : ''}`}
              onClick={() => setUnicodeId(u.id)}
              aria-pressed={unicodeId === u.id}
            >
              {u.label}
            </button>
          ))}
        </div>
      </div>

      {!activeUnicode.handleSafe && (
        <div className="alert-box warning" role="status">
          <div>
            Unicode stylized characters are decorative and may be rejected by username handles or
            screen readers. Use Plain Copy for accounts.
          </div>
        </div>
      )}

      <div className="name-actions">
        <button type="button" className="btn-primary" onClick={() => onCopy('typo-plain', rawText)}>
          {copiedKey === 'typo-plain' ? <IconCheck /> : <IconCopy />}
          <span>{copiedKey === 'typo-plain' ? 'Copied Plain' : 'Copy Plain Text'}</span>
        </button>

        {unicodeId !== 'none' && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onCopy('typo-styled', finalStyled)}
          >
            {copiedKey === 'typo-styled' ? <IconCheck /> : <IconCopy />}
            <span>{copiedKey === 'typo-styled' ? 'Copied Unicode' : 'Copy Styled Unicode'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
