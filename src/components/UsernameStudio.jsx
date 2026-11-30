import { useState } from 'react';
import { HANDLE_PRESETS, validateHandle, generateHandleVariants } from '../engine/username.js';
import { IconCheck, IconCopy } from './Icons.jsx';

export default function UsernameStudio({ selectedName, onCopy, copiedKey }) {
  const [customInput, setCustomInput] = useState('');
  const [presetId, setPresetId] = useState('general');

  const activeName = customInput.trim() || selectedName || 'nymora';
  const validation = validateHandle(activeName, presetId);
  const variants = generateHandleVariants(activeName, presetId);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="input-row-2">
        <div>
          <div className="control-label-row">
            <label htmlFor="handle-test-input" className="control-label">
              Handle Input
            </label>
          </div>
          <input
            id="handle-test-input"
            type="text"
            className="input-field"
            placeholder={selectedName || 'Enter name to format as handle'}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
          />
        </div>
        <div>
          <div className="control-label-row">
            <label htmlFor="handle-preset-select" className="control-label">
              Platform Preset
            </label>
          </div>
          <select
            id="handle-preset-select"
            className="select-field"
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
          >
            {HANDLE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="alert-box" style={{ flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div>
            <span className="control-label">Normalized Safe Handle</span>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 18,
                fontWeight: 700,
                marginTop: 2,
              }}
            >
              @{validation.normalizedHandle || '—'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span
              className="status-pill"
              style={{
                borderColor: validation.valid ? 'var(--mint)' : 'var(--warning)',
                color: validation.valid ? 'var(--mint)' : 'var(--warning)',
              }}
            >
              {validation.valid ? 'Format Valid' : 'Normalized / Adjusted'}
            </span>
            {validation.normalizedHandle && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onCopy('studio-handle', validation.normalizedHandle)}
              >
                {copiedKey === 'studio-handle' ? <IconCheck /> : <IconCopy />}
                <span>{copiedKey === 'studio-handle' ? 'Copied' : 'Copy Handle'}</span>
              </button>
            )}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
          {validation.preset.rulesNote} (Format check only — does not verify live platform
          availability.)
        </p>

        {validation.issues.length > 0 && (
          <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12, color: 'var(--warning)' }}>
            {validation.issues.map((iss, idx) => (
              <li key={idx}>{iss}</li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="control-label" style={{ marginBottom: 8 }}>
          Compatible Handle Alternatives
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {variants.map((v) => {
            const key = `var-${v}`;
            return (
              <button
                key={v}
                type="button"
                className={`action-btn${copiedKey === key ? ' copied' : ''}`}
                onClick={() => onCopy(key, v)}
              >
                {copiedKey === key ? <IconCheck /> : <IconCopy />}
                <code>@{v}</code>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
