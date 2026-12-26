/**
 * Middleware: Structured JSON Logging, Request Tracing & P95 Latency Metrics
 * =============================================================================
 * - Generates/propagates `X-Request-Id` and W3C `traceparent` (OpenTelemetry-
 *   compatible trace-id / span-id).
 * - Emits single-line structured JSON request logs (no secrets/PII logged).
 * - Computes rolling P50 / P95 / P99 latencies across the last 1,000 requests.
 */
import crypto from 'crypto';
import { getAllBreakerSnapshots } from '../modules/resilience/circuitBreaker.js';
import { getQueueStats } from '../modules/queue/jobQueue.js';

const MAX_SAMPLES = 1000;
const samples = [];
const byRoute = new Map();
let totalRequests = 0;
let totalErrors = 0;

const parseTraceparent = (header) => {
    if (!header || typeof header !== 'string') return null;
    const match = header.match(/^00-([a-f0-9]{32})-([a-f0-9]{16})-([a-f0-9]{2})$/i);
    if (!match) return null;
    return { traceId: match[1].toLowerCase(), parentSpanId: match[2].toLowerCase() };
};

const percentile = (sorted, p) => {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
    return Number(sorted[Math.max(0, idx)].toFixed(2));
};

export const observabilityMiddleware = (req, res, next) => {
    const startNs = process.hrtime.bigint();
    const requestId = req.header('X-Request-Id') || crypto.randomUUID();
    const incoming = parseTraceparent(req.header('traceparent'));
    const traceId = incoming?.traceId || crypto.randomBytes(16).toString('hex');
    const spanId = crypto.randomBytes(8).toString('hex');
    const traceparent = `00-${traceId}-${spanId}-01`;

    req.requestId = requestId;
    req.traceId = traceId;
    req.spanId = spanId;

    res.setHeader('X-Request-Id', requestId);
    res.setHeader('traceparent', traceparent);

    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const roundedMs = Number(durationMs.toFixed(2));
        const routeKey = `${req.method} ${(req.baseUrl || '') + (req.route?.path || req.path || '')}`.slice(0, 120);

        totalRequests += 1;
        if (res.statusCode >= 500) totalErrors += 1;

        samples.push(roundedMs);
        if (samples.length > MAX_SAMPLES) samples.shift();

        if (!byRoute.has(routeKey)) byRoute.set(routeKey, []);
        const bucket = byRoute.get(routeKey);
        bucket.push(roundedMs);
        if (bucket.length > 200) bucket.shift();

        if (req.path !== '/api/health' && process.env.DISABLE_REQUEST_LOGS !== 'true') {
            console.log(JSON.stringify({
                level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
                timestamp: new Date().toISOString(),
                requestId,
                traceId,
                spanId,
                method: req.method,
                path: req.originalUrl?.split('?')[0],
                status: res.statusCode,
                latencyMs: roundedMs,
            }));
        }
    });

    next();
};

export const getMetricsSnapshot = () => {
    const sorted = [...samples].sort((a, b) => a - b);
    const routes = {};
    for (const [k, vals] of byRoute.entries()) {
        const s = [...vals].sort((a, b) => a - b);
        routes[k] = {
            count: vals.length,
            p50Ms: percentile(s, 50),
            p95Ms: percentile(s, 95),
            p99Ms: percentile(s, 99),
        };
    }
    return {
        totalRequests,
        totalErrors,
        errorRate: totalRequests ? Number(((totalErrors / totalRequests) * 100).toFixed(2)) : 0,
        latency: {
            sampleSize: sorted.length,
            p50Ms: percentile(sorted, 50),
            p95Ms: percentile(sorted, 95),
            p99Ms: percentile(sorted, 99),
        },
        routes,
        circuitBreakers: getAllBreakerSnapshots(),
        jobQueue: getQueueStats(),
        timestamp: new Date().toISOString(),
    };
};
