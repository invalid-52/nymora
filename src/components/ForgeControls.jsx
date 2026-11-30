import { useState } from 'react';
import { UNIVERSES } from '../engine/wordPools.js';
import { LENGTH_PRESETS, CASE_MODES, CHARSET_OPTIONS } from '../engine/formats.js';
import { generateRandomSeed } from '../engine/rng.js';
import IdentityDNA from './IdentityDNA.jsx';
import { IconRefresh, IconSpark } from './Icons.jsx';

const BATCH_SIZES = [8, 16, 32, 50];
const ALCHEMY_STRATEGIES = [
  { id: 'concat', label: 'Concat' },
  { id: 'overlap', label: 'Overlap' },
  { id: 'syllable', label: 'Syllable' },
  { id: 'initials', label: 'Initials' },
];

export default function ForgeControls({ config, onChangeConfig, onGenerate, isSticky }) {
  const [openSection, setOpenSection] = useState('alchemy'); // 'alchemy' | 'dna' | 'constraints' | null

  const update = (patch) => onChangeConfig({ ...config, ...patch });
  const updateAlchemy = (patch) =>
    onChangeConfig({ ...config, alchemy: { ...config.alchemy, ...patch } });

  return (
    <aside
      className={`controls-column${isSticky ? ' sticky-controls' : ''}`}
      aria-label="Name Forge Controls"
    >
      {/* Basic / Advanced Switch */}
      <div className="control-group">
        <div className="control-label-row">
          <span className="control-label">Studio Mode</span>
          <span className="control-value">{config.isAdvanced ? 'Advanced' : 'Basic'}</span>
        </div>
        <div className="segmented" role="group" aria-label="Studio Mode">
          <button
            type="button"
            className={`seg-btn${!config.isAdvanced ? ' active' : ''}`}
            onClick={() => update({ isAdvanced: false })}
            aria-pressed={!config.isAdvanced}
          >
            Basic
          </button>
          <button
            type="button"
            className={`seg-btn${config.isAdvanced ? ' active' : ''}`}
            onClick={() => update({ isAdvanced: true })}
            aria-pressed={config.isAdvanced}
          >
            Advanced
          </button>
        </div>
      </div>

      {/* Primary Universe */}
      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="primary-universe-select" className="control-label">
            Primary Universe
          </label>
          <span className="control-value">16 Curated</span>
        </div>
        <select
          id="primary-universe-select"
          className="select-field"
          value={config.primaryThemeId}
          onChange={(e) => {
            const nextPrimary = e.target.value;
            update({
              primaryThemeId: nextPrimary,
              secondaryThemeId:
                config.secondaryThemeId === nextPrimary ? '' : config.secondaryThemeId,
            });
          }}
        >
          {UNIVERSES.map((u) => (
            <option key={u.id} value={u.id}>
              {u.code} · {u.label}
            </option>
          ))}
        </select>
      </div>

      {/* Universe Fusion */}
      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="fusion-universe-select" className="control-label">
            Universe Fusion (Optional)
          </label>
          {config.secondaryThemeId && (
            <span className="control-value">
              {config.fusionRatio}% / {100 - config.fusionRatio}%
            </span>
          )}
        </div>
        <select
          id="fusion-universe-select"
          className="select-field"
          value={config.secondaryThemeId}
          onChange={(e) => update({ secondaryThemeId: e.target.value })}
        >
          <option value="">Single Universe (No Fusion)</option>
          {UNIVERSES.filter((u) => u.id !== config.primaryThemeId).map((u) => (
            <option key={u.id} value={u.id}>
              Fuse with {u.label}
            </option>
          ))}
        </select>
        {config.secondaryThemeId && (
          <div style={{ marginTop: 10 }}>
            <input
              type="range"
              min="15"
              max="85"
              value={config.fusionRatio}
              onChange={(e) => update({ fusionRatio: Number(e.target.value) })}
              className="range-slider"
              aria-label="Primary universe fusion weight"
            />
          </div>
        )}
      </div>

      {/* Length Preset */}
      <div className="control-group">
        <div className="control-label-row">
          <span className="control-label">Structure</span>
        </div>
        <div className="segmented" role="group" aria-label="Length Preset">
          {LENGTH_PRESETS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`seg-btn${config.lengthPreset === l.id ? ' active' : ''}`}
              onClick={() => update({ lengthPreset: l.id })}
              aria-pressed={config.lengthPreset === l.id}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Case Mode */}
      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="case-mode-select" className="control-label">
            Formatting &amp; Case
          </label>
        </div>
        <select
          id="case-mode-select"
          className="select-field"
          value={config.caseMode}
          onChange={(e) => update({ caseMode: e.target.value })}
        >
          {CASE_MODES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Numbers & Batch Size */}
      <div className="control-group input-row-2">
        <div>
          <div className="control-label-row">
            <label htmlFor="numbers-mode-select" className="control-label">
              Numbers
            </label>
          </div>
          <select
            id="numbers-mode-select"
            className="select-field"
            value={config.numbersMode}
            onChange={(e) => update({ numbersMode: e.target.value })}
          >
            <option value="auto">Auto (Long only)</option>
            <option value="off">Off</option>
            <option value="on">Random 1–99</option>
            <option value="custom">Custom Suffix</option>
          </select>
        </div>

        <div>
          <div className="control-label-row">
            <label htmlFor="batch-size-select" className="control-label">
              Batch Size
            </label>
          </div>
          <select
            id="batch-size-select"
            className="select-field"
            value={config.batchSize}
            onChange={(e) => update({ batchSize: Number(e.target.value) })}
          >
            {BATCH_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} names
              </option>
            ))}
          </select>
        </div>
      </div>

      {config.numbersMode === 'custom' && (
        <div className="control-group">
          <div className="control-label-row">
            <label htmlFor="custom-number-input" className="control-label">
              Custom Number / Tag
            </label>
          </div>
          <input
            id="custom-number-input"
            type="text"
            className="input-field"
            placeholder="e.g. 07, 42, x9"
            maxLength={6}
            value={config.customNumber}
            onChange={(e) => update({ customNumber: e.target.value })}
          />
        </div>
      )}

      {/* Advanced Progressive Disclosure */}
      {config.isAdvanced && (
        <div style={{ marginTop: 16 }}>
          {/* Word Alchemy */}
          <div className="disclosure-card">
            <button
              type="button"
              className="disclosure-trigger"
              aria-expanded={openSection === 'alchemy'}
              onClick={() => setOpenSection(openSection === 'alchemy' ? null : 'alchemy')}
            >
              <span>Word Alchemy &amp; Blending</span>
              <span>{openSection === 'alchemy' ? '−' : '+'}</span>
            </button>
            {openSection === 'alchemy' && (
              <div className="disclosure-body">
                <div className="control-group">
                  <div className="control-label-row">
                    <span className="control-label">Blend Strategy</span>
                  </div>
                  <div className="segmented">
                    {ALCHEMY_STRATEGIES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`seg-btn${config.alchemy.strategy === s.id ? ' active' : ''}`}
                        onClick={() => updateAlchemy({ strategy: s.id })}
                        aria-pressed={config.alchemy.strategy === s.id}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="custom-words-input" className="control-label">
                      Custom Words / Roots
                    </label>
                  </div>
                  <input
                    id="custom-words-input"
                    type="text"
                    className="input-field"
                    placeholder="e.g. kai, sol, drift"
                    value={config.alchemy.customWordsText}
                    onChange={(e) => updateAlchemy({ customWordsText: e.target.value })}
                  />
                </div>

                <div className="control-group input-row-2">
                  <div>
                    <div className="control-label-row">
                      <label htmlFor="alchemy-prefix" className="control-label">
                        Prefix
                      </label>
                    </div>
                    <input
                      id="alchemy-prefix"
                      type="text"
                      className="input-field"
                      placeholder="neo"
                      maxLength={10}
                      value={config.alchemy.prefix}
                      onChange={(e) => updateAlchemy({ prefix: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="control-label-row">
                      <label htmlFor="alchemy-suffix" className="control-label">
                        Suffix
                      </label>
                    </div>
                    <input
                      id="alchemy-suffix"
                      type="text"
                      className="input-field"
                      placeholder="ix"
                      maxLength={10}
                      value={config.alchemy.suffix}
                      onChange={(e) => updateAlchemy({ suffix: e.target.value })}
                    />
                  </div>
                </div>

                <div className="control-group input-row-2">
                  <div>
                    <div className="control-label-row">
                      <label htmlFor="alchemy-initials" className="control-label">
                        Initials
                      </label>
                    </div>
                    <input
                      id="alchemy-initials"
                      type="text"
                      className="input-field"
                      placeholder="RH"
                      maxLength={5}
                      value={config.alchemy.initials}
                      onChange={(e) => updateAlchemy({ initials: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={config.alchemy.exactMatch}
                        onChange={(e) => updateAlchemy({ exactMatch: e.target.checked })}
                      />
                      <span>Exact root</span>
                    </label>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="alchemy-include" className="control-label">
                      Must Include Term
                    </label>
                  </div>
                  <input
                    id="alchemy-include"
                    type="text"
                    className="input-field"
                    placeholder="Optional required substring"
                    value={config.alchemy.includeTerm}
                    onChange={(e) => updateAlchemy({ includeTerm: e.target.value })}
                  />
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="alchemy-avoid" className="control-label">
                      Avoid Terms
                    </label>
                  </div>
                  <input
                    id="alchemy-avoid"
                    type="text"
                    className="input-field"
                    placeholder="Comma-separated words to exclude"
                    value={config.alchemy.avoidText}
                    onChange={(e) => updateAlchemy({ avoidText: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Identity DNA */}
          <div className="disclosure-card">
            <button
              type="button"
              className="disclosure-trigger"
              aria-expanded={openSection === 'dna'}
              onClick={() => setOpenSection(openSection === 'dna' ? null : 'dna')}
            >
              <span>Identity DNA</span>
              <span>{openSection === 'dna' ? '−' : '+'}</span>
            </button>
            {openSection === 'dna' && (
              <div className="disclosure-body">
                <IdentityDNA dna={config.dna} onChange={(nextDna) => update({ dna: nextDna })} />
              </div>
            )}
          </div>

          {/* Constraints & Seed */}
          <div className="disclosure-card">
            <button
              type="button"
              className="disclosure-trigger"
              aria-expanded={openSection === 'constraints'}
              onClick={() => setOpenSection(openSection === 'constraints' ? null : 'constraints')}
            >
              <span>Length Limits, Charset &amp; Seed</span>
              <span>{openSection === 'constraints' ? '−' : '+'}</span>
            </button>
            {openSection === 'constraints' && (
              <div className="disclosure-body">
                <div className="control-group input-row-2">
                  <div>
                    <div className="control-label-row">
                      <label htmlFor="min-len-input" className="control-label">
                        Min Chars
                      </label>
                    </div>
                    <input
                      id="min-len-input"
                      type="number"
                      min="2"
                      max="36"
                      className="input-field"
                      value={config.minLength}
                      onChange={(e) => update({ minLength: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <div className="control-label-row">
                      <label htmlFor="max-len-input" className="control-label">
                        Max Chars
                      </label>
                    </div>
                    <input
                      id="max-len-input"
                      type="number"
                      min="3"
                      max="40"
                      className="input-field"
                      value={config.maxLength}
                      onChange={(e) => update({ maxLength: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="charset-select" className="control-label">
                      Allowed Characters
                    </label>
                  </div>
                  <select
                    id="charset-select"
                    className="select-field"
                    value={config.charset}
                    onChange={(e) => update({ charset: e.target.value })}
                  >
                    {CHARSET_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="seed-input" className="control-label">
                      Deterministic Seed
                    </label>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => update({ seed: generateRandomSeed() })}
                      title="Generate random seed"
                    >
                      <IconRefresh size={12} />
                      <span>New</span>
                    </button>
                  </div>
                  <input
                    id="seed-input"
                    type="text"
                    className="input-field"
                    placeholder="Leave blank for fresh random seed"
                    value={config.seed}
                    onChange={(e) => update({ seed: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Primary Generate CTA */}
      <div style={{ marginTop: 18 }}>
        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%' }}
          onClick={() => onGenerate(false)}
        >
          <IconSpark size={15} />
          <span>Forge {config.batchSize} Names</span>
        </button>
      </div>
    </aside>
  );
}
