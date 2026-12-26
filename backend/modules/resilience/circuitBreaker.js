/**
 * Micro-Module: Circuit Breaker Pattern
 * =============================================================================
 * Protects external integrations (Brevo, Resend, Shiprocket, Razorpay) from
 * cascading latency/failures using Closed -> Open -> Half-Open transitions.
 */
const breakers = new Map();

export class CircuitBreaker {
    constructor(name, { failureThreshold = 5, resetTimeoutMs = 30_000, timeoutMs = 10_000 } = {}) {
        this.name = name;
        this.failureThreshold = failureThreshold;
        this.resetTimeoutMs = resetTimeoutMs;
        this.timeoutMs = timeoutMs;
        this.state = 'CLOSED';
        this.failures = 0;
        this.lastFailureAt = 0;
        this.openedAt = 0;
    }

    async execute(fn, fallback = null) {
        if (this.state === 'OPEN') {
            if (Date.now() - this.openedAt >= this.resetTimeoutMs) {
                this.state = 'HALF_OPEN';
            } else {
                const err = new Error(`Circuit breaker OPEN for ${this.name}`);
                err.code = 'CIRCUIT_OPEN';
                err.statusCode = 503;
                if (fallback) return fallback(err);
                throw err;
            }
        }

        let timer = null;
        try {
            const timeoutPromise = new Promise((_, reject) => {
                timer = setTimeout(() => {
                    const e = new Error(`Timeout after ${this.timeoutMs}ms calling ${this.name}`);
                    e.code = 'ETIMEDOUT';
                    reject(e);
                }, this.timeoutMs);
            });
            const result = await Promise.race([fn(), timeoutPromise]);
            this.failures = 0;
            this.state = 'CLOSED';
            return result;
        } catch (err) {
            this.failures += 1;
            this.lastFailureAt = Date.now();
            if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) {
                this.state = 'OPEN';
                this.openedAt = Date.now();
                console.warn(JSON.stringify({
                    level: 'warn',
                    event: 'circuit_breaker_open',
                    service: this.name,
                    failures: this.failures,
                    error: err.message,
                }));
            }
            if (fallback) return fallback(err);
            throw err;
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    snapshot() {
        return {
            name: this.name,
            state: this.state,
            failures: this.failures,
            lastFailureAt: this.lastFailureAt ? new Date(this.lastFailureAt).toISOString() : null,
        };
    }
}

export const getCircuitBreaker = (name, opts) => {
    if (!breakers.has(name)) {
        breakers.set(name, new CircuitBreaker(name, opts));
    }
    return breakers.get(name);
};

export const getAllBreakerSnapshots = () =>
    Array.from(breakers.values()).map((b) => b.snapshot());
