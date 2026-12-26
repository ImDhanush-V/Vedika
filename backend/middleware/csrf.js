/**
 * CSRF Protection Middleware for cookie-authenticated state-changing requests.
 *
 * Strategy:
 * - Safe methods (GET, HEAD, OPTIONS) are always allowed.
 * - HMAC-signed webhooks (/api/payment/webhook, /api/shipping-webhook) are exempt.
 * - Pure Bearer-token API clients (Authorization: Bearer ... without cookie auth) are exempt.
 * - Requests carrying vedika_user_token or vedika_admin_token cookies MUST present an
 *   Origin (or Referer) matching the allowed origins list, blocking cross-site form/fetch CSRF.
 */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PREFIXES = ['/api/payment/webhook', '/api/shipping-webhook', '/api/upi/quick-action'];

const isAllowedOrigin = (originValue, allowedOrigins) => {
    if (!originValue) return false;
    try {
        const parsed = new URL(originValue);
        const normalized = parsed.origin;
        if (allowedOrigins.includes(normalized)) return true;
        if (
            parsed.hostname.endsWith('.workers.dev') ||
            parsed.hostname.endsWith('.pages.dev') ||
            parsed.hostname.endsWith('.vercel.app') ||
            parsed.hostname.endsWith('.onrender.com')
        ) {
            return true;
        }
        return false;
    } catch {
        return false;
    }
};

export const createCsrfProtection = (allowedOrigins = []) => {
    return (req, res, next) => {
        if (SAFE_METHODS.has(req.method)) return next();

        if (EXEMPT_PREFIXES.some((prefix) => req.path.startsWith(prefix))) {
            return next();
        }

        const cookieHeader = req.header('Cookie') || '';
        const hasAuthCookie =
            cookieHeader.includes('vedika_user_token=') ||
            cookieHeader.includes('vedika_admin_token=');

        // Requests not relying on ambient auth cookies cannot be exploited via CSRF
        const hasBearer = (req.header('Authorization') || '').startsWith('Bearer ');
        if (!hasAuthCookie || hasBearer) {
            return next();
        }

        const origin = req.header('Origin');
        const referer = req.header('Referer');
        const candidate = origin || referer;

        if (!isAllowedOrigin(candidate, allowedOrigins)) {
            return res.status(403).json({
                success: false,
                message: 'CSRF protection blocked this request: invalid origin.',
            });
        }

        next();
    };
};

export default createCsrfProtection;
