import React, { useState } from 'react';

function getType(val) {
  if (val === null) return 'null';
  if (Array.isArray(val)) return 'array';
  return typeof val;
}

function TypeBadge({ type, count }) {
  const colors = { string: '#00e5a0', number: '#ffb84d', boolean: '#a593ff', null: '#ff4d6a', array: '#4d9fff', object: '#4d9fff' };
  return (
    <span style={{ fontSize: 9, color: colors[type] || '#8888a0', fontFamily: 'var(--mono)', marginLeft: 5, opacity: 0.7 }}>
      {count !== undefined ? `[${count}]` : type}
    </span>
  );
}

function JsonNode({ keyName, value, depth, defaultExpanded }) {
  const type = getType(value);
  const isExpandable = type === 'object' || type === 'array';
  const [expanded, setExpanded] = useState(depth < 2 || defaultExpanded);

  const count = isExpandable ? (Array.isArray(value) ? value.length : Object.keys(value).length) : null;
  const isEmpty = isExpandable && count === 0;

  return (
    <div style={{ paddingLeft: depth === 0 ? 0 : 16, borderLeft: depth > 0 ? '1px solid var(--border)' : 'none', marginLeft: depth > 0 ? 4 : 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4, padding: '1px 0', cursor: isExpandable && !isEmpty ? 'pointer' : 'default' }}
        onClick={() => isExpandable && !isEmpty && setExpanded(e => !e)}>

        {isExpandable && !isEmpty && (
          <span style={{ fontSize: 10, color: 'var(--text3)', userSelect: 'none', minWidth: 10, marginTop: 2 }}>{expanded ? '▾' : '▸'}</span>
        )}
        {(!isExpandable || isEmpty) && <span style={{ minWidth: 10 }} />}

        {keyName !== undefined && (
          <span style={{ color: '#a593ff', fontFamily: 'var(--mono)', fontSize: 12, flexShrink: 0 }}>"{keyName}"<span style={{ color: 'var(--text3)' }}>: </span></span>
        )}

        {!isExpandable && <ValueDisplay value={value} type={type} />}
        {isExpandable && isEmpty && <span style={{ color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>{type === 'array' ? '[]' : '{}'}</span>}
        {isExpandable && !isEmpty && !expanded && (
          <span style={{ color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
            {type === 'array' ? '[' : '{'}
            <TypeBadge type={type} count={count} />
            {type === 'array' ? ']' : '}'}
          </span>
        )}
        {isExpandable && !isEmpty && expanded && (
          <span style={{ color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
            {type === 'array' ? '[' : '{'}
            <TypeBadge type={type} count={count} />
          </span>
        )}
      </div>

      {isExpandable && !isEmpty && expanded && (
        <div>
          {type === 'array'
            ? value.map((item, i) => <JsonNode key={i} keyName={i} value={item} depth={depth + 1} />)
            : Object.entries(value).map(([k, v]) => <JsonNode key={k} keyName={k} value={v} depth={depth + 1} />)
          }
          <div style={{ paddingLeft: 14, color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>{type === 'array' ? ']' : '}'}</div>
        </div>
      )}
    </div>
  );
}

function ValueDisplay({ value, type }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  const colors = { string: '#00e5a0', number: '#ffb84d', boolean: '#a593ff', null: '#ff4d6a' };

  return (
    <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: colors[type], cursor: 'pointer', position: 'relative' }} onClick={copy} title="Click to copy">
      {type === 'string' ? `"${value}"` : String(value)}
      {copied && <span style={{ position: 'absolute', top: -18, left: 0, background: 'var(--bg4)', border: '1px solid var(--border2)', borderRadius: 4, padding: '2px 6px', fontSize: 10, color: 'var(--green)', whiteSpace: 'nowrap', zIndex: 10 }}>Copied!</span>}
    </span>
  );
}

export default function JsonTree({ data, searchTerm }) {
  const [search, setSearch] = useState(searchTerm || '');

  if (data === null || data === undefined) {
    return <div style={{ padding: 12, color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>null</div>;
  }

  if (typeof data === 'string') {
    return <div style={{ padding: 12, color: 'var(--green)', fontFamily: 'var(--mono)', fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>"{data}"</div>;
  }

  return (
    <div>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search keys or values..."
          style={{ flex: 1, padding: '4px 8px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text)', fontSize: 12, fontFamily: 'var(--mono)' }} />
        {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 13 }}>×</button>}
      </div>
      <div style={{ padding: '8px 12px', overflowX: 'auto' }}>
        <JsonNode value={search ? filterJson(data, search) : data} depth={0} />
      </div>
    </div>
  );
}

function filterJson(data, term) {
  if (!term) return data;
  const t = term.toLowerCase();

  function matches(val) {
    if (val === null) return 'null'.includes(t);
    if (typeof val !== 'object') return String(val).toLowerCase().includes(t);
    return false;
  }

  function filter(val) {
    if (Array.isArray(val)) {
      const filtered = val.map(filter).filter(v => v !== undefined);
      return filtered.length ? filtered : undefined;
    }
    if (val && typeof val === 'object') {
      const result = {};
      for (const [k, v] of Object.entries(val)) {
        if (k.toLowerCase().includes(t) || matches(v)) { result[k] = v; }
        else {
          const filtered = filter(v);
          if (filtered !== undefined) result[k] = filtered;
        }
      }
      return Object.keys(result).length ? result : undefined;
    }
    return matches(val) ? val : undefined;
  }

  const filtered = filter(data);
  return filtered !== undefined ? filtered : {};
}
