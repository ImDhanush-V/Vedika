/**
 * =============================================================================
 * CACHE MODULE — Redis-Ready (Upstash REST API) + In-Memory Fallback
 * =============================================================================
 * Automatically uses **Upstash Redis** (free serverless HTTPS Redis, zero native
 * dependencies) when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are
 * configured, enabling true horizontal scaling across multiple instances.
 * Falls back transparently to `node-cache` when Redis is not configured.
 */

import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300, checkperiod: 120, useClones: false });

const getRedisConfig = () => {
    const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
    const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
    return url && token ? { url, token } : null;
};

export const getCacheBackendStatus = () => (getRedisConfig() ? 'redis-upstash' : 'memory-node-cache');

const redisCommand = async (args) => {
    const cfg = getRedisConfig();
    if (!cfg) return null;
    const res = await fetch(cfg.url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error(`Redis REST error (${res.status})`);
    const data = await res.json();
    return data?.result ?? null;
};

// ── TTL constants (seconds) ──────────────────────────────────────────────────
export const TTL = {
    PRODUCTS_LIST:   5 * 60,   // 5 min
    PRODUCT_DETAIL: 10 * 60,   // 10 min
    PRODUCT_STATS:   2 * 60,   // 2 min
    ORDERS_LIST:        30,    // 30 s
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

// ── Sync helpers (local L1 cache for fast hot paths) ─────────────────────────
export function getCache(key) {
    return cache.get(key);
}

export function setCache(key, value, ttl) {
    if (ttl !== undefined) {
        cache.set(key, value, ttl);
    } else {
        cache.set(key, value);
    }
    if (getRedisConfig()) {
        redisCommand(['SET', key, JSON.stringify(value), 'EX', String(ttl || 300)]).catch(() => {});
    }
}

export function delCache(...keys) {
    cache.del(keys);
    if (getRedisConfig() && keys.length) {
        redisCommand(['DEL', ...keys]).catch(() => {});
    }
}

export function delCacheByPrefix(prefix) {
    const keys = cache.keys().filter((k) => k.startsWith(prefix));
    if (keys.length) cache.del(keys);
    if (getRedisConfig()) {
        redisCommand(['SCAN', '0', 'MATCH', `${prefix}*`, 'COUNT', '100'])
            .then((scan) => {
                const found = Array.isArray(scan) && Array.isArray(scan[1]) ? scan[1] : [];
                if (found.length) return redisCommand(['DEL', ...found]);
            })
            .catch(() => {});
    }
}

// ── Async L1+L2 Redis-aware helpers (used by idempotency middleware) ─────────
export async function getCacheAsync(key) {
    const local = cache.get(key);
    if (local !== undefined) return local;
    if (!getRedisConfig()) return undefined;
    try {
        const raw = await redisCommand(['GET', key]);
        if (raw === null || raw === undefined) return undefined;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        cache.set(key, parsed, 60);
        return parsed;
    } catch {
        return undefined;
    }
}

export async function setCacheAsync(key, value, ttl = 300) {
    cache.set(key, value, ttl);
    if (getRedisConfig()) {
        await redisCommand(['SET', key, JSON.stringify(value), 'EX', String(ttl)]).catch(() => {});
    }
}

// ── Express middleware: caches GET responses automatically ───────────────────
export function cacheMiddleware(ttl, keyFn) {
    return (req, res, next) => {
        if (req.method !== 'GET') return next();

        const key = keyFn ? keyFn(req) : `__express__:${req.originalUrl}`;
        const cached = cache.get(key);

        if (cached !== undefined) {
            res.setHeader('X-Cache', 'HIT');
            res.setHeader('X-Cache-Backend', getCacheBackendStatus());
            res.setHeader('Cache-Control', `public, max-age=${ttl}`);
            return res.json(cached);
        }

        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                setCache(key, body, ttl);
            }
            res.setHeader('X-Cache', 'MISS');
            res.setHeader('X-Cache-Backend', getCacheBackendStatus());
            res.setHeader('Cache-Control', `public, max-age=${ttl}`);
            return originalJson(body);
        };

        next();
    };
}

export default cache;
