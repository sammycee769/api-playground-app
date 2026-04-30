const BASE = '/api';

export async function proxyRequest({ url, method, headers, body, timeout }) {
  const res = await fetch(`${BASE}/proxy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, method, headers, body, timeout })
  });
  return res.json();
}

export async function getHistory(limit = 50, offset = 0) {
  const res = await fetch(`${BASE}/history?limit=${limit}&offset=${offset}`);
  return res.json();
}

export async function clearHistory() {
  const res = await fetch(`${BASE}/history`, { method: 'DELETE' });
  return res.json();
}

export async function deleteHistoryItem(id) {
  const res = await fetch(`${BASE}/history/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function getCollections() {
  const res = await fetch(`${BASE}/collections`);
  return res.json();
}

export async function createCollection(name, description) {
  const res = await fetch(`${BASE}/collections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description: description || '' })
  });
  return res.json();
}

export async function addToCollection(collectionId, request) {
  const res = await fetch(`${BASE}/collections/${collectionId}/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  return res.json();
}

export async function deleteCollection(id) {
  const res = await fetch(`${BASE}/collections/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function deleteCollectionRequest(colId, reqId) {
  const res = await fetch(`${BASE}/collections/${colId}/requests/${reqId}`, { method: 'DELETE' });
  return res.json();
}
