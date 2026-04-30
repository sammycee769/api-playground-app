import React, { useState } from 'react';
import JsonTree from './JsonTree';
import { getStatusColor, getStatusBg, formatSize, formatTime } from '../utils/helpers';

export default function ResponsePanel({ response, loading, store }) {
  const { activeResponseTab, setActiveResponseTab } = store;
  const [rawCopied, setRawCopied] = useState(false);

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)' }}>
        <LoadingSpinner />
        <span style={{ marginLeft: 12, fontSize: 13 }}>Awaiting response...</span>
      </div>
    );
  }

  if (!response) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)', gap: 10 }}>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ opacity: .2 }}>
          <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.5" />
          <path d="M16 24h16M24 16v16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 13 }}>Send a request to see the response</span>
        <span style={{ fontSize: 11, color: 'var(--text3)', opacity: .6 }}>Try one of the preset requests from the sidebar</span>
      </div>
    );
  }

  const isError = response.error;
  const statusColor = isError ? 'var(--red)' : getStatusColor(response.status);
  const statusBg = isError ? 'var(--red-bg)' : getStatusBg(response.status);

  async function copyRaw() {
    try {
      const raw = typeof response.body === 'string' ? response.body : JSON.stringify(response.body, null, 2);
      await navigator.clipboard.writeText(raw);
      setRawCopied(true);
      setTimeout(() => setRawCopied(false), 2000);
    } catch {}
  }

  const tabs = ['body', 'headers', 'hints', 'raw'];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Status bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: 'var(--bg2)', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <span style={{ padding: '3px 10px', borderRadius: 20, background: statusBg, color: statusColor, fontSize: 12, fontWeight: 700, fontFamily: 'var(--mono)', border: `1px solid ${statusColor}33` }}>
          {isError ? response.errorType || 'ERROR' : `${response.status} ${response.statusText || ''}`}
        </span>
        {!isError && (
          <>
            <StatPill label="Time" value={formatTime(response.timings?.total || 0)} />
            <StatPill label="Size" value={formatSize(response.size || 0)} />
            {response.redirected && <span style={{ fontSize: 11, color: 'var(--blue)', padding: '2px 7px', background: 'var(--blue-bg)', borderRadius: 10 }}>Redirected</span>}
          </>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button onClick={copyRaw} style={{ padding: '3px 10px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5, color: rawCopied ? 'var(--green)' : 'var(--text2)', fontSize: 11, cursor: 'pointer' }}>
            {rawCopied ? '✓ Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Response tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 14px', background: 'var(--bg2)' }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveResponseTab(tab)}
            style={{ padding: '7px 12px', fontSize: 12, fontWeight: 500, cursor: 'pointer', borderBottom: `2px solid ${activeResponseTab === tab ? 'var(--accent)' : 'transparent'}`, color: activeResponseTab === tab ? 'var(--accent2)' : 'var(--text2)', background: 'none', border: 'none', borderBottom: `2px solid ${activeResponseTab === tab ? 'var(--accent)' : 'transparent'}`, fontFamily: 'var(--sans)' }}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'hints' && response.hints?.length > 0 && (
              <span style={{ marginLeft: 5, padding: '1px 5px', background: 'var(--yellow-bg)', borderRadius: 10, fontSize: 10, color: 'var(--yellow)' }}>{response.hints.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {activeResponseTab === 'body' && (
          <div>
            {isError ? (
              <div style={{ padding: 20 }}>
                <div style={{ padding: '12px 14px', background: 'var(--red-bg)', border: '1px solid rgba(255,77,106,.2)', borderRadius: 8, marginBottom: 12 }}>
                  <div style={{ fontWeight: 600, color: 'var(--red)', marginBottom: 4, fontSize: 13 }}>{response.errorType || 'Network Error'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', fontFamily: 'var(--mono)' }}>{response.message}</div>
                </div>
                {response.hints?.map((h, i) => <HintCard key={i} hint={h} />)}
              </div>
            ) : response.bodyType === 'json' && typeof response.body === 'object' ? (
              <JsonTree data={response.body} />
            ) : (
              <div style={{ padding: 12, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.6 }}>
                {typeof response.body === 'string' ? response.body : JSON.stringify(response.body, null, 2)}
              </div>
            )}
          </div>
        )}

        {activeResponseTab === 'headers' && (
          <div style={{ padding: '8px 14px' }}>
            {Object.entries(response.headers || {}).map(([k, v]) => (
              <div key={k} style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent2)', wordBreak: 'break-all' }}>{k}</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text)', wordBreak: 'break-all' }}>{v}</span>
              </div>
            ))}
            {Object.keys(response.headers || {}).length === 0 && (
              <div style={{ padding: 20, color: 'var(--text3)', fontSize: 12 }}>No response headers exposed</div>
            )}
          </div>
        )}

        {activeResponseTab === 'hints' && (
          <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(response.hints || []).length === 0 && (
              <div style={{ color: 'var(--text3)', fontSize: 12, padding: 8 }}>No hints available</div>
            )}
            {(response.hints || []).map((h, i) => <HintCard key={i} hint={h} expanded />)}
          </div>
        )}

        {activeResponseTab === 'raw' && (
          <div style={{ padding: '8px 14px' }}>
            <pre style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.7, margin: 0 }}>
              {typeof response.rawBody === 'string'
                ? response.rawBody
                : JSON.stringify(response.body, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

function HintCard({ hint, expanded }) {
  const configs = {
    success: { bg: 'var(--green-bg)', border: 'rgba(0,229,160,.2)', icon: '✓', color: 'var(--green)' },
    error: { bg: 'var(--red-bg)', border: 'rgba(255,77,106,.2)', icon: '✕', color: 'var(--red)' },
    warning: { bg: 'var(--yellow-bg)', border: 'rgba(255,184,77,.2)', icon: '⚠', color: 'var(--yellow)' },
    info: { bg: 'var(--blue-bg)', border: 'rgba(77,159,255,.2)', icon: 'ℹ', color: 'var(--blue)' },
  };
  const c = configs[hint.type] || configs.info;

  return (
    <div style={{ padding: '10px 12px', background: c.bg, border: `1px solid ${c.border}`, borderRadius: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <span style={{ color: c.color, fontSize: 13, marginTop: 1, flexShrink: 0 }}>{c.icon}</span>
        <div>
          <div style={{ fontWeight: 600, color: c.color, fontSize: 12, marginBottom: expanded ? 4 : 0 }}>{hint.title}</div>
          {expanded && <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{hint.message}</div>}
        </div>
      </div>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <span style={{ fontSize: 12, color: 'var(--text2)' }}>
      <span style={{ color: 'var(--text3)' }}>{label}: </span>
      <span style={{ fontWeight: 600, fontFamily: 'var(--mono)', color: 'var(--text)' }}>{value}</span>
    </span>
  );
}

function LoadingSpinner() {
  return (
    <div style={{ width: 20, height: 20, border: '2px solid var(--border2)', borderTop: '2px solid var(--accent)', borderRadius: '50%', animation: 'spin .7s linear infinite' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
