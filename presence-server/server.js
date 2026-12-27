const http = require('http');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = parseInt(process.env.PORT || '8080', 10);
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Ephemeral In-Memory Active Connections Registry
 * Map<WebSocket, { presenceId: string, tabId: string, isAlive: boolean, lastSeen: number }>
 * 
 * Completely RAM-only. No database, no file storage, no IP addresses, no PII.
 */
const connections = new Map();

/**
 * Calculate distinct active visitors.
 * Multiple tabs from the same browser/person share the same presenceId
 * and are deduplicated into exactly 1 person.
 */
function getUniqueVisitorCount() {
  const uniqueVisitors = new Set();
  for (const meta of connections.values()) {
    if (meta.presenceId) {
      uniqueVisitors.add(meta.presenceId);
    }
  }
  return uniqueVisitors.size;
}

let lastBroadcastedCount = -1;

/**
 * Broadcast current unique visitor count to all connected WebSocket clients.
 * If force is false, only broadcasts when the unique count actually changes.
 */
function broadcastCount(force = false) {
  const count = getUniqueVisitorCount();
  if (!force && count === lastBroadcastedCount) {
    return;
  }
  lastBroadcastedCount = count;
  const payload = JSON.stringify({ type: 'presence', count });

  for (const [ws] of connections.entries()) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {
        connections.delete(ws);
      }
    }
  }
}

// Create HTTP server for health checks & WebSocket upgrade handling
const server = http.createServer((req, res) => {
  // Add CORS headers so external monitoring / frontends can query health endpoints
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Health check endpoints for Render, Railway, uptime monitors, or load balancers
  if (
    pathname === '/health' ||
    pathname === '/api/presence/health' ||
    pathname === '/' ||
    pathname === '/ping'
  ) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        service: 'bachelor-baithak-presence',
        status: 'healthy',
        uptimeSeconds: Math.floor(process.uptime()),
        uniqueVisitors: getUniqueVisitorCount(),
        activeConnections: connections.size,
        timestamp: Date.now(),
      })
    );
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

// Standalone WebSocket server attached to HTTP server
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Accept WebSocket upgrades on /presence, /api/presence, /ws/presence, or root
  if (
    pathname === '/presence' ||
    pathname === '/api/presence' ||
    pathname === '/ws/presence' ||
    pathname === '/'
  ) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws, req) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const presenceId =
    parsedUrl.searchParams.get('presenceId') ||
    `anon-${Math.random().toString(36).slice(2, 10)}`;
  const tabId =
    parsedUrl.searchParams.get('tabId') ||
    `tab-${Math.random().toString(36).slice(2, 8)}`;

  connections.set(ws, {
    presenceId,
    tabId,
    isAlive: true,
    lastSeen: Date.now(),
  });

  // Immediately send the current count to this newly connected client
  const currentCount = getUniqueVisitorCount();
  try {
    ws.send(JSON.stringify({ type: 'presence', count: currentCount }));
  } catch {
    // ignore
  }

  // Broadcast to all clients if this new connection introduced a new unique visitor
  broadcastCount();

  // Client sent data
  ws.on('message', (raw) => {
    const meta = connections.get(ws);
    if (meta) {
      meta.lastSeen = Date.now();
      meta.isAlive = true;
    }

    try {
      const data = JSON.parse(raw.toString());

      if (meta && data?.type === 'chat') {
        const {author, content}=data;
        const now=Date.now();
        if (typeof author!=='string'||typeof content!=='string'||!content.trim()||
            content.length>200||author.length>24||now-(meta.lastChat||0)<1200) return;
        meta.lastChat=now;
        const message=JSON.stringify({type:'chat',author,content,id:now+'-'+Math.random(),createdAt:new Date(now).toISOString()});
        for(const peer of connections.keys()){
          if(peer.readyState===WebSocket.OPEN)peer.send(message);
        }
        return;
      }
      // Application-level ping/pong
      if (data && data.type === 'ping') {
        try {
          ws.send(JSON.stringify({ type: 'pong' }));
        } catch {
          // ignore
        }
        return;
      }

      // Explicit metadata registration
      if (data && data.type === 'register' && data.presenceId) {
        if (meta) {
          const oldPresenceId = meta.presenceId;
          meta.presenceId = String(data.presenceId).slice(0, 64);
          if (data.tabId) meta.tabId = String(data.tabId).slice(0, 32);

          if (oldPresenceId !== meta.presenceId) {
            broadcastCount();
          }
        }
      }
    } catch {
      // Ignore malformed payloads safely
    }
  });

  // Protocol-level pong
  ws.on('pong', () => {
    const meta = connections.get(ws);
    if (meta) {
      meta.isAlive = true;
      meta.lastSeen = Date.now();
    }
  });

  // Connection teardown
  const handleTeardown = () => {
    if (connections.has(ws)) {
      connections.delete(ws);
      // Recalculate and notify remaining clients
      broadcastCount();
    }
  };

  ws.on('close', handleTeardown);
  ws.on('error', handleTeardown);
});

/**
 * 30-second Heartbeat / Ping-Pong Sweeper
 * Automatically detects and terminates hung, stalled, or dead sockets
 * (e.g. abrupt network disconnection, laptop closed, cellular loss).
 */
const heartbeatInterval = setInterval(() => {
  let droppedAny = false;

  for (const [ws, meta] of connections.entries()) {
    if (!meta.isAlive) {
      // Socket did not reply to previous ping -> terminate
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      connections.delete(ws);
      droppedAny = true;
      continue;
    }

    meta.isAlive = false;
    try {
      ws.ping();
    } catch {
      connections.delete(ws);
      droppedAny = true;
    }
  }

  if (droppedAny) {
    broadcastCount();
  }
}, 30000);

// Graceful shutdown handling
function shutdown() {
  clearInterval(heartbeatInterval);
  for (const [ws] of connections.entries()) {
    try {
      ws.close(1001, 'Server shutting down');
    } catch {
      // ignore
    }
  }
  connections.clear();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`[Presence Server] Listening on http://${HOST}:${PORT}`);
  console.log(`[Presence Server] WebSocket endpoint: ws://${HOST}:${PORT}/presence`);
  console.log(`[Presence Server] Health check endpoint: http://${HOST}:${PORT}/health`);
});
