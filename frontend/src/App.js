import React, { useCallback, useState } from 'react';
import Sidebar from './components/Sidebar';
import RequestBuilder from './components/RequestBuilder';
import FlowVisualizer from './components/FlowVisualizer';
import ResponsePanel from './components/ResponsePanel';
import { useAppStore } from './store/useStore';
import { proxyRequest } from './utils/api';

export default function App() {
  const store = useAppStore();
  const [backendStatus, setBackendStatus] = useState('unknown'); // unknown | ok | error

  React.useEffect(() => {
    fetch('/health').then(r => r.ok ? setBackendStatus('ok') : setBackendStatus('error')).catch(() => setBackendStatus('error'));
  }, []);

  const handleSend = useCallback(async () => {
    const { getEffectiveUrl, getEffectiveHeaders, method, body, setResponse, setLoading, setError, setFlowStage, history, setHistory } = store;
    const url = getEffectiveUrl();
    const headers = getEffectiveHeaders();

    if (!url.trim()) return;
    setLoading(true);
    setResponse(null);
    setError(null);
    setFlowStage('sending');

    try {
      const result = await proxyRequest({ url, method, headers, body: body || undefined, timeout: store.timeout });
      setFlowStage(result.error ? 'error' : 'done');
      setResponse(result);

      // Update history in sidebar
      if (result.requestId) {
        setHistory(h => [{
          id: result.requestId,
          request: { url, method, headers, body },
          response: { status: result.status, time: result.timings?.total, size: result.size },
          timestamp: result.timestamp
        }, ...h.slice(0, 99)]);
      }
    } catch (err) {
      setFlowStage('error');
      setResponse({ error: true, errorType: 'CLIENT_ERROR', message: err.message, hints: [{ type: 'error', title: 'Client Error', message: 'Failed to reach the backend proxy. Make sure the server is running on port 4000.' }] });
    } finally {
      setLoading(false);
    }
  }, [store]);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', fontFamily: 'var(--sans)' }}>
      {/* Sidebar */}
      <div style={{ width: 'var(--sidebar-w)', flexShrink: 0, height: '100%', overflow: 'hidden' }}>
        <Sidebar store={store} />
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', minWidth: 0 }}>
        {/* Top status bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 14px', background: 'var(--bg2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>API Playground v1.0</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: backendStatus === 'ok' ? 'var(--green)' : backendStatus === 'error' ? 'var(--red)' : 'var(--text3)' }} />
            <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
              {backendStatus === 'ok' ? 'Backend connected' : backendStatus === 'error' ? 'Backend offline' : 'Connecting...'}
            </span>
          </div>
        </div>

        {/* Request builder */}
        <div style={{ flexShrink: 0 }}>
          <RequestBuilder store={store} onSend={handleSend} />
        </div>

        {/* Flow visualizer */}
        <div style={{ flexShrink: 0 }}>
          <FlowVisualizer stage={store.flowStage} response={store.response} loading={store.loading} />
        </div>

        {/* Response panel — takes remaining space */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
          <ResponsePanel response={store.response} loading={store.loading} store={store} />
        </div>
      </div>
    </div>
  );
}
