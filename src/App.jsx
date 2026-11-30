import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import './styles.css';

import { getUniverseById, UNIVERSES } from './engine/wordPools.js';
import { getUniverseThemeTokens } from './engine/universeThemes.js';
import { DEFAULT_DNA } from './engine/dna.js';
import { generateBatch, remixName } from './engine/generate.js';
import { generateRandomSeed } from './engine/rng.js';
import { normalizeForDedupe } from './engine/normalize.js';

import {
  loadAndMigrateFavorites,
  saveCollectionsData,
  loadPrefs,
  savePrefs,
  loadHistory,
  saveHistory,
  MAX_HISTORY,
} from './services/storage.js';
import { copyTextSafe } from './services/exportService.js';

import AppShell from './components/AppShell.jsx';
import Hero from './components/Hero.jsx';
import ForgeControls from './components/ForgeControls.jsx';
import ResultsGrid from './components/ResultsGrid.jsx';
import NameIntelligence from './components/NameIntelligence.jsx';
import RemixPanel from './components/RemixPanel.jsx';
import UsernameStudio from './components/UsernameStudio.jsx';
import TypographyLab from './components/TypographyLab.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import SettingsModal from './components/SettingsModal.jsx';

const UniversePicker = lazy(() => import('./components/UniversePicker.jsx'));
const Collections = lazy(() => import('./components/Collections.jsx'));
const DiscoveryView = lazy(() => import('./components/DiscoveryView.jsx'));
const IdentityCardEditor = lazy(() => import('./components/IdentityCardEditor.jsx'));

function createDefaultConfig(studioMode = 'basic') {
  return {
    primaryThemeId: 'cyberpunk',
    secondaryThemeId: '',
    fusionRatio: 65,
    batchSize: 8,
    lengthPreset: 'medium',
    caseMode: 'capitalize',
    numbersMode: 'auto',
    customNumber: '',
    minLength: 3,
    maxLength: 24,
    charset: 'allowSeparators',
    isAdvanced: studioMode === 'advanced',
    seed: '',
    dna: { ...DEFAULT_DNA },
    alchemy: {
      customWordsText: '',
      initials: '',
      prefix: '',
      suffix: '',
      includeTerm: '',
      avoidText: '',
      strategy: 'concat',
      exactMatch: false,
    },
  };
}

const STUDIO_TABS = [
  { id: 'intelligence', label: 'Name Intelligence' },
  { id: 'remix', label: 'Name Remix' },
  { id: 'username', label: 'Username Studio' },
  { id: 'typography', label: 'Typography Lab' },
  { id: 'card', label: 'Identity Card' },
  { id: 'history', label: 'History' },
];

export default function App() {
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [collectionsData, setCollectionsData] = useState(() => loadAndMigrateFavorites());
  const [history, setHistory] = useState(() => loadHistory());

  const [config, setConfig] = useState(() => createDefaultConfig(prefs.studioMode));
  const [activeDesignTheme, setActiveDesignTheme] = useState('nymora'); // 'nymora' (N logo) or universe id
  const [activeView, setActiveView] = useState('forge'); // 'forge' | 'universes' | 'discover' | 'collections'
  const [studioTab, setStudioTab] = useState('intelligence');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [result, setResult] = useState(() => generateBatch(createDefaultConfig(prefs.studioMode)));
  const [remixMessage, setRemixMessage] = useState('');
  const [savedCard, setSavedCard] = useState(null);
  const [prevResult, setPrevResult] = useState(null);
  const [isStale, setIsStale] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);

  const [copiedKey, setCopiedKey] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [clipboardError, setClipboardError] = useState('');
  const [storageWarning, setStorageWarning] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );
  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Listen to OS color scheme and reduced motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onDark = (e) => setSystemPrefersDark(e.matches);
    const onMotion = (e) => setOsReducedMotion(e.matches);
    darkMq.addEventListener('change', onDark);
    motionMq.addEventListener('change', onMotion);
    return () => {
      darkMq.removeEventListener('change', onDark);
      motionMq.removeEventListener('change', onMotion);
    };
  }, []);

  const resolvedTheme =
    prefs.themeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : prefs.themeMode;

  const activeUniverse = useMemo(
    () => getUniverseById(config.primaryThemeId),
    [config.primaryThemeId],
  );

  // Sync theme, motion, and per-universe theme tokens
  useEffect(() => {
    const root = document.documentElement;
    const tokens = getUniverseThemeTokens(activeDesignTheme, resolvedTheme);
    const themeUniverse =
      activeDesignTheme === 'nymora' ? activeUniverse : getUniverseById(activeDesignTheme);
    root.setAttribute('data-theme', resolvedTheme);
    root.setAttribute('data-universe', activeDesignTheme);
    root.setAttribute('data-shape', tokens.shape);
    root.setAttribute('data-motion', prefs.motionEnabled && !osReducedMotion ? 'on' : 'off');

    root.style.setProperty('--bg', tokens.bg);
    root.style.setProperty('--surface-raised', tokens.raised);
    root.style.setProperty('--surface-panel', tokens.panel);
    root.style.setProperty('--surface-hover', tokens.hover);
    root.style.setProperty('--border', tokens.border);
    root.style.setProperty('--border-strong', tokens.borderStrong);
    root.style.setProperty('--accent', tokens.accent);
    root.style.setProperty('--accent-strong', tokens.accentStrong);
    root.style.setProperty('--accent-contrast', tokens.accentContrast);
    root.style.setProperty('--mint', tokens.mint);
    root.style.setProperty('--universe-accent', themeUniverse.accent);
    root.style.setProperty('--universe-secondary', themeUniverse.secondary);
  }, [resolvedTheme, prefs.motionEnabled, osReducedMotion, activeDesignTheme, activeUniverse]);

  // Persist prefs, collections, history
  useEffect(() => {
    if (!savePrefs(prefs)) setStorageWarning(true);
  }, [prefs]);

  useEffect(() => {
    if (!saveCollectionsData(collectionsData)) setStorageWarning(true);
  }, [collectionsData]);

  useEffect(() => {
    if (!saveHistory(history)) setStorageWarning(true);
  }, [history]);

  const savedSet = useMemo(
    () => new Set(collectionsData.items.map((i) => i.value)),
    [collectionsData.items],
  );

  const selectedItem = useMemo(
    () => result.items.find((i) => i.id === selectedItemId) || result.items[0] || null,
    [result.items, selectedItemId],
  );

  const handleUpdateConfig = useCallback(
    (nextConfig) => {
      setConfig(nextConfig);
      if (nextConfig.primaryThemeId !== config.primaryThemeId) {
        setActiveDesignTheme(nextConfig.primaryThemeId);
      }
      setIsStale(true);
      if (nextConfig.isAdvanced !== (prefs.studioMode === 'advanced')) {
        setPrefs((p) => ({ ...p, studioMode: nextConfig.isAdvanced ? 'advanced' : 'basic' }));
      }
    },
    [config.primaryThemeId, prefs.studioMode],
  );

  const runGeneration = useCallback(
    (preserveLocks = true, overrideConfig = null) => {
      const targetConfig = overrideConfig || config;
      const lockedItems = preserveLocks
        ? result.items.map((item, index) => (item.locked ? { index, item } : null)).filter(Boolean)
        : [];

      const recentNorms = targetConfig.seed
        ? []
        : result.items.map((i) => normalizeForDedupe(i.value));
      const genSeed = targetConfig.seed || generateRandomSeed();

      const nextResult = generateBatch(
        { ...targetConfig, seed: genSeed },
        { lockedItems, excludeNormalized: recentNorms },
      );

      setSavedCard(null);
      setPrevResult(result);
      setResult(nextResult);
      setIsStale(false);
      setSelectedItemId(nextResult.items[0]?.id || null);

      if (nextResult.items.length > 0) {
        setLiveMessage(`Generated ${nextResult.items.length} names in ${activeUniverse.label}.`);
        if (prefs.historyEnabled) {
          const entry = {
            id: `hist-${Date.now()}`,
            timestamp: Date.now(),
            seedUsed: nextResult.seedUsed,
            summary: targetConfig.secondaryThemeId
              ? `${getUniverseById(targetConfig.primaryThemeId).label} × ${
                  getUniverseById(targetConfig.secondaryThemeId).label
                }`
              : getUniverseById(targetConfig.primaryThemeId).label,
            sample: nextResult.items.slice(0, 3).map((i) => i.value),
            config: targetConfig,
            batch: nextResult,
          };
          setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
        }
      }
    },
    [config, result, activeUniverse.label, prefs.historyEnabled],
  );

  const handleUndoBatch = useCallback(() => {
    if (!prevResult) return;
    setResult(prevResult);
    setPrevResult(null);
    setLiveMessage('Restored previous batch.');
  }, [prevResult]);

  const handleCopy = useCallback(async (key, value) => {
    setClipboardError('');
    const res = await copyTextSafe(value);
    if (res.ok) {
      setCopiedKey(key);
      setLiveMessage(`Copied ${value} to clipboard.`);
      setTimeout(() => setCopiedKey(null), 1500);
    } else {
      setClipboardError(`${res.error} Value: ${value}`);
      setLiveMessage('Clipboard copy failed.');
    }
  }, []);

  const handleToggleSave = useCallback((item) => {
    setCollectionsData((prev) => {
      const exists = prev.items.some((i) => i.value === item.value);
      if (exists) {
        setLiveMessage(`Removed ${item.value} from collections.`);
        return { ...prev, items: prev.items.filter((i) => i.value !== item.value) };
      }
      setLiveMessage(`Saved ${item.value} to Favorites.`);
      const newEntry = {
        id: `sav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        value: item.value,
        themeId: item.themeId || 'custom',
        themeLabel: item.themeLabel || 'Custom',
        collectionId: 'favorites',
        tags: item.vibeTags || [],
        createdAt: Date.now(),
      };
      return { ...prev, items: [newEntry, ...prev.items] };
    });
  }, []);

  const handleToggleLock = useCallback((itemId) => {
    setResult((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? { ...it, locked: !it.locked } : it)),
    }));
  }, []);

  const handleRemix = useCallback(
    (targetItem, action = 'root') => {
      const taken = new Set(
        result.items.filter((i) => i.id !== targetItem.id).map((i) => normalizeForDedupe(i.value)),
      );
      let remixed;
      for (let attempt = 0; attempt < 24; attempt++) {
        const candidate = remixName(targetItem, action, config, generateRandomSeed());
        if (
          candidate.value !== targetItem.value &&
          !taken.has(normalizeForDedupe(candidate.value))
        ) {
          remixed = candidate;
          break;
        }
      }
      if (!remixed) {
        setRemixMessage(
          'No distinct remix fits the current settings. Try another strategy or adjust the limits.',
        );
        return;
      }
      setRemixMessage('');
      setResult((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === targetItem.id ? remixed : it)),
      }));
      setSelectedItemId(remixed.id);
      setLiveMessage(`Remixed ${targetItem.value} to ${remixed.value}.`);
    },
    [config, result.items],
  );

  const handleSelectForStudio = useCallback((item) => {
    setSelectedItemId(item.id);
    setActiveView('forge');
    requestAnimationFrame(() =>
      document.getElementById('studio-workbench')?.scrollIntoView({ block: 'start' }),
    );
  }, []);

  const handleApplyPreset = useCallback(
    (presetPatch) => {
      const merged = {
        ...config,
        ...presetPatch,
        dna: { ...config.dna, ...(presetPatch.dna || {}) },
        alchemy: { ...config.alchemy, ...(presetPatch.alchemy || {}) },
        seed: '',
      };
      setActiveDesignTheme(merged.primaryThemeId);
      setConfig(merged);
      setActiveView('forge');
      runGeneration(false, merged);
    },
    [config, runGeneration],
  );

  return (
    <AppShell
      activeView={activeView}
      activeDesignTheme={activeDesignTheme}
      onNavigate={setActiveView}
      collectionsCount={collectionsData.items.length}
      resolvedTheme={resolvedTheme}
      onToggleTheme={() =>
        setPrefs((p) => ({ ...p, themeMode: resolvedTheme === 'dark' ? 'light' : 'dark' }))
      }
      onOpenSettings={() => setSettingsOpen(true)}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      {storageWarning && (
        <div className="alert-box warning" role="status">
          Browser storage is unavailable or full. Export your collections before closing this page.
        </div>
      )}
      {clipboardError && (
        <div className="alert-box warning" style={{ marginBottom: 16 }} role="alert">
          <span>{clipboardError}</span>
          <button type="button" className="action-btn" onClick={() => setClipboardError('')}>
            Dismiss
          </button>
        </div>
      )}

      {activeView === 'forge' && (
        <>
          <Hero
            activeUniverse={activeUniverse}
            featuredName={result.items[0]?.value}
            useDefaultNLogo={activeDesignTheme === 'nymora'}
            resolvedTheme={resolvedTheme}
            onScrollToForge={() =>
              document.getElementById('forge-workspace')?.scrollIntoView({ behavior: 'auto' })
            }
            onOpenDiscover={() => setActiveView('discover')}
          />

          {/* Quick Universe Theme Strip */}
          <section className="universe-strip" aria-label="Quick Universe Theme Switcher">
            <button
              type="button"
              className={`universe-pill${activeDesignTheme === 'nymora' ? ' active' : ''}`}
              style={{ '--pill-dot': '#A78BFA' }}
              onClick={() => setActiveDesignTheme('nymora')}
              aria-pressed={activeDesignTheme === 'nymora'}
            >
              <span className="universe-pill-dot" aria-hidden="true" />
              <span>NYMORA (N)</span>
            </button>
            {UNIVERSES.map((u) => {
              const isActive = activeDesignTheme === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  className={`universe-pill${isActive ? ' active' : ''}`}
                  style={{ '--pill-dot': u.accent }}
                  onClick={() => {
                    const next = {
                      ...config,
                      primaryThemeId: u.id,
                      secondaryThemeId:
                        config.secondaryThemeId === u.id ? '' : config.secondaryThemeId,
                      seed: '',
                    };
                    setConfig(next);
                    setActiveDesignTheme(u.id);
                    runGeneration(false, next);
                  }}
                  aria-pressed={isActive}
                >
                  <span className="universe-pill-dot" aria-hidden="true" />
                  <span>{u.label}</span>
                </button>
              );
            })}
          </section>

          <div id="forge-workspace" className="workspace-grid">
            <ForgeControls
              config={config}
              onChangeConfig={handleUpdateConfig}
              onGenerate={runGeneration}
              isSticky
            />

            <div style={{ display: 'grid', gap: 20 }}>
              {remixMessage && (
                <div className="alert-box" role="status">
                  {remixMessage}
                </div>
              )}
              <ResultsGrid
                result={result}
                config={config}
                isStale={isStale}
                savedSet={savedSet}
                copiedKey={copiedKey}
                selectedId={selectedItem?.id}
                canUndo={Boolean(prevResult)}
                onCopy={handleCopy}
                onToggleSave={handleToggleSave}
                onToggleLock={handleToggleLock}
                onSelect={(it) => {
                  setSavedCard(null);
                  setSelectedItemId(it.id);
                  document
                    .getElementById('studio-workbench')
                    ?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                }}
                onQuickRemix={(it) => handleRemix(it, 'root')}
                onRegenerateUnlocked={() => runGeneration(true)}
                onUndo={handleUndoBatch}
              />

              {/* Connected Studio Workbench */}
              <section
                id="studio-workbench"
                className="studio-panel"
                aria-label="Identity Workbench"
              >
                <div className="studio-tabs" role="group" aria-label="Studio modules">
                  {STUDIO_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={studioTab === tab.id}
                      className={`studio-tab${studioTab === tab.id ? ' active' : ''}`}
                      onClick={() => setStudioTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {studioTab === 'intelligence' && (
                  <NameIntelligence item={selectedItem} config={config} />
                )}
                {studioTab === 'remix' && <RemixPanel item={selectedItem} onRemix={handleRemix} />}
                {studioTab === 'username' && (
                  <UsernameStudio
                    selectedName={selectedItem?.value}
                    onCopy={handleCopy}
                    copiedKey={copiedKey}
                  />
                )}
                {studioTab === 'typography' && (
                  <TypographyLab
                    selectedName={selectedItem?.value}
                    onCopy={handleCopy}
                    copiedKey={copiedKey}
                  />
                )}
                {studioTab === 'card' && (
                  <Suspense fallback={<p>Loading Identity Card Studio...</p>}>
                    <IdentityCardEditor
                      selectedName={savedCard?.value ?? selectedItem?.value}
                      themeId={savedCard?.themeId || selectedItem?.themeId || config.primaryThemeId}
                    />
                  </Suspense>
                )}
                {studioTab === 'history' && (
                  <HistoryPanel
                    history={history}
                    historyEnabled={prefs.historyEnabled}
                    onToggleHistory={(enabled) =>
                      setPrefs((p) => ({ ...p, historyEnabled: enabled }))
                    }
                    onRestore={(entry) => {
                      const restored = {
                        ...createDefaultConfig(),
                        ...entry.config,
                        seed: entry.seedUsed,
                      };
                      setConfig(restored);
                      setActiveDesignTheme(restored.primaryThemeId);
                      setPrevResult(result);
                      setResult(entry.batch ?? generateBatch(restored));
                      setSavedCard(null);
                      setSelectedItemId(null);
                      setIsStale(false);
                      setLiveMessage('Restored saved generation.');
                    }}
                    onClearHistory={() => setHistory([])}
                  />
                )}
              </section>
            </div>
          </div>
        </>
      )}

      {activeView === 'universes' && (
        <Suspense fallback={<p>Loading Universes...</p>}>
          <UniversePicker
            primaryThemeId={config.primaryThemeId}
            secondaryThemeId={config.secondaryThemeId}
            resolvedTheme={resolvedTheme}
            onSelectPrimary={(id) => {
              const next = {
                ...config,
                primaryThemeId: id,
                secondaryThemeId: config.secondaryThemeId === id ? '' : config.secondaryThemeId,
                seed: '',
              };
              setConfig(next);
              setActiveDesignTheme(id);
              setActiveView('forge');
              runGeneration(false, next);
            }}
            onSelectSecondary={(id) => {
              const next = { ...config, secondaryThemeId: id, seed: '' };
              setConfig(next);
              setActiveView('forge');
              runGeneration(false, next);
            }}
          />
        </Suspense>
      )}

      {activeView === 'discover' && (
        <Suspense fallback={<p>Loading Discovery Mode...</p>}>
          <DiscoveryView onApplyPreset={handleApplyPreset} />
        </Suspense>
      )}

      {activeView === 'collections' && (
        <Suspense fallback={<p>Loading Collections...</p>}>
          <Collections
            collectionsData={collectionsData}
            onRemoveItem={(val) =>
              setCollectionsData((prev) => ({
                ...prev,
                items: prev.items.filter((i) => i.value !== val),
              }))
            }
            onMoveItem={(id, collectionId) =>
              setCollectionsData((prev) => ({
                ...prev,
                items: prev.items.map((i) => (i.id === id ? { ...i, collectionId } : i)),
              }))
            }
            onCreateCollection={(name) =>
              setCollectionsData((prev) => ({
                ...prev,
                collections: [
                  ...prev.collections,
                  { id: `col-${Date.now()}`, name, builtIn: false },
                ],
              }))
            }
            onImportItems={(newItems, groups) =>
              setCollectionsData((prev) => {
                const existing = new Set(prev.items.map((i) => i.value));
                const filtered = newItems.filter((i) => !existing.has(i.value));
                const collections = [...prev.collections];
                for (const group of groups)
                  if (!collections.some((c) => c.id === group.id)) collections.push(group);
                const imported = filtered.map((i) =>
                  collections.some((c) => c.id === i.collectionId)
                    ? i
                    : { ...i, collectionId: 'favorites' },
                );
                return { ...prev, collections, items: [...imported, ...prev.items] };
              })
            }
            onClearAll={() => setCollectionsData((prev) => ({ ...prev, items: [] }))}
            onCopy={handleCopy}
            onSelectForStudio={(saved) => {
              setSavedCard(saved);
              setStudioTab('card');
              handleSelectForStudio({
                id: saved.id,
                value: saved.value,
                themeId: saved.themeId,
                themeLabel: saved.themeLabel,
              });
            }}
            copiedKey={copiedKey}
          />
        </Suspense>
      )}

      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        onUpdatePrefs={(patch) => setPrefs((p) => ({ ...p, ...patch }))}
        onClose={() => setSettingsOpen(false)}
      />
    </AppShell>
  );
}
