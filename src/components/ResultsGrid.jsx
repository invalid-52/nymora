import NameCard from './NameCard.jsx';
import { IconCheck, IconCopy, IconHeart, IconRefresh, IconSpark } from './Icons.jsx';

export default function ResultsGrid({
  result,
  config,
  isStale,
  savedSet,
  copiedKey,
  selectedId,
  canUndo,
  onCopy,
  onToggleSave,
  onToggleLock,
  onSelect,
  onQuickRemix,
  onRegenerateUnlocked,
  onUndo,
}) {
  const { items, seedUsed, exhausted, impossibleReason, guidance, warnings } = result;
  const featured = items[0] || null;
  const rest = items.slice(1);
  const lockedCount = items.filter((i) => i.locked).length;

  return (
    <div className="results-column">
      {/* Toolbar */}
      <div className="results-toolbar">
        <div className="toolbar-meta">
          <span className="status-pill">
            {items.length} / {config.batchSize} results
          </span>
          <span className="status-pill">Seed: {seedUsed}</span>
          {lockedCount > 0 && <span className="status-pill">{lockedCount} locked</span>}
          {isStale && (
            <span className="status-pill stale">Settings changed — regenerate to apply</span>
          )}
        </div>

        <div className="name-actions">
          {canUndo && (
            <button type="button" className="btn-secondary" onClick={onUndo}>
              Undo Batch
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onRegenerateUnlocked}>
            <IconRefresh size={14} />
            <span>{lockedCount > 0 ? 'Regenerate Unlocked' : 'Regenerate'}</span>
          </button>
        </div>
      </div>

      {/* Warnings */}
      {warnings && warnings.length > 0 && (
        <div className="alert-box warning" role="status">
          <div>{warnings.join(' ')}</div>
        </div>
      )}

      {/* Impossible or Exhausted State */}
      {impossibleReason && (
        <div className="alert-box error" role="alert">
          <div>
            <strong>Cannot satisfy constraints:</strong> {impossibleReason}
          </div>
        </div>
      )}

      {!impossibleReason && exhausted && guidance && (
        <div className="alert-box warning" role="status">
          <div>{guidance}</div>
        </div>
      )}

      {/* Featured Result */}
      {featured && (
        <section className="featured-card" aria-label="Featured generated name">
          <div>
            <div className="featured-eyebrow">Featured Identity · {featured.themeLabel}</div>
            <h2 className="featured-name">{featured.value}</h2>
            <p className="featured-sub">
              {featured.strategy} · {featured.origin} · {featured.value.length} characters
            </p>
          </div>
          <div className="name-actions">
            <button
              type="button"
              className={`btn-secondary${copiedKey === featured.id ? ' copied' : ''}`}
              onClick={() => onCopy(featured.id, featured.value)}
            >
              {copiedKey === featured.id ? <IconCheck /> : <IconCopy />}
              <span>{copiedKey === featured.id ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onToggleSave(featured)}
              aria-pressed={savedSet.has(featured.value)}
            >
              <IconHeart filled={savedSet.has(featured.value)} />
              <span>{savedSet.has(featured.value) ? 'Saved' : 'Save'}</span>
            </button>
            <button type="button" className="btn-secondary" onClick={() => onSelect(featured)}>
              <IconSpark size={14} />
              <span>Inspect in Studio</span>
            </button>
          </div>
        </section>
      )}

      {/* Grid */}
      {items.length === 0 && !impossibleReason ? (
        <div className="studio-panel" style={{ textAlign: 'center', padding: 36 }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            No names generated yet. Adjust your universe or click Forge to begin.
          </p>
        </div>
      ) : (
        <div className="results-grid">
          {rest.map((item, idx) => (
            <NameCard
              key={item.id}
              item={item}
              index={idx}
              isSaved={savedSet.has(item.value)}
              isCopied={copiedKey === item.id}
              isSelected={selectedId === item.id}
              onCopy={onCopy}
              onToggleSave={onToggleSave}
              onToggleLock={onToggleLock}
              onSelect={onSelect}
              onQuickRemix={onQuickRemix}
            />
          ))}
        </div>
      )}
    </div>
  );
}
