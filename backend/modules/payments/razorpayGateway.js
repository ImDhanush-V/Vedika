/**
 * Micro-Module: Razorpay Payment Gateway Service
 * =============================================================================
 * Single Responsibility:
 *   Encapsulate all Razorpay SDK interactions, environment key resolution
 *   (supporting both standard `RAZORPAY_KEY_*` and legacy `Live_Key_*` vars),
 *   HMAC-SHA256 checkout & webhook signature verification, and status metadata.
 */
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { getGuestOtpPolicy } from '../auth/guestVerificationService.js';

let cachedClient = null;
let cachedKeyPair = null;

/**
 * Resolve Razorpay credentials from environment variables.
 * Supports both standard (`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`) and
 * legacy (`Live_Key_ID` / `Live_Key_Secret`) variable names.
 */
export const getRazorpayCredentials = () => {
    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.Live_Key_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.Live_Key_Secret || '').trim();
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

    const isPlaceholder = (val) =>
        !val || val.includes('your-') || val.includes('<') || val.includes('placeholder');

    const enabled = !isPlaceholder(keyId) && !isPlaceholder(keySecret);
    const mode = keyId.startsWith('rzp_live_') ? 'live' : 'test';

    return { keyId, keySecret, webhookSecret, enabled, mode };
};

/**
 * Public capability descriptor returned to the frontend checkout UI.
 */
export const getPublicGatewayStatus = () => {
    const { keyId, enabled, mode } = getRazorpayCredentials();
    return {
        razorpay: {
            enabled,
            mode,
            keyId: enabled ? keyId : null,
        },
        upi: {
            enabled: true,
            upiId: process.env.UPI_ID || 'vedikaayurveda@upi',
            displayName: process.env.UPI_DISPLAY_NAME || 'Vedika Ayurveda',
            qrImage: process.env.UPI_QR_IMAGE || '/images/vedika-upi-qr.jpeg',
        },
        cod: {
            enabled: process.env.ENABLE_COD !== 'false',
            maxOrderAmount: Number(process.env.COD_MAX_AMOUNT ?? 5000),
        },
        guestVerification: getGuestOtpPolicy(),
    };
};

/**
 * Lazily construct or reuse the Razorpay SDK client.
 */
export const getRazorpayClient = () => {
    const { keyId, keySecret, enabled } = getRazorpayCredentials();
    if (!enabled) {
        const err = new Error(
            'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
        );
        err.statusCode = 503;
        throw err;
    }

    const pairSignature = `${keyId}:${keySecret}`;
    if (!cachedClient || cachedKeyPair !== pairSignature) {
        cachedClient = new Razorpay({ key_id: keyId, key_secret: keySecret });
        cachedKeyPair = pairSignature;
    }
    return cachedClient;
};

/**
 * Create a Razorpay gateway order (amount automatically converted to paise).
 */
export const createGatewayOrder = async ({ amountInr, receipt, notes = {} }) => {
    const client = getRazorpayClient();
    return client.orders.create({
        amount: Math.round(amountInr * 100),
        currency: 'INR',
        receipt,
        notes,
    });
};

/**
 * Verify the Razorpay Checkout signature returned to the browser callback.
 * Uses constant-time comparison to prevent timing attacks.
 */
export const verifyCheckoutSignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
    const { keySecret, enabled } = getRazorpayCredentials();
    if (!enabled || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return false;
    }

    const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expected = crypto.createHmac('sha256', keySecret).update(payload).digest('hex');

    const a = Buffer.from(String(razorpaySignature), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
};

/**
 * Verify a Razorpay Webhook request signature against raw request bytes.
 */
export const verifyWebhookSignature = (rawBody, signature) => {
    const { webhookSecret } = getRazorpayCredentials();
    if (!webhookSecret) return { verified: false, skipped: true };
    if (!signature) return { verified: false, skipped: false };

    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    const a = Buffer.from(String(signature), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return { verified: false, skipped: false };
    return { verified: crypto.timingSafeEqual(a, b), skipped: false };
};
