/**
 * =============================================================================
 * CLIENT-SIDE API CACHE + DEBOUNCE UTILITIES
 * =============================================================================
 *
 * 1. apiCache — in-memory TTL cache for API responses.
 *    Prevents duplicate requests for the same data within TTL window.
 *
 * 2. fetchWithCache — drop-in fetch wrapper that checks the cache first.
 *
 * 3. useDebounce — hook to debounce rapidly-changing values (search inputs).
 *
 * 4. useDebouncedFetch — hook that combines debounce + cached fetch.
 */

import { useState, useEffect, useRef } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Simple in-memory TTL cache
// ─────────────────────────────────────────────────────────────────────────────
interface CacheEntry<T> {
    data:      T;
    expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export const apiCache = {
    get<T>(key: string): T | null {
        const entry = store.get(key) as CacheEntry<T> | undefined;
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
            store.delete(key);
            return null;
        }
        return entry.data;
    },

    set<T>(key: string, data: T, ttlMs: number): void {
        store.set(key, { data, expiresAt: Date.now() + ttlMs });
    },

    del(key: string): void {
        store.delete(key);
    },

    /** Delete all keys with a given prefix */
    delByPrefix(prefix: string): void {
        for (const k of store.keys()) {
            if (k.startsWith(prefix)) store.delete(k);
        }
    },

    clear(): void {
        store.clear();
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// TTL constants (milliseconds)
// ─────────────────────────────────────────────────────────────────────────────
export const CLIENT_TTL = {
    PRODUCTS_LIST:   5  * 60 * 1000,  // 5 min
    PRODUCT_DETAIL:  10 * 60 * 1000,  // 10 min
    ORDERS:          30        * 1000, // 30 s
    REVIEWS:          3 * 60 * 1000,  // 3 min
    SHORT:           60        * 1000, // 1 min
};

// ─────────────────────────────────────────────────────────────────────────────
// fetchWithCache — wraps fetch, caches responses AND deduplicates in-flight
// requests so multiple components requesting the same URL share one call.
// ─────────────────────────────────────────────────────────────────────────────
const inflightRequests = new Map<string, Promise<unknown>>();

export async function fetchWithCache<T>(
    url:     string,
    ttlMs:   number = CLIENT_TTL.SHORT,
    options?: RequestInit,
): Promise<T> {
    const method = (options?.method || 'GET').toUpperCase();
    const isCacheable = method === 'GET' && !options?.body;

    if (isCacheable) {
        const cached = apiCache.get<T>(url);
        if (cached !== null) return cached;

        const existing = inflightRequests.get(url) as Promise<T> | undefined;
        if (existing) return existing;
    }

    const requestPromise = (async () => {
        const res = await fetch(url, options);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);

        const data: T = await res.json();
        if (isCacheable) {
            apiCache.set(url, data, ttlMs);
        }
        return data;
    })();

    if (isCacheable) {
        inflightRequests.set(url, requestPromise);
        requestPromise.finally(() => {
            inflightRequests.delete(url);
        });
    }

    return requestPromise;
}

// ─────────────────────────────────────────────────────────────────────────────
// useDebounce hook
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Returns a debounced version of `value` that only updates after `delay` ms
 * of inactivity. Use for search inputs to avoid firing an API call on every
 * keystroke.
 */
export function useDebounce<T>(value: T, delay: number = 400): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debouncedValue;
}

// ─────────────────────────────────────────────────────────────────────────────
// useDebouncedFetch hook
// ─────────────────────────────────────────────────────────────────────────────
interface UseDebouncedFetchOptions {
    ttlMs?:    number;
    delay?:    number;
    enabled?:  boolean;
}

interface FetchState<T> {
    data:     T | null;
    loading:  boolean;
    error:    string | null;
    fromCache: boolean;
}

/**
 * Debounces the `url` param then fetches, caching the result.
 * Useful for search-as-you-type patterns.
 */
export function useDebouncedFetch<T>(
    url:     string | null,
    options?: UseDebouncedFetchOptions,
): FetchState<T> {
    const {
        ttlMs   = CLIENT_TTL.SHORT,
        delay   = 400,
        enabled = true,
    } = options || {};

    const debouncedUrl = useDebounce(url, delay);
    const [state, setState] = useState<FetchState<T>>({
        data:      null,
        loading:   false,
        error:     null,
        fromCache: false,
    });
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (!enabled || !debouncedUrl) {
            setState(s => ({ ...s, loading: false }));
            return;
        }

        // Check cache first — avoid flash of loading if we already have data
        const cached = apiCache.get<T>(debouncedUrl);
        if (cached !== null) {
            setState({ data: cached, loading: false, error: null, fromCache: true });
            return;
        }

        // Abort any in-flight request
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        setState(s => ({ ...s, loading: true, error: null, fromCache: false }));

        fetch(debouncedUrl, { signal: abortRef.current.signal })
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<T>;
            })
            .then(data => {
                apiCache.set(debouncedUrl, data, ttlMs);
                setState({ data, loading: false, error: null, fromCache: false });
            })
            .catch(err => {
                if (err.name !== 'AbortError') {
                    setState(s => ({ ...s, loading: false, error: err.message }));
                }
            });

        return () => abortRef.current?.abort();
    }, [debouncedUrl, ttlMs, enabled]);

    return state;
}

// ─────────────────────────────────────────────────────────────────────────────
// Re-export LazyImage & useIntersectionObserver from components/LazyImage
// ─────────────────────────────────────────────────────────────────────────────
export { LazyImage, useIntersectionObserver } from '../components/LazyImage';
export default apiCache;

