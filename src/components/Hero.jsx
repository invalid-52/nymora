import { IconSpark } from './Icons.jsx';
import ExactSourceSvg from './ExactSourceSvg.jsx';

export default function Hero({
  activeUniverse,
  featuredName,
  useDefaultNLogo = true,
  resolvedTheme = 'dark',
  onScrollToForge,
  onOpenDiscover,
}) {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const isLight = resolvedTheme === 'light';

  const svgSrc = useDefaultNLogo
    ? `${baseUrl}nymora/hero-orbit.svg`
    : `${baseUrl}${activeUniverse.asset}`;

  const cropBox = useDefaultNLogo ? '330 20 710 660' : '165 10 280 260';
  const captionText = useDefaultNLogo
    ? 'The Identity Observatory'
    : `${activeUniverse.code} · ${activeUniverse.label}`;

  return (
    <section className="hero-section" aria-labelledby="hero-headline">
      <div>
        <div className="hero-eyebrow">
          <span className="local-dot" aria-hidden="true" />
          <span>Identity Observatory</span>
        </div>
        <h1 id="hero-headline" className="hero-title">
          Every identity begins
          <br />
          with a <em className="hero-title-accent">name.</em>
        </h1>
        <p className="hero-tagline">
          Blend words from sixteen naming universes. Shape their sound, save your favorites, and
          turn a name into your own identity card.
        </p>
        <div className="hero-cta-row">
          <button type="button" className="btn-primary" onClick={onScrollToForge}>
            <IconSpark size={15} />
            <span>Open Name Forge</span>
          </button>
          <button type="button" className="btn-secondary" onClick={onOpenDiscover}>
            <span>Explore presets</span>
          </button>
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-emblem-aura" aria-hidden="true" />
        <ExactSourceSvg
          src={svgSrc}
          uid={useDefaultNLogo ? 'hero-nymora-n' : `hero-${activeUniverse.id}`}
          cropViewBox={cropBox}
          keepGlow={!isLight}
          lightMode={isLight}
          className={`hero-orbit-img${!useDefaultNLogo ? ' exact-svg-theme' : ''}`}
          label={captionText}
        />
        <div className="hero-emblem-caption">
          <span>{activeUniverse.label}</span>
          <strong>{featuredName ?? captionText}</strong>
        </div>
      </div>
    </section>
  );
}
