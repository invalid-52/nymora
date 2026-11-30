import { describeDnaProfile } from '../engine/dna.js';

export default function IdentityDNA({ dna, onChange }) {
  const traits = describeDnaProfile(dna);

  // 4-axis radar coordinates around (80, 80) with max radius 56
  const cx = 80;
  const cy = 80;
  const maxR = 54;
  const axes = [
    { key: 'softness', label: 'Soft', angle: -Math.PI / 2, val: dna.softness },
    { key: 'energy', label: 'Energy', angle: 0, val: dna.energy },
    { key: 'mystery', label: 'Mystery', angle: Math.PI / 2, val: dna.mystery },
    { key: 'complexity', label: 'Complex', angle: Math.PI, val: dna.complexity },
  ];

  const points = axes
    .map((a) => {
      const r = (a.val / 100) * maxR;
      const x = cx + Math.cos(a.angle) * r;
      const y = cy + Math.sin(a.angle) * r;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const updateField = (key, value) => {
    onChange({ ...dna, [key]: Number(value) });
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
        <svg
          width="116"
          height="116"
          viewBox="0 0 160 160"
          role="img"
          aria-label={`Identity DNA profile: ${traits.join(', ')}`}
          style={{ flexShrink: 0 }}
        >
          {[0.33, 0.66, 1].map((scale) => (
            <polygon
              key={scale}
              points={axes
                .map((a) => {
                  const r = scale * maxR;
                  return `${(cx + Math.cos(a.angle) * r).toFixed(1)},${(
                    cy +
                    Math.sin(a.angle) * r
                  ).toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1"
            />
          ))}
          <line
            x1={cx}
            y1={cy - maxR}
            x2={cx}
            y2={cy + maxR}
            stroke="var(--border)"
            strokeWidth="1"
          />
          <line
            x1={cx - maxR}
            y1={cy}
            x2={cx + maxR}
            y2={cy}
            stroke="var(--border)"
            strokeWidth="1"
          />
          <polygon
            points={points}
            fill="color-mix(in srgb, var(--accent) 26%, transparent)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <circle cx={cx} cy={cy} r="2.5" fill="var(--mint)" />
        </svg>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {traits.map((t) => (
            <span key={t} className="mini-tag">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="dna-softness" className="control-label">
            Sharp ↔ Soft
          </label>
          <span className="control-value">{dna.softness}</span>
        </div>
        <input
          id="dna-softness"
          type="range"
          min="0"
          max="100"
          value={dna.softness}
          onChange={(e) => updateField('softness', e.target.value)}
          className="range-slider"
        />
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="dna-energy" className="control-label">
            Calm ↔ Energy
          </label>
          <span className="control-value">{dna.energy}</span>
        </div>
        <input
          id="dna-energy"
          type="range"
          min="0"
          max="100"
          value={dna.energy}
          onChange={(e) => updateField('energy', e.target.value)}
          className="range-slider"
        />
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="dna-mystery" className="control-label">
            Direct ↔ Mystery
          </label>
          <span className="control-value">{dna.mystery}</span>
        </div>
        <input
          id="dna-mystery"
          type="range"
          min="0"
          max="100"
          value={dna.mystery}
          onChange={(e) => updateField('mystery', e.target.value)}
          className="range-slider"
        />
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="dna-complexity" className="control-label">
            Minimal ↔ Complex
          </label>
          <span className="control-value">{dna.complexity}</span>
        </div>
        <input
          id="dna-complexity"
          type="range"
          min="0"
          max="100"
          value={dna.complexity}
          onChange={(e) => updateField('complexity', e.target.value)}
          className="range-slider"
        />
      </div>
    </div>
  );
}
