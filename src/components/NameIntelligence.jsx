import { analyzeName } from '../engine/score.js';

export default function NameIntelligence({ item, config }) {
  if (!item) {
    return (
      <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
        Select a name card to inspect its formation strategy, components, and readability.
      </p>
    );
  }

  const info = analyzeName(item, config);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div className="control-label">Inspected Identity</div>
          <div
            style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, marginTop: 2 }}
          >
            {info.value}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="status-pill">{info.origin}</span>
          <span className="status-pill">Readability: {info.readability}</span>
          <span className="status-pill">{info.length} chars</span>
        </div>
      </div>

      <div className="input-row-2">
        <div className="alert-box" style={{ flexDirection: 'column', gap: 4 }}>
          <span className="control-label">Formation Strategy</span>
          <strong>{info.strategy}</strong>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {info.origin === 'Invented Blend'
              ? 'Invented phonetic blend — no fabricated etymology.'
              : 'Constructed deterministically from curated pool roots.'}
          </span>
        </div>

        <div className="alert-box" style={{ flexDirection: 'column', gap: 4 }}>
          <span className="control-label">Components</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {info.components && info.components.length > 0 ? (
              info.components.map((c, idx) => (
                <code key={idx} className="mini-tag">
                  {c}
                </code>
              ))
            ) : (
              <code className="mini-tag">{info.value}</code>
            )}
          </div>
        </div>
      </div>

      <div>
        <div className="control-label" style={{ marginBottom: 6 }}>
          Vibe &amp; Constraints Matched
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {info.vibeTags.map((tag) => (
            <span key={tag} className="mini-tag">
              {tag}
            </span>
          ))}
          {info.constraintsMatched.map((c) => (
            <span
              key={c}
              className="mini-tag"
              style={{ borderColor: 'var(--mint)', color: 'var(--mint)' }}
            >
              ✓ {c}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
