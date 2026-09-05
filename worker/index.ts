import { PresenceDurableObject } from './PresenceDurableObject';

export { PresenceDurableObject };

export interface Env {
  PRESENCE_DO: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // WebSocket presence endpoint
    if (url.pathname === '/api/presence' || url.pathname === '/ws/presence') {
      if (!env.PRESENCE_DO) {
        return new Response('PRESENCE_DO binding missing', { status: 500 });
      }

      // Route all presence connections to the canonical singleton Durable Object instance
      const id = env.PRESENCE_DO.idFromName('global-presence');
      const stub = env.PRESENCE_DO.get(id);
      return stub.fetch(request);
    }

    // Health check endpoint
    if (url.pathname === '/api/presence/health') {
      return new Response(
        JSON.stringify({
          service: 'bachelor-baithak-presence',
          status: 'healthy',
          timestamp: Date.now(),
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response('Not found', { status: 404 });
  },
};
