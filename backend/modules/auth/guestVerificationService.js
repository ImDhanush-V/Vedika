/**
 * Micro-Module: Guest Email OTP Verification Service
 * =============================================================================
 * Single Responsibility:
 *   Verify guest shoppers (who do not log in) via a 6-digit Email OTP using
 *   stateless HMAC-SHA256 signed tokens. Requires zero extra database storage
 *   and zero paid SMS APIs (reuses existing free Gmail SMTP / Nodemailer).
 *
 * Flow:
 *   1. Guest enters email on Checkout -> `POST /api/upi/guest/send-otp`
 *   2. Backend emails 6-digit OTP and returns signed `challengeToken` (10 min TTL)
 *   3. Guest submits OTP -> `POST /api/upi/guest/verify-otp`
 *   4. Backend returns signed `verificationToken` (30 min TTL)
 *   5. Checkout sends `guestVerificationToken` with order creation
 */
import crypto from 'crypto';

const getSigningSecret = () =>
    process.env.JWT_SECRET || 'vedika-dev-fallback-secret-change-in-production';

const isPlaceholder = (val) =>
    !val || val.includes('your-') || val.includes('example.com') || val.includes('<');

/**
 * Check whether HTTP email API (Brevo / Resend) or Nodemailer SMTP credentials are configured.
 */
export const isEmailConfigured = () =>
    Boolean(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) ||
    (!isPlaceholder(process.env.EMAIL_ID) && !isPlaceholder(process.env.EMAIL_PASSWORD));

/**
 * Determine if guest email OTP verification is active and in which mode.
 * `GUEST_OTP_MODE`: 'all' | 'cod_only' (defaults to 'all' when REQUIRE_GUEST_EMAIL_OTP=true).
 */
export const getGuestOtpPolicy = () => {
    const emailConfigured = isEmailConfigured();
    const enabled = process.env.REQUIRE_GUEST_EMAIL_OTP === 'true' && emailConfigured;
    const mode = process.env.GUEST_OTP_MODE === 'cod_only' ? 'cod_only' : 'all';
    return {
        enabled,
        mode,
        emailConfigured,
    };
};

const signPayload = (payloadObj) => {
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto
        .createHmac('sha256', getSigningSecret())
        .update(payloadB64)
        .digest('base64url');
    return `${payloadB64}.${sig}`;
};

const verifySignedPayload = (token) => {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [payloadB64, sig] = token.split('.');
    if (!payloadB64 || !sig) return null;

    const expectedSig = crypto
        .createHmac('sha256', getSigningSecret())
        .update(payloadB64)
        .digest('base64url');

    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    try {
        const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        if (!parsed.exp || Date.now() > parsed.exp) return null;
        return parsed;
    } catch {
        return null;
    }
};

const hashOtp = (email, otp) =>
    crypto
        .createHmac('sha256', getSigningSecret())
        .update(`${email.toLowerCase().trim()}:${String(otp).trim()}`)
        .digest('hex');

/**
 * Create a 6-digit OTP and signed challenge token (valid 10 minutes).
 */
export const createGuestOtpChallenge = (email) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        const err = new Error('Please enter a valid email address.');
        err.statusCode = 400;
        throw err;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const exp = Date.now() + 10 * 60 * 1000;
    const challengeToken = signPayload({
        type: 'guest_otp_challenge',
        email: cleanEmail,
        otpHash: hashOtp(cleanEmail, otp),
        exp,
    });

    return { otp, challengeToken, cleanEmail, expiresInSeconds: 600 };
};

/**
 * Verify OTP against challenge token and issue a 30-minute checkout verification token.
 */
export const verifyGuestOtpChallenge = ({ email, otp, challengeToken }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    const payload = verifySignedPayload(challengeToken);
    if (!payload || payload.type !== 'guest_otp_challenge' || payload.email !== cleanEmail) {
        const err = new Error('Verification code expired or invalid. Please request a new code.');
        err.statusCode = 400;
        throw err;
    }

    const submittedHash = hashOtp(cleanEmail, cleanOtp);
    const a = Buffer.from(submittedHash, 'utf8');
    const b = Buffer.from(String(payload.otpHash || ''), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        const err = new Error('Incorrect 6-digit verification code.');
        err.statusCode = 400;
        throw err;
    }

    const verificationToken = signPayload({
        type: 'guest_email_verified',
        email: cleanEmail,
        verified: true,
        exp: Date.now() + 30 * 60 * 1000,
    });

    return { verificationToken, cleanEmail };
};

/**
 * Assert that a guest order has a valid email verification token when required by policy.
 */
export const assertGuestVerifiedIfRequired = ({ reqUser, customerEmail, guestVerificationToken, paymentMethod }) => {
    if (reqUser) return true; // Logged-in verified accounts skip guest OTP

    const policy = getGuestOtpPolicy();
    if (!policy.enabled) return true;
    if (policy.mode === 'cod_only' && paymentMethod !== 'cod') return true;

    const cleanEmail = String(customerEmail || '').trim().toLowerCase();
    if (!cleanEmail) {
        const err = new Error('Please enter and verify your email address before placing your order.');
        err.statusCode = 400;
        throw err;
    }

    const payload = verifySignedPayload(guestVerificationToken);
    if (!payload || payload.type !== 'guest_email_verified' || payload.email !== cleanEmail) {
        const err = new Error('Please verify your email with the 6-digit OTP code before continuing.');
        err.statusCode = 400;
        throw err;
    }

    return true;
};
