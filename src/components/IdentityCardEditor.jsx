import { useState, useEffect, useRef } from 'react';
import { getUniverseById, UNIVERSES } from '../engine/wordPools.js';
import { sanitizeUserText } from '../engine/normalize.js';

const CARD_SIZES = [
  { id: 'square', label: '1080 × 1080 (Square)', width: 1080, height: 1080 },
  { id: 'banner', label: '1200 × 630 (Banner)', width: 1200, height: 630 },
];

export default function IdentityCardEditor({ selectedName, themeId }) {
  const [nameText, setNameText] = useState(selectedName || 'Nymora');
  const [descriptor, setDescriptor] = useState('Every identity begins with a name.');
  const [cardThemeId, setCardThemeId] = useState(themeId || 'cosmic');
  const [typeface, setTypeface] = useState('Georgia, serif');
  const [bgStyle, setBgStyle] = useState('vector'); // 'vector' | 'universe'
  const [sizeId, setSizeId] = useState('square');
  const [exportStatus, setExportStatus] = useState('');
  const [exportError, setExportError] = useState('');

  const canvasRef = useRef(null);
  const baseUrl = import.meta.env.BASE_URL || '/';

  useEffect(() => {
    if (selectedName) setNameText(selectedName);
  }, [selectedName]);

  useEffect(() => {
    if (themeId) setCardThemeId(themeId);
  }, [themeId]);

  const activeUniverse = getUniverseById(cardThemeId);
  const activeSize = CARD_SIZES.find((s) => s.id === sizeId) || CARD_SIZES[0];

  const renderCardToCanvas = async (canvas, width, height) => {
    const ctx = canvas.getContext('2d');
    canvas.width = width;
    canvas.height = height;

    // Base midnight background
    ctx.fillStyle = '#0B0B14';
    ctx.fillRect(0, 0, width, height);

    if (bgStyle === 'vector') {
      try {
        await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const scale = Math.max(width / img.width, height / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = `${baseUrl}nymora/identity-card-background.svg`;
        });
      } catch {
        // Fallback gradient below if SVG fails
      }
    }

    // Accent radial glow
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      20,
      width * 0.5,
      height * 0.48,
      width * 0.52,
    );
    grad.addColorStop(0, `${activeUniverse.accent}33`);
    grad.addColorStop(0.55, `${activeUniverse.secondary}18`);
    grad.addColorStop(1, 'rgba(11, 11, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Outer geometric frame
    const pad = Math.round(Math.min(width, height) * 0.055);
    ctx.strokeStyle = 'rgba(186, 164, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

    // Top brand header
    ctx.fillStyle = '#ADA8BF';
    ctx.font = `600 ${Math.round(height * 0.024)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`NYMORA  ·  ${activeUniverse.label.toUpperCase()}`, pad + 36, pad + 56);

    // Mint indicator dot
    ctx.beginPath();
    ctx.arc(width - pad - 44, pad + 48, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#A3FBE0';
    ctx.fill();

    // Auto-fit main name text
    const displayName = sanitizeUserText(nameText || 'Nymora', 40) || 'Nymora';
    const maxTextWidth = width - pad * 2 - 88;
    let fontSize = Math.round(height * (sizeId === 'square' ? 0.11 : 0.145));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    while (fontSize > 32) {
      ctx.font = `700 ${fontSize}px ${typeface}`;
      if (ctx.measureText(displayName).width <= maxTextWidth) break;
      fontSize -= 4;
    }

    ctx.fillStyle = '#F4F0FF';
    ctx.fillText(displayName, width / 2, height * 0.48, maxTextWidth);

    // Descriptor / tagline
    const subText = sanitizeUserText(descriptor, 72);
    if (subText) {
      ctx.font = `400 ${Math.round(height * 0.028)}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = activeUniverse.accent;
      ctx.fillText(subText, width / 2, height * 0.48 + fontSize * 0.88, maxTextWidth);
    }

    // Footer attribution
    ctx.font = `500 ${Math.round(height * 0.02)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#847E9B';
    ctx.textAlign = 'left';
    ctx.fillText('Designed & Developed by RHLIVERSE', pad + 36, height - pad - 34);
    ctx.textAlign = 'right';
    ctx.fillText('NYMORA — THE IDENTITY STUDIO', width - pad - 36, height - pad - 34);
  };

  useEffect(() => {
    const staging = document.createElement('canvas');
    let current = true;
    renderCardToCanvas(staging, activeSize.width, activeSize.height)
      .then(() => {
        if (!current) return;
        const canvas = canvasRef.current;
        canvas.width = staging.width;
        canvas.height = staging.height;
        canvas.getContext('2d').drawImage(staging, 0, 0);
      })
      .catch(() => {
        if (current) setExportError('Unable to render the card preview.');
      });
    return () => {
      current = false;
    };
  }, [nameText, descriptor, cardThemeId, bgStyle, sizeId, typeface]);

  const handleDownloadPng = async () => {
    setExportError('');
    setExportStatus('');
    try {
      const exportCanvas = document.createElement('canvas');
      await renderCardToCanvas(exportCanvas, activeSize.width, activeSize.height);
      const blob = await new Promise((resolve) => exportCanvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Canvas export failed');

      const safeFile = (sanitizeUserText(nameText, 24) || 'nymora-card')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nymora-${safeFile}-${activeSize.width}x${activeSize.height}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportStatus(`Exported ${activeSize.width}×${activeSize.height} PNG.`);
    } catch {
      setExportError('Unable to export PNG in this browser context.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="input-row-2">
        <div>
          <div className="control-label-row">
            <label htmlFor="card-name-input" className="control-label">
              Card Name
            </label>
          </div>
          <input
            id="card-name-input"
            type="text"
            className="input-field"
            maxLength={36}
            value={nameText}
            onChange={(e) => setNameText(e.target.value)}
          />
        </div>
        <div>
          <div className="control-label-row">
            <label htmlFor="card-desc-input" className="control-label">
              Subtitle
            </label>
          </div>
          <input
            id="card-desc-input"
            type="text"
            className="input-field"
            maxLength={64}
            value={descriptor}
            onChange={(e) => setDescriptor(e.target.value)}
          />
        </div>
      </div>

      <div className="input-row-2">
        <div>
          <div className="control-label-row">
            <label htmlFor="card-theme-select" className="control-label">
              Universe Accent
            </label>
          </div>
          <select
            id="card-theme-select"
            className="select-field"
            value={cardThemeId}
            onChange={(e) => setCardThemeId(e.target.value)}
          >
            {UNIVERSES.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="control-label-row">
            <label htmlFor="card-size-select" className="control-label">
              Export Dimensions
            </label>
          </div>
          <select
            id="card-size-select"
            className="select-field"
            value={sizeId}
            onChange={(e) => setSizeId(e.target.value)}
          >
            {CARD_SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="control-label">
        Card typeface
        <select
          className="select-field"
          value={typeface}
          onChange={(e) => setTypeface(e.target.value)}
        >
          <option value="Georgia, serif">Editorial serif</option>
          <option value="system-ui, sans-serif">Studio sans</option>
          <option value="monospace">Technical mono</option>
        </select>
      </label>
      <div className="segmented" role="group" aria-label="Card Background Style">
        <button
          type="button"
          className={`seg-btn${bgStyle === 'vector' ? ' active' : ''}`}
          onClick={() => setBgStyle('vector')}
        >
          Orbital Vector Artwork
        </button>
        <button
          type="button"
          className={`seg-btn${bgStyle === 'universe' ? ' active' : ''}`}
          onClick={() => setBgStyle('universe')}
        >
          Minimal Universe Glow
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          aria-label={`Identity card preview for ${nameText || 'Nymora'} in ${
            activeUniverse.label
          } theme`}
          style={{
            width: '100%',
            maxWidth: sizeId === 'square' ? 360 : 520,
            height: 'auto',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-strong)',
          }}
        />
      </div>

      {exportError && <div className="alert-box error">{exportError}</div>}
      {exportStatus && <div className="alert-box">{exportStatus}</div>}

      <div className="name-actions">
        <button type="button" className="btn-primary" onClick={handleDownloadPng}>
          Download PNG ({activeSize.width}×{activeSize.height})
        </button>
      </div>
    </div>
  );
}
