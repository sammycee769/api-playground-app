import React, { useEffect, useState } from 'react';
import { getStatusColor, formatTime, getSpeedLabel } from '../utils/helpers';

const STAGES = [
  { id: 'client', label: 'Client', icon: '◈' },
  { id: 'send', label: 'Request Sent', icon: '→' },
  { id: 'server', label: 'Server', icon: '◉' },
  { id: 'process', label: 'Processing', icon: '⟳' },
  { id: 'response', label: 'Response', icon: '←' },
];

export default function FlowVisualizer({ stage, response, loading }) {
  const [animStep, setAnimStep] = useState(0);
  const [perfPct, setPerfPct] = useState(0);

  useEffect(() => {
    if (stage === 'idle') { setAnimStep(0); setPerfPct(0); return; }
    if (stage === 'sending') {
      setAnimStep(1);
      const t1 = setTimeout(() => setAnimStep(2), 300);
      const t2 = setTimeout(() => setAnimStep(3), 600);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    if (stage === 'done' || stage === 'error') {
      setAnimStep(5);
      if (response?.timings?.total) {
        const ms = response.timings.total;
        const pct = Math.min(100, Math.round((ms / 5000) * 100));
        setTimeout(() => setPerfPct(pct), 100);
      }
    }
  }, [stage, response]);

  const isActive = (idx) => animStep > idx;
  const isDone = stage === 'done' || stage === 'error';
  const totalMs = response?.timings?.total;
  const speed = totalMs ? getSpeedLabel(totalMs) : null;
  const statusColor = response ? getStatusColor(response.status) : 'var(--text3)';

  return (
    <div style={{ padding: '16px 20px', background: 'var(--bg2)', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 0 }}>
      <div style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 14 }}>Request Flow</div>

      {/* Flow diagram */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 16, flexWrap: 'nowrap', overflowX: 'auto' }}>
        {STAGES.map((s, i) => (
          <React.Fragment key={s.id}>
            <FlowNode label={s.label} icon={s.icon} active={isActive(i)} error={stage === 'error' && i === 4 && animStep > 4} pulse={loading && i === 3 && animStep >= 3} />
            {i < STAGES.length - 1 && (
              <FlowArrow active={isActive(i + 1)} timing={getSegmentTiming(i, response)} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Timings breakdown */}
      {isDone && response?.timings && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginBottom: 14 }}>
          <TimingCard label="Total" value={formatTime(response.timings.total)} color="var(--accent2)" />
          <TimingCard label="Server" value={formatTime(response.timings.wait || 0)} color="var(--blue)" />
          <TimingCard label="Download" value={formatTime(response.timings.receive || 0)} color="var(--green)" />
        </div>
      )}

      {/* Performance bar */}
      {isDone && totalMs && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text3)' }}>Response time</span>
            <span style={{ fontSize: 11, color: speed?.color, fontWeight: 600 }}>{speed?.label} · {totalMs}ms</span>
          </div>
          <div style={{ height: 4, background: 'var(--bg4)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', borderRadius: 4, background: speed?.color, width: `${perfPct}%`, transition: 'width 1s cubic-bezier(.4,0,.2,1)' }} />
          </div>
        </div>
      )}

      {/* Status */}
      {isDone && response && !response.error && (
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor, boxShadow: `0 0 6px ${statusColor}` }} />
          <span style={{ fontSize: 12, color: statusColor, fontWeight: 700, fontFamily: 'var(--mono)' }}>{response.status} {response.statusText}</span>
          <span style={{ fontSize: 11, color: 'var(--text3)', marginLeft: 'auto' }}>{response.size ? formatSize(response.size) : ''}</span>
        </div>
      )}
      {isDone && response?.error && (
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--red)', boxShadow: '0 0 6px var(--red)' }} />
          <span style={{ fontSize: 12, color: 'var(--red)', fontWeight: 700 }}>{response.errorType || 'Network Error'}</span>
        </div>
      )}

      {stage === 'idle' && (
        <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>Enter a URL and press Send to visualize the request flow</div>
      )}
    </div>
  );
}

function getSegmentTiming(i, response) {
  if (!response?.timings) return null;
  const t = response.timings;
  const map = [null, t.send, t.wait, t.receive, null];
  const val = map[i];
  return val ? `${val}ms` : null;
}

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function FlowNode({ label, icon, active, error, pulse }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, minWidth: 68 }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: error ? 'var(--red-bg)' : active ? 'var(--accent-glow)' : 'var(--bg3)',
        border: `1.5px solid ${error ? 'var(--red)' : active ? 'var(--accent)' : 'var(--border)'}`,
        color: error ? 'var(--red)' : active ? 'var(--accent2)' : 'var(--text3)',
        fontSize: 14, transition: 'all .3s',
        animation: pulse ? 'flowPulse 1s ease-in-out infinite' : 'none'
      }}>
        {icon}
      </div>
      <span style={{ fontSize: 9, color: active ? 'var(--text2)' : 'var(--text3)', textAlign: 'center', fontWeight: active ? 600 : 400, transition: 'color .3s', whiteSpace: 'nowrap' }}>{label}</span>
      <style>{`@keyframes flowPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.1)} }`}</style>
    </div>
  );
}

function FlowArrow({ active, timing }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 20 }}>
      <div style={{ width: '100%', height: 1.5, background: active ? 'var(--accent)' : 'var(--border)', transition: 'background .3s', position: 'relative' }}>
        <div style={{ position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)', width: 0, height: 0, borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderLeft: `5px solid ${active ? 'var(--accent)' : 'var(--border)'}`, transition: 'border-left-color .3s' }} />
      </div>
      {timing && <span style={{ fontSize: 9, color: 'var(--text3)', fontFamily: 'var(--mono)', marginTop: 2 }}>{timing}</span>}
    </div>
  );
}

function TimingCard({ label, value, color }) {
  return (
    <div style={{ padding: '6px 8px', background: 'var(--bg3)', borderRadius: 6, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, color, fontFamily: 'var(--mono)', fontWeight: 600 }}>{value}</div>
    </div>
  );
}
