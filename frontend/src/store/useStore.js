import { useState, useCallback } from 'react';

const DEFAULT_HEADERS = [{ id: 1, key: 'Content-Type', value: 'application/json', enabled: true }];
const DEFAULT_PARAMS = [];

export function useAppStore() {
  // Request state
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/users/1');
  const [method, setMethod] = useState('GET');
  const [headers, setHeaders] = useState(DEFAULT_HEADERS);
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [body, setBody] = useState('');
  const [timeout, setTimeout2] = useState(30000);
  const [activeReqTab, setActiveReqTab] = useState('body');

  // Response state
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [flowStage, setFlowStage] = useState('idle'); // idle | sending | processing | done | error

  // Sidebar state
  const [sidebarTab, setSidebarTab] = useState('collections'); // collections | history
  const [activeResponseTab, setActiveResponseTab] = useState('body');
  const [collections, setCollections] = useState([]);
  const [history, setHistory] = useState([]);
  const [collectionModal, setCollectionModal] = useState(false);

  // Build effective URL with params
  const getEffectiveUrl = useCallback(() => {
    const enabledParams = params.filter(p => p.enabled && p.key);
    if (!enabledParams.length) return url;
    try {
      const u = new URL(url);
      enabledParams.forEach(p => u.searchParams.set(p.key, p.value));
      return u.toString();
    } catch { return url; }
  }, [url, params]);

  // Build effective headers
  const getEffectiveHeaders = useCallback(() => {
    const obj = {};
    headers.filter(h => h.enabled && h.key).forEach(h => { obj[h.key] = h.value; });
    return obj;
  }, [headers]);

  // Header helpers
  const addHeader = () => setHeaders(h => [...h, { id: Date.now(), key: '', value: '', enabled: true }]);
  const updateHeader = (id, field, val) => setHeaders(h => h.map(x => x.id === id ? { ...x, [field]: val } : x));
  const removeHeader = id => setHeaders(h => h.filter(x => x.id !== id));
  const toggleHeader = id => setHeaders(h => h.map(x => x.id === id ? { ...x, enabled: !x.enabled } : x));

  // Param helpers
  const addParam = () => setParams(p => [...p, { id: Date.now(), key: '', value: '', enabled: true }]);
  const updateParam = (id, field, val) => setParams(p => p.map(x => x.id === id ? { ...x, [field]: val } : x));
  const removeParam = id => setParams(p => p.filter(x => x.id !== id));
  const toggleParam = id => setParams(p => p.map(x => x.id === id ? { ...x, enabled: !x.enabled } : x));

  // Load a saved request
  const loadRequest = useCallback((req) => {
    setUrl(req.url || '');
    setMethod(req.method || 'GET');
    setBody(req.body || '');
    if (req.headers) {
      setHeaders(Object.entries(req.headers).map(([key, value], i) => ({ id: i + 1, key, value, enabled: true })));
    }
    if (req.params) {
      setParams(Object.entries(req.params).map(([key, value], i) => ({ id: i + 1, key, value, enabled: true })));
    }
  }, []);

  return {
    // Request
    url, setUrl, method, setMethod, headers, params, body, setBody, timeout, setTimeout2,
    activeReqTab, setActiveReqTab,
    // Header ops
    addHeader, updateHeader, removeHeader, toggleHeader,
    // Param ops
    addParam, updateParam, removeParam, toggleParam,
    // Response
    response, setResponse, loading, setLoading, error, setError,
    flowStage, setFlowStage,
    // UI
    sidebarTab, setSidebarTab, activeResponseTab, setActiveResponseTab,
    collectionModal, setCollectionModal,
    // Data
    collections, setCollections, history, setHistory,
    // Computed
    getEffectiveUrl, getEffectiveHeaders,
    // Actions
    loadRequest
  };
}
