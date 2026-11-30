import {
  DISCOVERY_PRESETS,
  getUniverseOfTheDay,
  createSurpriseConfig,
} from '../services/discovery.js';
import { IconSpark } from './Icons.jsx';

export default function DiscoveryView({ onApplyPreset }) {
  const { universe: dailyUniverse, dateLabel } = getUniverseOfTheDay();
  const baseUrl = import.meta.env.BASE_URL || '/';

  const handleSurprise = () => {
    const cfg = createSurpriseConfig(String(Date.now()));
    onApplyPreset(cfg);
  };

  return (
    <section aria-labelledby="discovery-heading" style={{ display: 'grid', gap: 20 }}>
      <div className="section-header">
        <div>
          <h2 id="discovery-heading" className="section-title">
            Discovery Mode
          </h2>
          <p className="section-sub">
            Curated fusion presets and today&apos;s featured universe to spark new directions.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={handleSurprise}>
          <IconSpark size={15} />
          <span>Surprise Me</span>
        </button>
      </div>

      {/* Universe of the Day */}
      <div className="featured-card" style={{ borderColor: dailyUniverse.accent }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <img
            src={`${baseUrl}${dailyUniverse.asset}`}
            alt={`${dailyUniverse.label} emblem`}
            style={{
              width: 140,
              height: 82,
              objectFit: 'cover',
              borderRadius: 12,
              background: '#0B0B14',
            }}
          />
          <div>
            <div className="featured-eyebrow">Universe of the Day · {dateLabel}</div>
            <h3 style={{ margin: '2px 0 4px', fontFamily: 'var(--font-display)', fontSize: 22 }}>
              {dailyUniverse.code} · {dailyUniverse.label}
            </h3>
            <p className="featured-sub" style={{ margin: 0 }}>
              {dailyUniverse.tagline}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() =>
            onApplyPreset({
              primaryThemeId: dailyUniverse.id,
              secondaryThemeId: '',
              dna: dailyUniverse.dnaBias,
            })
          }
        >
          Forge in {dailyUniverse.label}
        </button>
      </div>

      {/* Curated Presets */}
      <div className="results-grid">
        {DISCOVERY_PRESETS.map((preset) => (
          <article key={preset.id} className="name-card">
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                {preset.title}
              </div>
              <p style={{ margin: '6px 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                {preset.description}
              </p>
            </div>
            <div className="name-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onApplyPreset(preset.config)}
              >
                <IconSpark size={13} />
                <span>Load Preset in Forge</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
