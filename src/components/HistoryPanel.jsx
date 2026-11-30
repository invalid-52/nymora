export default function HistoryPanel({
  history,
  historyEnabled,
  onToggleHistory,
  onRestore,
  onClearHistory,
}) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={historyEnabled}
            onChange={(e) => onToggleHistory(e.target.checked)}
          />
          <span>Record local generation history (max 25 batches)</span>
        </label>

        {history.length > 0 && (
          <button type="button" className="btn-secondary" onClick={onClearHistory}>
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          {historyEnabled
            ? 'Your recent generation batches and configurations will appear here.'
            : 'History recording is currently disabled.'}
        </p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {history.map((entry) => (
            <div key={entry.id} className="alert-box" style={{ alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>
                  {entry.summary} ·{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    Seed: {entry.seedUsed}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · Sample: <code>{entry.sample.join(', ')}</code>
                </div>
              </div>
              <button type="button" className="btn-secondary" onClick={() => onRestore(entry)}>
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
