import { useState, useMemo } from 'react';
import {
  exportAsCsv,
  exportAsJson,
  exportAsTxt,
  triggerTextDownload,
} from '../services/exportService.js';
import { MAX_IMPORT_BYTES, validateCollectionImport } from '../services/storage.js';
import { sanitizeUserText } from '../engine/normalize.js';
import { IconCheck, IconCopy, IconHeart } from './Icons.jsx';

export default function Collections({
  collectionsData,
  onRemoveItem,
  onMoveItem,
  onCreateCollection,
  onImportItems,
  onClearAll,
  onCopy,
  onSelectForStudio,
  copiedKey,
}) {
  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');

  const { collections, items } = collectionsData;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = items.filter((item) => {
      if (collectionFilter !== 'all' && item.collectionId !== collectionFilter) return false;
      if (q) {
        const hay = `${item.value} ${item.themeLabel || ''} ${(item.tags || []).join(
          ' ',
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'az') {
      list = [...list].sort((a, b) => a.value.localeCompare(b.value));
    } else if (sortBy === 'length') {
      list = [...list].sort((a, b) => a.value.length - b.value.length);
    } else {
      list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    return list;
  }, [items, search, collectionFilter, sortBy]);

  const handleCreateCol = (e) => {
    e.preventDefault();
    const clean = sanitizeUserText(newCollectionName, 24);
    if (!clean) return;
    onCreateCollection(clean);
    setNewCollectionName('');
  };

  const handleFileUpload = async (e) => {
    setImportError('');
    setImportPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Choose a JSON file under 512 KB.');
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const res = validateCollectionImport(text);
      if (!res.valid) {
        setImportError(res.error);
      } else {
        setImportPreview(res);
      }
    } catch {
      setImportError('Failed to read selected file.');
    }
    e.target.value = '';
  };

  return (
    <section aria-labelledby="collections-heading" style={{ display: 'grid', gap: 20 }}>
      <div className="section-header">
        <div>
          <h2 id="collections-heading" className="section-title">
            Collections &amp; Saved Identities
          </h2>
          <p className="section-sub">
            {items.length} saved locally · Filter, organize, and export as TXT, CSV, or JSON.
          </p>
        </div>

        <div className="name-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={filteredItems.length === 0}
            onClick={() => onCopy('bulk-copy', filteredItems.map((i) => i.value).join('\n'))}
          >
            {copiedKey === 'bulk-copy' ? <IconCheck /> : <IconCopy />}
            <span>{copiedKey === 'bulk-copy' ? 'Copied All' : `Copy ${filteredItems.length}`}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={filteredItems.length === 0}
            onClick={() => triggerTextDownload('nymora-names.txt', exportAsTxt(filteredItems))}
          >
            TXT
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={filteredItems.length === 0}
            onClick={() =>
              triggerTextDownload(
                'nymora-names.csv',
                exportAsCsv(filteredItems),
                'text/csv;charset=utf-8',
              )
            }
          >
            CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={filteredItems.length === 0}
            onClick={() =>
              triggerTextDownload(
                'nymora-collections.json',
                exportAsJson(filteredItems, collections),
                'application/json',
              )
            }
          >
            JSON
          </button>
        </div>
      </div>

      {/* Filters & Collection Creation */}
      <div className="studio-panel" style={{ display: 'grid', gap: 14 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 10,
          }}
        >
          <input
            type="search"
            className="input-field"
            placeholder="Search saved names or universes..."
            aria-label="Search saved names"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select-field"
            aria-label="Filter by collection"
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
          >
            <option value="all">All Collections ({items.length})</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="select-field"
            aria-label="Sort saved names"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="az">Alphabetical (A–Z)</option>
            <option value="length">Shortest First</option>
          </select>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <form onSubmit={handleCreateCol} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input-field"
              style={{ width: 200 }}
              placeholder="New collection name"
              aria-label="New collection name"
              maxLength={24}
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              Add Collection
            </button>
          </form>

          <div className="name-actions">
            <label className="btn-secondary" style={{ cursor: 'pointer' }}>
              Import JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            {items.length > 0 && !confirmClear && (
              <button
                type="button"
                className="btn-secondary"
                style={{ color: 'var(--danger)' }}
                onClick={() => setConfirmClear(true)}
              >
                Clear All
              </button>
            )}
            {confirmClear && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--danger)' }}>Confirm clear?</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                >
                  Yes, Clear
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {importError && <div className="alert-box error">{importError}</div>}
        {importPreview && (
          <div className="alert-box" style={{ flexDirection: 'column', gap: 10 }}>
            <div>
              <strong>Import Preview:</strong> Ready to import {importPreview.items.length} valid
              entries
              {importPreview.truncated ? ' (capped at 500 items)' : ''}.
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {importPreview.items.slice(0, 8).map((it) => (
                <code key={it.id} className="mini-tag">
                  {it.value}
                </code>
              ))}
              {importPreview.items.length > 8 && (
                <span className="mini-tag">+{importPreview.items.length - 8} more</span>
              )}
            </div>
            <div className="name-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onImportItems(importPreview.items, importPreview.collections);
                  setImportPreview(null);
                }}
              >
                Confirm Import
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setImportPreview(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="studio-panel" style={{ textAlign: 'center', padding: 36 }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {items.length === 0
              ? 'No saved names yet. Tap Save on any generated name to build your collection.'
              : 'No saved names match your current search or collection filter.'}
          </p>
        </div>
      ) : (
        <div className="results-grid">
          {filteredItems.map((item) => {
            const copyId = `col-${item.id}`;
            return (
              <article key={item.id} className="name-card">
                <div className="name-card-top">
                  <div>
                    <div className="name-value">{item.value}</div>
                    <div className="name-meta-row" style={{ marginTop: 6 }}>
                      <span className="mini-tag">{item.themeLabel || 'Saved'}</span>
                      <select
                        className="mini-tag"
                        aria-label={`Collection for ${item.value}`}
                        value={item.collectionId || 'favorites'}
                        onChange={(e) => onMoveItem(item.id, e.target.value)}
                      >
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="name-actions">
                  <button
                    type="button"
                    className={`action-btn${copiedKey === copyId ? ' copied' : ''}`}
                    onClick={() => onCopy(copyId, item.value)}
                  >
                    {copiedKey === copyId ? <IconCheck /> : <IconCopy />}
                    <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => onSelectForStudio(item)}
                  >
                    <span>Open in Studio</span>
                  </button>
                  <button
                    type="button"
                    className="action-btn active"
                    onClick={() => onRemoveItem(item.value)}
                    aria-label={`Remove ${item.value}`}
                  >
                    <IconHeart filled />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
