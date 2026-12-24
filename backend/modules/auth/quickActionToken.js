/**
 * Micro-Module: Stateless 1-Tap Admin Email Action Tokens
 * =============================================================================
 * Generates HMAC-SHA256 signed links embedded in Admin UTR alert emails so the
 * store owner can Confirm or Reject a UPI order in 1 tap straight from Gmail
 * (100% free, zero extra database tables, 72-hour expiry).
 */
import crypto from 'crypto';

const getSecret = () =>
    process.env.JWT_SECRET || 'vedika-dev-fallback-secret-change-in-production';

const DEFAULT_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

export const createQuickActionToken = ({ orderNumber, action, ttlMs = DEFAULT_TTL_MS }) => {
    if (!orderNumber || !['verify', 'reject'].includes(action)) {
        throw new Error('Invalid quick-action token parameters');
    }
    const payload = {
        type: 'upi_admin_quick_action',
        orderNumber: String(orderNumber).trim(),
        action,
        exp: Date.now() + ttlMs,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
    return `${payloadB64}.${sig}`;
};

export const verifyQuickActionToken = (token) => {
    if (!token || typeof token !== 'string' || !token.includes('.')) {
        return { valid: false, error: 'Missing or malformed action token.' };
    }
    const [payloadB64, sig] = token.split('.');
    if (!payloadB64 || !sig) {
        return { valid: false, error: 'Malformed action token.' };
    }
    const expectedSig = crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false, error: 'Invalid action link signature.' };
    }
    try {
        const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        if (parsed.type !== 'upi_admin_quick_action') {
            return { valid: false, error: 'Invalid token type.' };
        }
        if (!parsed.exp || Date.now() > parsed.exp) {
            return { valid: false, error: 'This action link has expired. Please use the Admin Dashboard.' };
        }
        if (!parsed.orderNumber || !['verify', 'reject'].includes(parsed.action)) {
            return { valid: false, error: 'Invalid action payload.' };
        }
        return { valid: true, payload: parsed };
    } catch {
        return { valid: false, error: 'Corrupted action token.' };
    }
};
