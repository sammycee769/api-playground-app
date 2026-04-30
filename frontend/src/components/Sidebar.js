import React, { useEffect, useState } from 'react';
import { getCollections, getHistory, clearHistory, deleteHistoryItem, deleteCollection, deleteCollectionRequest, createCollection, addToCollection } from '../utils/api';
import { getMethodColor, getMethodBg, timeAgo, getStatusColor } from '../utils/helpers';

const PRESET_REQUESTS = [
  { name: 'Get Users', method: 'GET', url: 'https://jsonplaceholder.typicode.com/users', body: '', headers: {} },
  { name: 'Get Single User', method: 'GET', url: 'https://jsonplaceholder.typicode.com/users/1', body: '', headers: {} },
  { name: 'Create Post', method: 'POST', url: 'https://jsonplaceholder.typicode.com/posts', body: '{\n  "title": "Hello World",\n  "body": "My first post",\n  "userId": 1\n}', headers: { 'Content-Type': 'application/json' } },
  { name: 'Update Post', method: 'PUT', url: 'https://jsonplaceholder.typicode.com/posts/1', body: '{\n  "title": "Updated Title",\n  "body": "Updated content",\n  "userId": 1\n}', headers: { 'Content-Type': 'application/json' } },
  { name: 'Patch Post', method: 'PATCH', url: 'https://jsonplaceholder.typicode.com/posts/1', body: '{\n  "title": "Patched Title"\n}', headers: { 'Content-Type': 'application/json' } },
  { name: 'Delete Post', method: 'DELETE', url: 'https://jsonplaceholder.typicode.com/posts/1', body: '', headers: {} },
  { name: 'Get Comments', method: 'GET', url: 'https://jsonplaceholder.typicode.com/comments?postId=1', body: '', headers: {} },
  { name: 'GitHub User', method: 'GET', url: 'https://api.github.com/users/torvalds', body: '', headers: {} },
  { name: 'Dog API', method: 'GET', url: 'https://dog.ceo/api/breeds/image/random', body: '', headers: {} },
  { name: 'IP Info', method: 'GET', url: 'https://httpbin.org/ip', body: '', headers: {} },
];

export default function Sidebar({ store }) {
  const { sidebarTab, setSidebarTab, collections, setCollections, history, setHistory, loadRequest, url, method, headers, body, getEffectiveHeaders } = store;
  const [newColName, setNewColName] = useState('');
  const [expandedCols, setExpandedCols] = useState({});
  const [saveToCol, setSaveToCol] = useState(null);
  const [showSaveMenu, setShowSaveMenu] = useState(false);

  useEffect(() => {
    fetchCollections();
    fetchHistory();
  }, []);

  async function fetchCollections() {
    try { const data = await getCollections(); setCollections(data); } catch {}
  }

  async function fetchHistory() {
    try { const data = await getHistory(); setHistory(data.history || []); } catch {}
  }

  async function handleCreateCollection(e) {
    e.preventDefault();
    if (!newColName.trim()) return;
    try {
      const col = await createCollection(newColName.trim());
      setCollections(c => [...c, { ...col, requests: [] }]);
      setNewColName('');
    } catch {}
  }

  async function handleDeleteCollection(id) {
    await deleteCollection(id);
    setCollections(c => c.filter(x => x.id !== id));
  }

  async function handleDeleteColRequest(colId, reqId) {
    await deleteCollectionRequest(colId, reqId);
    setCollections(c => c.map(col => col.id === colId ? { ...col, requests: col.requests.filter(r => r.id !== reqId) } : col));
  }

  async function handleClearHistory() {
    await clearHistory();
    setHistory([]);
  }

  async function handleDeleteHistory(id) {
    await deleteHistoryItem(id);
    setHistory(h => h.filter(x => x.id !== id));
  }

  async function handleSaveToCollection(colId) {
    const req = { name: url, method, url, body, headers: getEffectiveHeaders() };
    const saved = await addToCollection(colId, req);
    setCollections(c => c.map(col => col.id === colId ? { ...col, requests: [...(col.requests || []), saved] } : col));
    setShowSaveMenu(false);
  }

  const toggleExpand = id => setExpandedCols(e => ({ ...e, [id]: !e[id] }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg2)', borderRight: '1px solid var(--border)' }}>
      {/* Header */}
      <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="8" stroke="var(--accent)" strokeWidth="1.5" />
            <path d="M6 10h8M10 6v8" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)', letterSpacing: '-0.02em' }}>API Playground</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {['collections', 'history'].map(tab => (
            <button key={tab} onClick={() => setSidebarTab(tab)} style={{ flex: 1, padding: '5px 0', background: sidebarTab === tab ? 'var(--accent-glow)' : 'transparent', border: `1px solid ${sidebarTab === tab ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 6, color: sidebarTab === tab ? 'var(--accent2)' : 'var(--text2)', fontSize: 12, fontWeight: 500, cursor: 'pointer', transition: 'all .15s', textTransform: 'capitalize' }}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
        {sidebarTab === 'collections' && (
          <>
            {/* Presets */}
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', padding: '4px 6px 6px' }}>Presets</div>
              {PRESET_REQUESTS.map((req, i) => (
                <SidebarItem key={i} method={req.method} name={req.name} onClick={() => loadRequest(req)} />
              ))}
            </div>

            {/* Save current */}
            <div style={{ margin: '8px 0', position: 'relative' }}>
              <button onClick={() => setShowSaveMenu(s => !s)} style={{ width: '100%', padding: '6px 10px', background: 'var(--accent-glow)', border: '1px dashed var(--accent)', borderRadius: 6, color: 'var(--accent2)', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
                + Save current request
              </button>
              {showSaveMenu && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 8, zIndex: 100, padding: 8, marginTop: 4 }}>
                  {collections.length === 0 && <div style={{ fontSize: 12, color: 'var(--text3)', padding: 8 }}>No collections yet. Create one below.</div>}
                  {collections.map(col => (
                    <button key={col.id} onClick={() => handleSaveToCollection(col.id)} style={{ display: 'block', width: '100%', padding: '6px 8px', background: 'transparent', border: 'none', color: 'var(--text)', fontSize: 12, cursor: 'pointer', textAlign: 'left', borderRadius: 4 }}
                      onMouseEnter={e => e.target.style.background = 'var(--bg4)'}
                      onMouseLeave={e => e.target.style.background = 'transparent'}>
                      {col.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* My Collections */}
            {collections.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', padding: '4px 6px 6px' }}>My Collections</div>
                {collections.map(col => (
                  <div key={col.id} style={{ marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 6px', borderRadius: 6, cursor: 'pointer', background: expandedCols[col.id] ? 'var(--bg3)' : 'transparent' }}
                      onClick={() => toggleExpand(col.id)}>
                      <span style={{ fontSize: 10, color: 'var(--text3)' }}>{expandedCols[col.id] ? '▾' : '▸'}</span>
                      <span style={{ flex: 1, fontSize: 12, color: 'var(--text)', fontWeight: 500 }}>{col.name}</span>
                      <span style={{ fontSize: 11, color: 'var(--text3)' }}>{(col.requests || []).length}</span>
                      <button onClick={e => { e.stopPropagation(); handleDeleteCollection(col.id); }} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 13, lineHeight: 1 }}>×</button>
                    </div>
                    {expandedCols[col.id] && (col.requests || []).map(req => (
                      <div key={req.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px 4px 18px', cursor: 'pointer', borderRadius: 5 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <span onClick={() => loadRequest(req)} style={{ flex: 1, display: 'flex', gap: 6, alignItems: 'center' }}>
                          <MethodBadge method={req.method} small />
                          <span style={{ fontSize: 11, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 100 }}>{req.name || req.url}</span>
                        </span>
                        <button onClick={() => handleDeleteColRequest(col.id, req.id)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 12 }}>×</button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* New collection form */}
            <form onSubmit={handleCreateCollection} style={{ padding: '4px 0' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <input value={newColName} onChange={e => setNewColName(e.target.value)} placeholder="New collection..." style={{ flex: 1, padding: '5px 8px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', fontSize: 12 }} />
                <button type="submit" style={{ padding: '5px 10px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>+</button>
              </div>
            </form>
          </>
        )}

        {sidebarTab === 'history' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px 8px' }}>
              <span style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase' }}>History ({history.length})</span>
              {history.length > 0 && <button onClick={handleClearHistory} style={{ fontSize: 11, color: 'var(--text3)', background: 'none', border: 'none', cursor: 'pointer' }}>Clear all</button>}
            </div>
            {history.length === 0 && <div style={{ padding: 16, fontSize: 12, color: 'var(--text3)', textAlign: 'center' }}>No requests yet</div>}
            {history.map(item => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 6px', borderRadius: 6, cursor: 'pointer', marginBottom: 2 }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div style={{ flex: 1 }} onClick={() => loadRequest(item.request)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <MethodBadge method={item.request?.method} small />
                    <span style={{ fontSize: 11, color: item.response?.status ? getStatusColor(item.response.status) : 'var(--text3)', fontWeight: 600 }}>{item.response?.status || '?'}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{item.request?.url?.replace('https://', '').replace('http://', '')}</div>
                  <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 1 }}>{timeAgo(item.timestamp)}</div>
                </div>
                <button onClick={() => handleDeleteHistory(item.id)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 13 }}>×</button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function SidebarItem({ method, name, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px', borderRadius: 6, cursor: 'pointer', marginBottom: 1, background: hovered ? 'var(--bg3)' : 'transparent', transition: 'background .1s' }}>
      <MethodBadge method={method} small />
      <span style={{ fontSize: 12, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{name}</span>
    </div>
  );
}

export function MethodBadge({ method, small }) {
  return (
    <span style={{ padding: small ? '1px 5px' : '2px 7px', borderRadius: 4, background: getMethodBg(method), color: getMethodColor(method), fontSize: small ? 9 : 11, fontWeight: 700, fontFamily: 'var(--mono)', letterSpacing: '.02em', flexShrink: 0 }}>
      {method}
    </span>
  );
}
