import React, { useState } from 'react';
import { getMethodColor, formatJson, isValidJson } from '../utils/helpers';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export default function RequestBuilder({ store, onSend }) {
  const {
    url, setUrl, method, setMethod, headers, params, body, setBody,
    activeReqTab, setActiveReqTab, loading,
    addHeader, updateHeader, removeHeader, toggleHeader,
    addParam, updateParam, removeParam, toggleParam
  } = store;

  const [jsonError, setJsonError] = useState('');
  const [copied, setCopied] = useState(false);

  function handleBodyChange(val) {
    setBody(val);
    if (val.trim() && !isValidJson(val.trim())) {
      setJsonError('Invalid JSON');
    } else {
      setJsonError('');
    }
  }

  function handleFormat() {
    const formatted = formatJson(body);
    setBody(formatted);
    setJsonError('');
  }

  async function handleCopyCurl() {
    const effectiveHeaders = {};
    headers.filter(h => h.enabled && h.key).forEach(h => { effectiveHeaders[h.key] = h.value; });
    let curl = `curl -X ${method} '${url}'`;
    Object.entries(effectiveHeaders).forEach(([k, v]) => { curl += `\\\n  -H '${k}: ${v}'`; });
    if (body && ['POST', 'PUT', 'PATCH'].includes(method)) { curl += `\\\n  -d '${body}'`; }
    try {
      await navigator.clipboard.writeText(curl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const tabStyle = (active) => ({
    padding: '8px 14px', fontSize: 12, fontWeight: 500, cursor: 'pointer',
    borderBottom: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
    color: active ? 'var(--accent2)' : 'var(--text2)', background: 'none', border: 'none',
    borderBottom: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
    transition: 'all .15s', fontFamily: 'var(--sans)'
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--border)' }}>
      {/* URL Bar */}
      <div style={{ display: 'flex', gap: 8, padding: '12px 14px', alignItems: 'center', background: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
        <select value={method} onChange={e => setMethod(e.target.value)}
          style={{ padding: '7px 10px', background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 7, color: getMethodColor(method), fontSize: 12, fontWeight: 700, fontFamily: 'var(--mono)', cursor: 'pointer', minWidth: 88 }}>
          {METHODS.map(m => <option key={m} value={m} style={{ color: getMethodColor(m) }}>{m}</option>)}
        </select>

        <input value={url} onChange={e => setUrl(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && onSend()}
          placeholder="https://api.example.com/endpoint"
          style={{ flex: 1, padding: '7px 12px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--text)', fontSize: 13, fontFamily: 'var(--mono)' }} />

        <button onClick={handleCopyCurl}
          style={{ padding: '7px 12px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 7, color: copied ? 'var(--green)' : 'var(--text2)', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {copied ? '✓ Copied' : 'cURL'}
        </button>

        <button onClick={onSend} disabled={loading}
          style={{ padding: '7px 20px', background: loading ? 'var(--bg4)' : 'var(--accent)', border: 'none', borderRadius: 7, color: loading ? 'var(--text3)' : '#fff', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', transition: 'all .15s', letterSpacing: '0.01em' }}>
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 14px', background: 'var(--bg2)' }}>
        {['body', 'headers', 'params', 'auth'].map(tab => (
          <button key={tab} onClick={() => setActiveReqTab(tab)} style={tabStyle(activeReqTab === tab)}>{tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'headers' && headers.filter(h => h.enabled && h.key).length > 0 && (
              <span style={{ marginLeft: 5, padding: '1px 5px', background: 'var(--accent-glow)', borderRadius: 10, fontSize: 10, color: 'var(--accent2)' }}>{headers.filter(h => h.enabled && h.key).length}</span>
            )}
            {tab === 'params' && params.filter(p => p.enabled && p.key).length > 0 && (
              <span style={{ marginLeft: 5, padding: '1px 5px', background: 'var(--accent-glow)', borderRadius: 10, fontSize: 10, color: 'var(--accent2)' }}>{params.filter(p => p.enabled && p.key).length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{ minHeight: 180, background: 'var(--bg)' }}>
        {activeReqTab === 'body' && (
          <div style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>application/json</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {jsonError && <span style={{ fontSize: 11, color: 'var(--red)' }}>{jsonError}</span>}
                <button onClick={handleFormat} style={{ fontSize: 11, color: 'var(--text2)', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 8px', cursor: 'pointer' }}>Format</button>
                <button onClick={() => setBody('')} style={{ fontSize: 11, color: 'var(--text2)', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 8px', cursor: 'pointer' }}>Clear</button>
              </div>
            </div>
            <textarea value={body} onChange={e => handleBodyChange(e.target.value)} placeholder={'{\n  "key": "value"\n}'}
              style={{ width: '100%', height: 150, padding: '10px 12px', background: 'var(--bg3)', border: `1px solid ${jsonError ? 'var(--red)' : 'var(--border)'}`, borderRadius: 7, color: 'var(--text)', fontSize: 12, fontFamily: 'var(--mono)', resize: 'vertical', lineHeight: 1.6 }} />
          </div>
        )}

        {activeReqTab === 'headers' && (
          <div style={{ padding: '12px 14px' }}>
            <KeyValueEditor rows={headers} onAdd={addHeader} onUpdate={updateHeader} onRemove={removeHeader} onToggle={toggleHeader} keyPlaceholder="Header name" valPlaceholder="Value" />
          </div>
        )}

        {activeReqTab === 'params' && (
          <div style={{ padding: '12px 14px' }}>
            <KeyValueEditor rows={params} onAdd={addParam} onUpdate={updateParam} onRemove={removeParam} onToggle={toggleParam} keyPlaceholder="Parameter" valPlaceholder="Value" />
          </div>
        )}

        {activeReqTab === 'auth' && (
          <AuthPanel store={store} />
        )}
      </div>
    </div>
  );
}

function KeyValueEditor({ rows, onAdd, onUpdate, onRemove, onToggle, keyPlaceholder, valPlaceholder }) {
  return (
    <div>
      {rows.map(row => (
        <div key={row.id} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr auto', gap: 6, alignItems: 'center', marginBottom: 6 }}>
          <input type="checkbox" checked={row.enabled} onChange={() => onToggle(row.id)} style={{ accentColor: 'var(--accent)' }} />
          <input value={row.key} onChange={e => onUpdate(row.id, 'key', e.target.value)} placeholder={keyPlaceholder}
            style={{ padding: '5px 8px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, color: row.enabled ? 'var(--text)' : 'var(--text3)', fontSize: 12, fontFamily: 'var(--mono)' }} />
          <input value={row.value} onChange={e => onUpdate(row.id, 'value', e.target.value)} placeholder={valPlaceholder}
            style={{ padding: '5px 8px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, color: row.enabled ? 'var(--text)' : 'var(--text3)', fontSize: 12, fontFamily: 'var(--mono)' }} />
          <button onClick={() => onRemove(row.id)} style={{ padding: '4px 8px', background: 'none', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text3)', cursor: 'pointer', fontSize: 14, lineHeight: 1 }}>×</button>
        </div>
      ))}
      <button onClick={onAdd} style={{ marginTop: 4, padding: '5px 12px', background: 'transparent', border: '1px dashed var(--border2)', borderRadius: 6, color: 'var(--text3)', fontSize: 12, cursor: 'pointer' }}>+ Add row</button>
    </div>
  );
}

function AuthPanel({ store }) {
  const [authType, setAuthType] = useState('bearer');
  const [token, setToken] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  function applyAuth() {
    if (authType === 'bearer' && token) {
      store.addHeader();
      // We inject it via a special approach
      const newId = Date.now();
      store.setHeaders && store.setHeaders(h => {
        const withoutAuth = h.filter(x => x.key !== 'Authorization');
        return [...withoutAuth, { id: newId, key: 'Authorization', value: `Bearer ${token}`, enabled: true }];
      });
    } else if (authType === 'basic' && user) {
      const encoded = btoa(`${user}:${pass}`);
      store.setHeaders && store.setHeaders(h => {
        const withoutAuth = h.filter(x => x.key !== 'Authorization');
        return [...withoutAuth, { id: Date.now(), key: 'Authorization', value: `Basic ${encoded}`, enabled: true }];
      });
    } else if (authType === 'apikey') {
      store.setHeaders && store.setHeaders(h => {
        const withoutKey = h.filter(x => x.key !== 'x-api-key');
        return [...withoutKey, { id: Date.now(), key: 'x-api-key', value: token, enabled: true }];
      });
    }
  }

  const inp = { padding: '7px 10px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--text)', fontSize: 12, fontFamily: 'var(--mono)', width: '100%' };

  return (
    <div style={{ padding: '12px 14px' }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {['bearer', 'basic', 'apikey', 'none'].map(t => (
          <button key={t} onClick={() => setAuthType(t)}
            style={{ padding: '4px 10px', background: authType === t ? 'var(--accent-glow)' : 'var(--bg3)', border: `1px solid ${authType === t ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 6, color: authType === t ? 'var(--accent2)' : 'var(--text2)', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--mono)' }}>
            {t === 'apikey' ? 'API Key' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {authType === 'bearer' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={token} onChange={e => setToken(e.target.value)} placeholder="Enter bearer token..." style={{ ...inp, flex: 1 }} />
          <button onClick={applyAuth} style={{ padding: '7px 14px', background: 'var(--accent)', border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Apply</button>
        </div>
      )}
      {authType === 'basic' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input value={user} onChange={e => setUser(e.target.value)} placeholder="Username" style={inp} />
          <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Password" style={inp} />
          <button onClick={applyAuth} style={{ padding: '7px 14px', background: 'var(--accent)', border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', alignSelf: 'flex-start' }}>Apply</button>
        </div>
      )}
      {authType === 'apikey' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={token} onChange={e => setToken(e.target.value)} placeholder="API key value..." style={{ ...inp, flex: 1 }} />
          <button onClick={applyAuth} style={{ padding: '7px 14px', background: 'var(--accent)', border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Apply</button>
        </div>
      )}
      {authType === 'none' && <p style={{ fontSize: 12, color: 'var(--text3)' }}>No authentication. Request will be sent without auth headers.</p>}
    </div>
  );
}
