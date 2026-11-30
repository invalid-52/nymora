import { useState } from 'react';
import { IconHeart, IconMenu, IconMoon, IconSliders, IconSun, IconClose } from './Icons.jsx';
import ExactSourceSvg from './ExactSourceSvg.jsx';
import { getUniverseById } from '../engine/wordPools.js';

export default function AppShell({
  activeView,
  activeDesignTheme = 'nymora',
  onNavigate,
  collectionsCount,
  resolvedTheme,
  onToggleTheme,
  onOpenSettings,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const baseUrl = import.meta.env.BASE_URL || '/';
  const isDefaultN = activeDesignTheme === 'nymora';
  const markSrc = isDefaultN
    ? `${baseUrl}nymora/brand-mark.svg`
    : `${baseUrl}${getUniverseById(activeDesignTheme).asset}`;

  const navItems = [
    { id: 'forge', label: 'Forge' },
    { id: 'universes', label: 'Universes' },
    { id: 'discover', label: 'Discover' },
    { id: 'collections', label: 'Collections', badge: collectionsCount },
  ];

  const handleNav = (id) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to workspace
      </a>
      <div className="ambient-backdrop" aria-hidden="true" />

      <header className="topbar">
        <div className="topbar-inner">
          <a
            href="#forge-workspace"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              handleNav('forge');
            }}
          >
            <span className="brand-mark-box">
              <ExactSourceSvg
                src={markSrc}
                uid={isDefaultN ? 'mark-nymora' : `mark-${activeDesignTheme}`}
                cropViewBox={isDefaultN ? null : '195 30 220 220'}
                keepGlow={false}
                lightMode={resolvedTheme === 'light'}
                className={`brand-mark-svg${!isDefaultN ? ' exact-svg-theme' : ''}`}
                label={`NYMORA ${activeDesignTheme} mark`}
              />
            </span>
            <span className="brand-text">
              <span className="brand-name">NYMORA</span>
              <span className="brand-sub">The Identity Studio</span>
            </span>
          </a>

          <nav
            className={`nav-links${mobileMenuOpen ? ' open' : ''}`}
            aria-label="Primary navigation"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn${activeView === item.id ? ' active' : ''}`}
                onClick={() => handleNav(item.id)}
                aria-current={activeView === item.id ? 'page' : undefined}
              >
                {item.id === 'collections' && <IconHeart filled={collectionsCount > 0} size={13} />}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="count-badge">{item.badge}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-pill-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Theme: ${resolvedTheme}`}
            >
              {resolvedTheme === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
            <button
              type="button"
              className="icon-pill-btn"
              onClick={onOpenSettings}
              aria-label="Open studio settings"
              title="Settings"
            >
              <IconSliders />
            </button>
            <button
              type="button"
              className="icon-pill-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <IconClose /> : <IconMenu />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main-content">
        {children}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <span className="footer-brand">NYMORA — The Identity Studio</span>
            <span style={{ marginLeft: 10 }}>Designed &amp; Developed by RHLIVERSE</span>
          </div>
          <div className="footer-links">
            <span>Every identity begins with a name.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
