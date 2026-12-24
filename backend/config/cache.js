/**
 * =============================================================================
 * CACHE MODULE — Server-side in-memory caching for expensive queries
 * =============================================================================
 * Uses node-cache (LRU-like TTL cache) so hot API responses are served from
 * RAM instead of hitting MongoDB on every request.
 *
 * Strategy
 * ─────────
 *  • Products list  → 5 min TTL  (rarely changes, high traffic)
 *  • Product detail → 10 min TTL (very stable)
 *  • Stats          → 2 min TTL  (admin dashboard refresh)
 *  • Orders         → 30 sec TTL (frequent writes, user-specific)
 *
 * Cache invalidation happens explicitly after writes (create/update/delete).
 */

import NodeCache from 'node-cache';

// Standard check period: purge expired keys every 120 s
const cache = new NodeCache({ stdTTL: 300, checkperiod: 120, useClones: false });

// ── TTL constants (seconds) ──────────────────────────────────────────────────
export const TTL = {
    PRODUCTS_LIST:   5 * 60,   // 5 min
    PRODUCT_DETAIL: 10 * 60,  // 10 min
    PRODUCT_STATS:   2 * 60,   // 2 min
    ORDERS_LIST:        30,    // 30 s  (user-specific, updated often)
    REVIEWS:         3 * 60,   // 3 min
    COUPON:          5 * 60,   // 5 min
};

// ── Key builders ─────────────────────────────────────────────────────────────
export const CacheKeys = {
    allProducts: (q = '') => `products:all:${q}`,
    product:     (id)      => `products:${id}`,
    productStats:            'products:stats',
    reviews:     (id)      => `reviews:${id}`,
    userOrders:  (uid)     => `orders:user:${uid}`,
    coupon:      (code)    => `coupon:${code}`,
};

// ── Core helpers ─────────────────────────────────────────────────────────────
export function getCache(key) {
    return cache.get(key);   // returns undefined on miss
}

export function setCache(key, value, ttl) {
    if (ttl !== undefined) {
        cache.set(key, value, ttl);
    } else {
        cache.set(key, value);
    }
}

export function delCache(...keys) {
    cache.del(keys);
}

/** Delete all keys matching a prefix (e.g. 'products:') */
export function delCacheByPrefix(prefix) {
    const keys = cache.keys().filter(k => k.startsWith(prefix));
    if (keys.length) cache.del(keys);
}

// ── Express middleware: caches GET responses automatically ───────────────────
/**
 * @param {number} ttl  - seconds to cache
 * @param {Function} [keyFn] - optional key builder; defaults to full URL
 */
export function cacheMiddleware(ttl, keyFn) {
    return (req, res, next) => {
        // Only cache GET requests
        if (req.method !== 'GET') return next();

        const key = keyFn ? keyFn(req) : `__express__:${req.originalUrl}`;
        const cached = cache.get(key);

        if (cached !== undefined) {
            // Serve from cache; add header so we can verify in DevTools
            res.setHeader('X-Cache', 'HIT');
            res.setHeader('Cache-Control', `public, max-age=${ttl}`);
            return res.json(cached);
        }

        // Monkey-patch res.json to capture the response and cache it
        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                cache.set(key, body, ttl);
            }
            res.setHeader('X-Cache', 'MISS');
            res.setHeader('Cache-Control', `public, max-age=${ttl}`);
            return originalJson(body);
        };

        next();
    };
}

export default cache;
