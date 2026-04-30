const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 4000;

// In-memory storage for request history (use a DB in production)
const requestHistory = [];
const collections = [];

// Middleware
app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests. Please slow down.' }
});
app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// ─── PROXY ENDPOINT ───────────────────────────────────────────────────────────
app.post('/api/proxy', async (req, res) => {
  const { url, method = 'GET', headers = {}, body, timeout = 30000 } = req.body;

  if (!url) return res.status(400).json({ error: 'URL is required' });

  // Validate URL
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  // Block private/local IPs for security (SSRF protection)
  const blocked = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
  if (blocked.some(b => parsedUrl.hostname.includes(b)) && process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Requests to local addresses are not allowed' });
  }

  const requestId = uuidv4();
  const startTime = Date.now();
  const timings = { queued: 0, dns: 0, connect: 0, send: 0, wait: 0, receive: 0 };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    // Build fetch options
    const fetchOptions = {
      method: method.toUpperCase(),
      headers: { 'User-Agent': 'APIPlayground/1.0', ...headers },
      signal: controller.signal,
      redirect: 'follow'
    };

    if (body && !['GET', 'HEAD', 'DELETE'].includes(method.toUpperCase())) {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    timings.send = Date.now() - startTime;

    const response = await fetch(url, fetchOptions);
    clearTimeout(timer);

    timings.wait = Date.now() - startTime - timings.send;

    // Read response
    const responseBuffer = await response.buffer();
    timings.receive = Date.now() - startTime - timings.send - timings.wait;

    const totalTime = Date.now() - startTime;
    const responseText = responseBuffer.toString('utf-8');

    // Parse response headers
    const responseHeaders = {};
    response.headers.forEach((value, key) => { responseHeaders[key] = value; });

    // Detect content type
    const contentType = responseHeaders['content-type'] || '';
    let parsedBody = null;
    let bodyType = 'text';

    if (contentType.includes('application/json')) {
      try { parsedBody = JSON.parse(responseText); bodyType = 'json'; } catch {}
    } else if (contentType.includes('text/html')) {
      bodyType = 'html';
    } else if (contentType.includes('application/xml') || contentType.includes('text/xml')) {
      bodyType = 'xml';
    }

    const responseSize = Buffer.byteLength(responseBuffer);

    // Analyze status code for hints
    const hints = generateHints(response.status, responseHeaders, parsedBody, method, headers);

    // Build result
    const result = {
      requestId,
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      body: parsedBody || responseText,
      bodyType,
      rawBody: responseText,
      size: responseSize,
      timings: {
        total: totalTime,
        send: timings.send,
        wait: timings.wait,
        receive: timings.receive,
        breakdown: {
          queued: 0,
          started: timings.send,
          serverProcessing: timings.wait,
          contentDownload: timings.receive
        }
      },
      redirected: response.redirected,
      url: response.url,
      hints,
      timestamp: new Date().toISOString()
    };

    // Save to history
    const historyEntry = {
      id: requestId,
      request: { url, method, headers, body },
      response: { status: response.status, statusText: response.statusText, size: responseSize, time: totalTime },
      timestamp: new Date().toISOString()
    };
    requestHistory.unshift(historyEntry);
    if (requestHistory.length > 100) requestHistory.pop();

    res.json(result);
  } catch (err) {
    const totalTime = Date.now() - startTime;
    let errorType = 'UNKNOWN_ERROR';
    let errorMessage = err.message;
    let hints = [];

    if (err.name === 'AbortError') {
      errorType = 'TIMEOUT';
      errorMessage = `Request timed out after ${timeout}ms`;
      hints.push({ type: 'warning', title: 'Request Timeout', message: 'The server took too long to respond. Try increasing the timeout or check if the API is online.' });
    } else if (err.code === 'ENOTFOUND') {
      errorType = 'DNS_ERROR';
      errorMessage = `DNS resolution failed for: ${parsedUrl?.hostname}`;
      hints.push({ type: 'error', title: 'DNS Error', message: 'The domain could not be resolved. Check the URL for typos or verify the server is online.' });
    } else if (err.code === 'ECONNREFUSED') {
      errorType = 'CONNECTION_REFUSED';
      hints.push({ type: 'error', title: 'Connection Refused', message: 'The server actively refused the connection. Verify the port and that the server is running.' });
    } else if (err.code === 'ECONNRESET') {
      errorType = 'CONNECTION_RESET';
      hints.push({ type: 'warning', title: 'Connection Reset', message: 'The connection was forcibly closed. The server may be overloaded or behind a firewall.' });
    } else if (err.message?.includes('certificate')) {
      errorType = 'SSL_ERROR';
      hints.push({ type: 'error', title: 'SSL Certificate Error', message: 'The server\'s SSL certificate is invalid or self-signed.' });
    }

    res.status(502).json({
      requestId,
      error: true,
      errorType,
      message: errorMessage,
      timings: { total: totalTime },
      hints,
      timestamp: new Date().toISOString()
    });
  }
});

// ─── HISTORY ENDPOINTS ────────────────────────────────────────────────────────
app.get('/api/history', (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  res.json({
    history: requestHistory.slice(Number(offset), Number(offset) + Number(limit)),
    total: requestHistory.length
  });
});

app.delete('/api/history', (req, res) => {
  requestHistory.length = 0;
  res.json({ message: 'History cleared' });
});

app.delete('/api/history/:id', (req, res) => {
  const idx = requestHistory.findIndex(h => h.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  requestHistory.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

// ─── COLLECTIONS ENDPOINTS ────────────────────────────────────────────────────
app.get('/api/collections', (req, res) => res.json(collections));

app.post('/api/collections', (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const col = { id: uuidv4(), name, description: description || '', requests: [], createdAt: new Date().toISOString() };
  collections.push(col);
  res.status(201).json(col);
});

app.post('/api/collections/:id/requests', (req, res) => {
  const col = collections.find(c => c.id === req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection not found' });
  const request = { id: uuidv4(), ...req.body, createdAt: new Date().toISOString() };
  col.requests.push(request);
  res.status(201).json(request);
});

app.delete('/api/collections/:id', (req, res) => {
  const idx = collections.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  collections.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

app.delete('/api/collections/:colId/requests/:reqId', (req, res) => {
  const col = collections.find(c => c.id === req.params.colId);
  if (!col) return res.status(404).json({ error: 'Collection not found' });
  const idx = col.requests.findIndex(r => r.id === req.params.reqId);
  if (idx === -1) return res.status(404).json({ error: 'Request not found' });
  col.requests.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

// ─── HINT GENERATOR ───────────────────────────────────────────────────────────
function generateHints(status, headers, body, method, requestHeaders) {
  const hints = [];
  const ct = headers['content-type'] || '';

  if (status === 200 || status === 201) {
    hints.push({ type: 'success', title: `${status} ${status === 201 ? 'Created' : 'OK'}`, message: 'Request completed successfully. Explore the response tree below.' });
  }
  if (status === 204) hints.push({ type: 'success', title: '204 No Content', message: 'Success — the server processed your request but has nothing to return.' });
  if (status === 301 || status === 302) hints.push({ type: 'info', title: 'Redirect', message: 'The server redirected you. The final URL is shown in the response metadata.' });
  if (status === 400) hints.push({ type: 'error', title: '400 Bad Request', message: 'Your request is malformed. Check the body format, required fields, and data types.' });
  if (status === 401) {
    hints.push({ type: 'error', title: '401 Unauthorized', message: 'Authentication required. Add an Authorization header with your token or API key.' });
    if (!requestHeaders['authorization'] && !requestHeaders['Authorization']) {
      hints.push({ type: 'warning', title: 'Missing Auth Header', message: 'Common formats: "Bearer <token>", "Basic <base64>", or "ApiKey <key>"' });
    }
  }
  if (status === 403) hints.push({ type: 'error', title: '403 Forbidden', message: 'Your credentials are valid but you don\'t have permission for this resource or action.' });
  if (status === 404) hints.push({ type: 'warning', title: '404 Not Found', message: 'The endpoint path or resource ID doesn\'t exist. Double-check the URL and ID parameters.' });
  if (status === 405) hints.push({ type: 'warning', title: '405 Method Not Allowed', message: `This endpoint doesn't support ${method}. Try GET, POST, PUT, PATCH or DELETE.` });
  if (status === 409) hints.push({ type: 'warning', title: '409 Conflict', message: 'A conflict with the current state of the resource. The item may already exist.' });
  if (status === 422) {
    hints.push({ type: 'warning', title: '422 Unprocessable Entity', message: 'Validation failed. The body structure is correct but the data values are invalid.' });
    if (body?.errors || body?.message) hints.push({ type: 'info', title: 'Validation details in response', message: 'Check the response body for specific field-level error messages.' });
  }
  if (status === 429) {
    hints.push({ type: 'warning', title: '429 Rate Limited', message: 'You\'ve made too many requests. Back off and retry.' });
    const retry = headers['retry-after'] || headers['x-ratelimit-reset'];
    if (retry) hints.push({ type: 'info', title: 'Retry After', message: `Wait ${retry} seconds before retrying.` });
  }
  if (status >= 500) hints.push({ type: 'error', title: `${status} Server Error`, message: 'The server encountered an internal error. This is likely a backend issue, not your request.' });

  if (method !== 'GET' && !requestHeaders['content-type'] && !requestHeaders['Content-Type']) {
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      hints.push({ type: 'info', title: 'Consider Content-Type', message: 'Add "Content-Type: application/json" when sending a JSON body.' });
    }
  }

  return hints;
}

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🚀 API Playground Backend running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Proxy:  POST http://localhost:${PORT}/api/proxy\n`);
});
