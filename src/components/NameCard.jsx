import { IconCheck, IconCopy, IconHeart, IconLock, IconRefresh } from './Icons.jsx';

export default function NameCard({
  item,
  index,
  isSaved,
  isCopied,
  isSelected,
  onCopy,
  onToggleSave,
  onToggleLock,
  onSelect,
  onQuickRemix,
}) {
  const staggerMs = Math.min(index, 12) * 18;

  return (
    <article
      className={`name-card name-card-reveal${item.locked ? ' locked' : ''}${
        isSelected ? ' selected' : ''
      }`}
      style={{ animationDelay: `${staggerMs}ms` }}
    >
      <div className="name-card-top">
        <div>
          <div className="name-value">{item.value}</div>
          <div className="name-meta-row" style={{ marginTop: 6 }}>
            <span className="mini-tag">{item.themeLabel}</span>
            <span className="mini-tag">{item.value.length} chars</span>
            {item.locked && (
              <span className="mini-tag" style={{ color: 'var(--mint)' }}>
                Locked
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="name-actions">
        <button
          type="button"
          className={`action-btn${isCopied ? ' copied' : ''}`}
          onClick={() => onCopy(item.id, item.value)}
          aria-label={`Copy ${item.value}`}
        >
          {isCopied ? <IconCheck /> : <IconCopy />}
          <span>{isCopied ? 'Copied' : 'Copy'}</span>
        </button>

        <button
          type="button"
          className={`action-btn${isSaved ? ' active' : ''}`}
          onClick={() => onToggleSave(item)}
          aria-pressed={isSaved}
          aria-label={
            isSaved ? `Remove ${item.value} from favorites` : `Save ${item.value} to favorites`
          }
        >
          <IconHeart filled={isSaved} />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          className={`action-btn${item.locked ? ' active' : ''}`}
          onClick={() => onToggleLock(item.id)}
          aria-pressed={item.locked}
          aria-label={item.locked ? `Unlock ${item.value}` : `Lock ${item.value}`}
          title="Lock during regeneration"
        >
          <IconLock locked={item.locked} />
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={() => onQuickRemix(item)}
          aria-label={`Remix ${item.value}`}
          title="Quick remix this name"
        >
          <IconRefresh size={13} />
          <span>Remix</span>
        </button>

        <button
          type="button"
          className={`action-btn${isSelected ? ' active' : ''}`}
          onClick={() => onSelect(item)}
          aria-pressed={isSelected}
          aria-label={`Inspect and style ${item.value} in Studio`}
        >
          <span>Studio</span>
        </button>
      </div>
    </article>
  );
}
