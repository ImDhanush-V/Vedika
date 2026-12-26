/**
 * Middleware: Idempotency-Key Deduplication
 * =============================================================================
 * Replays cached responses when a client retries a POST/PUT request with the
 * same `Idempotency-Key` header (prevents duplicate orders/charges on double-
 * clicks or mobile network retries). Uses shared cache (Redis or node-cache).
 */
import { getCacheAsync, setCacheAsync } from '../config/cache.js';

const IDEMPOTENCY_TTL_SEC = 24 * 60 * 60; // 24 hours

export const idempotencyMiddleware = async (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();

    const rawKey = req.header('Idempotency-Key') || req.header('X-Idempotency-Key');
    if (!rawKey) return next();

    const key = String(rawKey).trim().slice(0, 128);
    if (!/^[a-zA-Z0-9_-]{8,128}$/.test(key)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid Idempotency-Key format (use 8-128 alphanumeric, dash, or underscore characters).',
        });
    }

    const scope = req.user?._id || req.admin?.id || req.ip || 'anon';
    const cacheKey = `idempotency:${req.originalUrl}:${scope}:${key}`;

    try {
        const cached = await getCacheAsync(cacheKey);
        if (cached) {
            res.setHeader('X-Idempotent-Replay', 'true');
            return res.status(cached.statusCode || 200).json(cached.body);
        }
    } catch {
        // Proceed without blocking if cache read fails
    }

    const origJson = res.json.bind(res);
    res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            setCacheAsync(cacheKey, { statusCode: res.statusCode, body }, IDEMPOTENCY_TTL_SEC).catch(() => {});
        }
        return origJson(body);
    };

    next();
};
