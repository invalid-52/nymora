import { UNIVERSES } from '../engine/wordPools.js';
import ExactSourceSvg from './ExactSourceSvg.jsx';

export default function UniversePicker({
  primaryThemeId,
  secondaryThemeId,
  resolvedTheme = 'dark',
  onSelectPrimary,
  onSelectSecondary,
}) {
  const baseUrl = import.meta.env.BASE_URL || '/';
  return (
    <section aria-labelledby="universes-heading">
      <div className="section-header">
        <div>
          <h2 id="universes-heading" className="section-title">
            16 Naming Universes
          </h2>
          <p className="section-sub">
            Select a primary universe, or pair a second universe to activate Universe Fusion.
          </p>
        </div>
        {secondaryThemeId && (
          <button type="button" className="btn-secondary" onClick={() => onSelectSecondary('')}>
            Clear Fusion
          </button>
        )}
      </div>

      <div className="universe-grid">
        {UNIVERSES.map((u) => {
          const isPrimary = u.id === primaryThemeId;
          const isSecondary = u.id === secondaryThemeId;
          return (
            <div
              key={u.id}
              className={`universe-card${isPrimary || isSecondary ? ' active' : ''}`}
              style={{ '--card-accent': u.accent }}
            >
              <div className="universe-art-wrap">
                <ExactSourceSvg
                  src={`${baseUrl}${u.asset}`}
                  uid={`card-${u.id}`}
                  cropViewBox="165 10 280 260"
                  keepGlow={resolvedTheme === 'dark'}
                  lightMode={resolvedTheme === 'light'}
                  className="universe-art exact-svg-theme"
                  label={`${u.label} universe emblem`}
                />
                <span className="universe-code">{u.code}</span>
              </div>

              <div className="universe-meta">
                <span className="universe-name">{u.label}</span>
                {isPrimary && <span className="universe-selected-badge">Primary</span>}
                {isSecondary && <span className="universe-selected-badge">Fusion</span>}
              </div>

              <p className="universe-tagline">{u.tagline}</p>

              <div className="name-actions">
                <button
                  type="button"
                  className={`action-btn${isPrimary ? ' active' : ''}`}
                  onClick={() => onSelectPrimary(u.id)}
                  aria-pressed={isPrimary}
                >
                  {isPrimary ? 'Active Primary' : 'Use Primary'}
                </button>
                <button
                  type="button"
                  className={`action-btn${isSecondary ? ' active' : ''}`}
                  onClick={() => onSelectSecondary(isSecondary ? '' : u.id)}
                  disabled={isPrimary}
                  aria-pressed={isSecondary}
                >
                  {isSecondary ? 'Remove Fuse' : '+ Fuse'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
