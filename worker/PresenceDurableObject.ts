// Ephemeral metadata for active WebSocket connections
interface ConnectionMeta {
  presenceId: string;
  tabId: string;
  lastSeen: number;
}

export class PresenceDurableObject {
  state: DurableObjectState;
  env: Record<string, unknown>;
  // Ephemeral in-memory registry of active WebSocket connections
  connections: Map<WebSocket, ConnectionMeta> = new Map();

  constructor(state: DurableObjectState, env: Record<string, unknown>) {
    this.state = state;
    this.env = env;

    // Restore any hibernated WebSockets from state if running in hibernation mode
    if (typeof this.state.getWebSockets === 'function') {
      for (const ws of this.state.getWebSockets()) {
        const tags = typeof this.state.getTags === 'function' ? this.state.getTags(ws) : [];
        const presenceId = tags[0] || 'anonymous';
        const tabId = tags[1] || 'tab-unknown';
        this.connections.set(ws, {
          presenceId,
          tabId,
          lastSeen: Date.now(),
        });
      }
    }
  }

  // Calculate distinct active visitors (deduplicating multiple tabs from same presenceId)
  getUniqueVisitorCount(): number {
    const uniquePresenceIds = new Set<string>();
    for (const meta of this.connections.values()) {
      if (meta.presenceId) {
        uniquePresenceIds.add(meta.presenceId);
      }
    }
    return uniquePresenceIds.size;
  }

  // Broadcast current online count to all active WebSockets
  broadcastCount() {
    const count = this.getUniqueVisitorCount();
    const message = JSON.stringify({ type: 'presence', count });

    for (const [ws] of this.connections.entries()) {
      try {
        ws.send(message);
      } catch {
        // Socket closed or broken, cleanup
        this.connections.delete(ws);
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Only handle WebSocket upgrades
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response(
        JSON.stringify({
          service: 'bachelor-baithak-presence',
          status: 'online',
          activeConnections: this.connections.size,
          uniqueVisitors: this.getUniqueVisitorCount(),
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    const presenceId = url.searchParams.get('presenceId') || `anon-${crypto.randomUUID()}`;
    const tabId = url.searchParams.get('tabId') || `tab-${Math.random().toString(36).slice(2, 8)}`;

    // Create standard Cloudflare WebSocket pair
    // @ts-expect-error - WebSocketPair is a Cloudflare global
    const webSocketPair = new WebSocketPair();
    const [client, server] = Object.values(webSocketPair) as [WebSocket, WebSocket];

    // Accept via Cloudflare Hibernation API if available
    if (typeof this.state.acceptWebSocket === 'function') {
      this.state.acceptWebSocket(server, [presenceId, tabId]);
    } else if (typeof (server as unknown as { accept: () => void }).accept === 'function') {
      (server as unknown as { accept: () => void }).accept();
    }

    this.connections.set(server, {
      presenceId,
      tabId,
      lastSeen: Date.now(),
    });

    // Send immediate initial count to this client
    const initialCount = this.getUniqueVisitorCount();
    try {
      server.send(JSON.stringify({ type: 'presence', count: initialCount }));
    } catch {
      // ignore
    }

    // Broadcast updated count to all connected clients
    this.broadcastCount();

    // Standard WebSocket listener setup for runtime environments without hibernation
    server.addEventListener('message', (event) => {
      this.handleMessage(server, event.data);
    });

    server.addEventListener('close', () => {
      this.handleClose(server);
    });

    server.addEventListener('error', () => {
      this.handleClose(server);
    });

    // Return 101 Switching Protocols response with client socket
    return new Response(null, {
      status: 101,
      // @ts-expect-error - webSocket in ResponseInit is supported in Cloudflare Workers
      webSocket: client,
    });
  }

  handleMessage(ws: WebSocket, data: unknown) {
    const meta = this.connections.get(ws);
    if (meta) {
      meta.lastSeen = Date.now();
    }

    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : null;
      if (parsed) {
        // Heartbeat Ping
        if (parsed.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
          return;
        }

        // Registration or metadata update
        if (parsed.type === 'register' && parsed.presenceId) {
          if (meta) {
            meta.presenceId = parsed.presenceId;
            meta.tabId = parsed.tabId || meta.tabId;
            this.broadcastCount();
          }
        }
      }
    } catch {
      // Ignore malformed frames
    }
  }

  handleClose(ws: WebSocket) {
    if (this.connections.has(ws)) {
      this.connections.delete(ws);
      this.broadcastCount();
    }
  }

  // Cloudflare WebSocket Hibernation lifecycle hooks
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    this.handleMessage(ws, message);
  }

  async webSocketClose(ws: WebSocket) {
    this.handleClose(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.handleClose(ws);
  }
}
