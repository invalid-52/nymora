import { useEffect, useRef } from 'react';
import { IconClose } from './Icons.jsx';

export default function SettingsModal({ open, prefs, onUpdatePrefs, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    if (open) element.showModal();
    return () => element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h2 id="settings-title" className="section-title">
            Studio Settings &amp; Accessibility
          </h2>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <IconClose />
          </button>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="control-group">
            <div className="control-label-row">
              <span className="control-label">Color Theme</span>
            </div>
            <div className="segmented">
              {[
                { id: 'system', label: 'System' },
                { id: 'dark', label: 'Midnight Dark' },
                { id: 'light', label: 'Daylight' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`seg-btn${prefs.themeMode === t.id ? ' active' : ''}`}
                  aria-pressed={prefs.themeMode === t.id}
                  onClick={() => onUpdatePrefs({ themeMode: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={prefs.motionEnabled}
              onChange={(e) => onUpdatePrefs({ motionEnabled: e.target.checked })}
            />
            <span>Enable subtle animations (automatically respects OS reduced-motion)</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={prefs.historyEnabled}
              onChange={(e) => onUpdatePrefs({ historyEnabled: e.target.checked })}
            />
            <span>Save generation history locally in browser</span>
          </label>

          <div className="alert-box">
            <div>
              <strong>Privacy Guarantee:</strong> NYMORA runs 100% locally in your browser. No
              words, seeds, or collections ever leave your device.
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
