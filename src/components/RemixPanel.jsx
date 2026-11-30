import { IconRefresh } from './Icons.jsx';

const REMIX_ACTIONS = [
  { id: 'root', label: 'Keep Root, Swap Partner' },
  { id: 'affix', label: 'Alter Prefix / Suffix' },
  { id: 'shorten', label: 'Shorten' },
  { id: 'extend', label: 'Extend' },
  { id: 'switchTheme', label: 'Switch Universe' },
  { id: 'soften', label: 'Soften Sound' },
  { id: 'sharpen', label: 'Sharpen Sound' },
  { id: 'restyle', label: 'Restyle Case' },
];

export default function RemixPanel({ item, onRemix }) {
  if (!item) {
    return (
      <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
        Select any generated name to remix it while keeping the rest of your batch intact.
      </p>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <div className="control-label">Active Remix Target</div>
        <div
          style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, marginTop: 4 }}
        >
          {item.value}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
          Root: <code>{item.rootWord || item.parts?.[0] || item.value}</code> · {item.themeLabel}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {REMIX_ACTIONS.map((act) => (
          <button
            key={act.id}
            type="button"
            className="btn-secondary"
            onClick={() => onRemix(item, act.id)}
          >
            <IconRefresh size={13} />
            <span>{act.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
