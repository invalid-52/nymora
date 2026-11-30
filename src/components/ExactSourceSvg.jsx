import { useEffect, useMemo, useState } from 'react';

const svgCache = new Map();

function stripBackgroundAndNamespace(rawSvg, uid, options = {}) {
  const { cropViewBox = null, keepGlow = true, lightMode = false } = options;

  let svg = rawSvg
    // Remove XML declaration if any
    .replace(/<\?xml[^>]*\?>/gi, '')
    // Remove opaque background rects (e.g. fill="#11101D" or fill="#19162A")
    .replace(/<rect[^>]*fill="#(11101D|0B0B14|19162A)"[^>]*\/?>/gi, '');

  if (!keepGlow) {
    // Remove large radial glow ellipse when rendering a small icon mark
    svg = svg.replace(/<ellipse[^>]*fill="url\(#g\)"[^>]*\/?>/gi, '');
  }

  // In light mode, make faint light-purple stars/rings deeper so they remain visible on white/alabaster
  if (lightMode) {
    svg = svg
      .replace(/fill="#D5C7FF"/gi, 'fill="#6D4AFF"')
      .replace(/stroke="#B69BFF"/gi, 'stroke="#6D4AFF"')
      .replace(/stroke="#BCA7FF"/gi, 'stroke="#6D4AFF"')
      .replace(/stop-color="#F1EBFF"/gi, 'stop-color="#4C28E8"')
      .replace(/stop-color="#BBA3FF"/gi, 'stop-color="#6D4AFF"')
      .replace(/stop-color="#E2D7FF"/gi, 'stop-color="#5B35F0"')
      .replace(/stop-color="#F4F0FF"/gi, 'stop-color="#1E1B4B"')
      .replace(/fill="#F4F0FF"/gi, 'fill="#1E1B4B"')
      .replace(/stroke="#F4F0FF"/gi, 'stroke="#1E1B4B"')
      .replace(/stop-color="#FFFFFF"/gi, 'stop-color="#312E81"')
      .replace(/stroke="#FFFFFF"/gi, 'stroke="#4C28E8"');
  }

  // Namespace gradient IDs so multiple SVGs on the same page don't collide
  const ids = ['g', 's', 'a', 'n'];
  for (const id of ids) {
    const idRe = new RegExp(`id="${id}"`, 'g');
    const urlRe = new RegExp(`url\\(#${id}\\)`, 'g');
    svg = svg.replace(idRe, `id="${uid}-${id}"`).replace(urlRe, `url(#${uid}-${id})`);
  }

  // Ensure responsive sizing and transparent background
  svg = svg.replace(/<svg\s+([^>]*)>/i, (_, attrs) => {
    let cleaned = attrs.replace(/\swidth="[^"]*"/gi, '').replace(/\sheight="[^"]*"/gi, '');
    if (cropViewBox) {
      cleaned = cleaned.replace(/\sviewBox="[^"]*"/gi, '');
      cleaned += ` viewBox="${cropViewBox}"`;
    }
    return `<svg ${cleaned} style="width:100%;height:100%;display:block;background:transparent">`;
  });

  return svg;
}

export default function ExactSourceSvg({
  src,
  uid,
  cropViewBox = null,
  keepGlow = true,
  lightMode = false,
  className = '',
  label = 'NYMORA vector artwork',
}) {
  const [rawSvg, setRawSvg] = useState(() => svgCache.get(src) || '');

  useEffect(() => {
    let active = true;
    if (svgCache.has(src)) {
      setRawSvg(svgCache.get(src));
      return () => {
        active = false;
      };
    }

    fetch(src)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (text) {
          svgCache.set(src, text);
          if (active) setRawSvg(text);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [src]);

  const image = useMemo(() => {
    if (!rawSvg.trimStart().startsWith('<svg')) return undefined;
    const artwork = stripBackgroundAndNamespace(rawSvg, uid, { cropViewBox, keepGlow, lightMode });
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork);
  }, [rawSvg, uid, cropViewBox, keepGlow, lightMode]);

  return (
    <div className={className}>
      {image && <img src={image} alt={label} width="100%" height="100%" />}
    </div>
  );
}
