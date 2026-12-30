/**
 * Cloudflare Worker Guard for Vedika Static Assets
 * Prevents SPA fallback from ever returning `200 text/html` with a 1-year
 * `immutable` cache header for missing or stale hashed `/assets/*` files.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);

    if (url.pathname.startsWith('/assets/')) {
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.status === 404 || contentType.includes('text/html')) {
        return new Response('Asset not found', {
          status: 404,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        });
      }
    }

    return response;
  },
};
