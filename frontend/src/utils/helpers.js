export function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatTime(ms) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function getSpeedLabel(ms) {
  if (ms < 200) return { label: 'Fast', color: 'var(--green)' };
  if (ms < 800) return { label: 'Moderate', color: 'var(--yellow)' };
  if (ms < 2000) return { label: 'Slow', color: 'var(--yellow)' };
  return { label: 'Very Slow', color: 'var(--red)' };
}

export function getStatusColor(status) {
  if (!status) return 'var(--text2)';
  if (status >= 200 && status < 300) return 'var(--green)';
  if (status >= 300 && status < 400) return 'var(--blue)';
  if (status >= 400 && status < 500) return 'var(--yellow)';
  if (status >= 500) return 'var(--red)';
  return 'var(--text2)';
}

export function getStatusBg(status) {
  if (!status) return 'transparent';
  if (status >= 200 && status < 300) return 'var(--green-bg)';
  if (status >= 300 && status < 400) return 'var(--blue-bg)';
  if (status >= 400 && status < 500) return 'var(--yellow-bg)';
  if (status >= 500) return 'var(--red-bg)';
  return 'transparent';
}

export function getMethodColor(method) {
  const colors = {
    GET: '#00e5a0', POST: '#4d9fff', PUT: '#a593ff',
    PATCH: '#ffb84d', DELETE: '#ff4d6a', HEAD: '#00e5a0', OPTIONS: '#ff9f4d'
  };
  return colors[method] || '#8888a0';
}

export function getMethodBg(method) {
  const colors = {
    GET: 'rgba(0,229,160,0.08)', POST: 'rgba(77,159,255,0.08)',
    PUT: 'rgba(165,147,255,0.08)', PATCH: 'rgba(255,184,77,0.08)',
    DELETE: 'rgba(255,77,106,0.08)', HEAD: 'rgba(0,229,160,0.08)',
    OPTIONS: 'rgba(255,159,77,0.08)'
  };
  return colors[method] || 'rgba(136,136,160,0.08)';
}

export function formatJson(str) {
  try {
    return JSON.stringify(JSON.parse(str), null, 2);
  } catch {
    return str;
  }
}

export function isValidJson(str) {
  try { JSON.parse(str); return true; } catch { return false; }
}

export function isValidUrl(str) {
  try { new URL(str); return true; } catch { return false; }
}

export function generateCurl(url, method, headers, body) {
  let curl = `curl -X ${method} '${url}'`;
  Object.entries(headers || {}).forEach(([k, v]) => {
    curl += ` \\\n  -H '${k}: ${v}'`;
  });
  if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
    curl += ` \\\n  -d '${body}'`;
  }
  return curl;
}

export function timeAgo(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}
