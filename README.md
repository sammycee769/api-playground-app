# API Playground — Visual API Testing & Debugging Tool

A full-stack API testing tool with animated request flow visualization, smart error hints, JSON tree explorer, request collections, and history.

## Features

- **Visual Flow Diagram** — animated step-by-step visualization of every request
- **Smart Error Hints** — contextual explanations for every HTTP status code
- **JSON Tree Explorer** — expandable/collapsible tree with click-to-copy values and search
- **Collections** — save and organize requests into named collections
- **Request History** — automatic history of all requests with timestamps
- **Auth Helper** — Bearer token, Basic auth, API key injection
- **cURL Export** — copy any request as a cURL command
- **Performance Bar** — visual speed indicator with timing breakdown
- **CORS Proxy** — backend proxy bypasses browser CORS restrictions

## Quick Start

### 1. Start the Backend

```bash
cd backend
npm install
npm start
```

Backend runs on `http://localhost:4000`

### 2. Start the Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000` and proxies API calls to the backend automatically.

## Project Structure

```
api-playground/
├── backend/
│   ├── server.js          # Express proxy server
│   ├── package.json
│   └── .env.example       # Copy to .env for config
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── App.js                          # Root component
    │   ├── index.js                        # React entry
    │   ├── index.css                       # Global styles & CSS vars
    │   ├── components/
    │   │   ├── Sidebar.js                  # Collections, history, presets
    │   │   ├── RequestBuilder.js           # URL bar, headers, body, auth
    │   │   ├── FlowVisualizer.js           # Animated request flow
    │   │   ├── ResponsePanel.js            # Response viewer with tabs
    │   │   └── JsonTree.js                 # Interactive JSON tree
    │   ├── store/
    │   │   └── useStore.js                 # Global app state (React hooks)
    │   └── utils/
    │       ├── api.js                      # Backend API calls
    │       └── helpers.js                  # Formatting utilities
    └── package.json
```

## API Endpoints (Backend)

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Server health check |
| POST | /api/proxy | Proxy HTTP request to any URL |
| GET | /api/history | Get request history |
| DELETE | /api/history | Clear all history |
| DELETE | /api/history/:id | Delete single history item |
| GET | /api/collections | Get all collections |
| POST | /api/collections | Create a collection |
| POST | /api/collections/:id/requests | Add request to collection |
| DELETE | /api/collections/:id | Delete a collection |
| DELETE | /api/collections/:id/requests/:reqId | Remove request from collection |

## Tech Stack

**Frontend:** React 18, CSS Variables (no UI library), custom hooks
**Backend:** Node.js, Express, node-fetch, CORS, rate-limiting

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```
PORT=4000
NODE_ENV=development
```
