/**
 * End-to-End PostgreSQL + Express + Security Integration Test Suite
 * Runs `backend/db/schema.sql`, `seedDatabase()`, and full HTTP flows against
 * an in-memory PostgreSQL engine (`pg-mem`) via `pg` adapter.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import { newDb } from 'pg-mem';
import nodemailer from 'nodemailer';

// Test environment variables
process.env.JWT_SECRET = 'vedika_postgres_e2e_test_secret_64_characters_long_2026_secure';
process.env.EMAIL_ID = 'store@vedika.test';
process.env.EMAIL_PASSWORD = 'abcd efgh ijkl mnop';
process.env.ADMIN_USERNAME = 'admin';
process.env.ADMIN_PASSWORD = 'Vedika@Admin2026';
process.env.ADMIN_EMAIL = 'owner@vedika.test';
process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
process.env.REQUIRE_GUEST_EMAIL_OTP = 'true';
process.env.GUEST_OTP_MODE = 'all';
process.env.SHIPROCKET_WEBHOOK_TOKEN = 'sr_test_token_123';

// 1. Boot pg-mem PostgreSQL instance and register pgcrypto gen_random_uuid()
const mem = newDb({ autoCreateForeignKeyIndices: true });
mem.registerExtension('pgcrypto', () => {});
mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: mem.public.getType('uuid'),
    impure: true,
    implementation: () => crypto.randomUUID(),
});

const { Pool: MemPool } = mem.adapters.createPg();
const memPool = new MemPool();

const { setPool, ensureSchema, closeDB, normalizeDatabaseUrl } = await import('../config/db.js');
assert.equal(
    normalizeDatabaseUrl('"postgresql://u:p@ep-test.neon.tech/neondb?sslmode=require"'),
    'postgresql://u:p@ep-test.neon.tech/neondb?sslmode=require',
    'normalizeDatabaseUrl should strip surrounding double quotes'
);
assert.equal(
    normalizeDatabaseUrl("psql 'postgresql://u:p@ep-test.neon.tech/neondb'"),
    'postgresql://u:p@ep-test.neon.tech/neondb',
    'normalizeDatabaseUrl should strip psql prefix and single quotes'
);
setPool(memPool);
await ensureSchema();

// Stub Nodemailer so emails are captured & inspected without network
const sentMails = [];
nodemailer.createTransport = () => ({
    sendMail: async (opts) => {
        sentMails.push(opts);
        return { messageId: `msg-${sentMails.length}` };
    },
});

const { seedDatabase } = await import('../seedProducts.js');
await seedDatabase();

// Mount full Express app routes
const { default: helmet } = await import('helmet');
const { createCsrfProtection } = await import('../middleware/csrf.js');
const { globalSanitizer } = await import('../middleware/validation.js');
const productRoutes = (await import('../routes/productRoutes.js')).default;
const userRoutes = (await import('../routes/userRoutes.js')).default;
const orderRoutes = (await import('../routes/orderRoutes.js')).default;
const upiRoutes = (await import('../routes/upiRoutes.js')).default;
const paymentRoutes = (await import('../routes/paymentRoutes.js')).default;
const reviewRoutes = (await import('../routes/reviewRoutes.js')).default;
const adminRoutes = (await import('../routes/adminRoutes.js')).default;
const shiprocketRoutes = (await import('../routes/shiprocketRoutes.js')).default;
const shiprocketWebhookRoutes = (await import('../routes/shiprocketWebhookRoutes.js')).default;
const ecommerceRoutes = (await import('../routes/ecommerceRoutes.js')).default;
const contactRoutes = (await import('../routes/contactRoutes.js')).default;

const app = express();
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'none'"],
            formAction: ["'none'"],
            upgradeInsecureRequests: [],
        },
    },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
}));
app.use(express.json({
    limit: '15kb',
    verify: (req, res, buf) => {
        if (req.originalUrl?.startsWith('/api/payment/webhook')) req.rawBody = buf;
    },
}));
app.use(globalSanitizer);
app.use(createCsrfProtection(['https://vedikaayurveda.in', 'https://www.vedikaayurveda.in', 'https://vedika.skinn.workers.dev']));
app.get('/api/health', (req, res) => res.json({ status: 'OK' }));
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/upi', upiRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shiprocket', shiprocketRoutes);
app.use('/api/shipping-webhook', shiprocketWebhookRoutes);
app.use('/api/ecommerce', ecommerceRoutes);
app.use('/api/contact', contactRoutes);

const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const base = `http://127.0.0.1:${server.address().port}`;

const jsonFetch = async (path, opts = {}) => {
    const res = await fetch(`${base}${path}`, {
        ...opts,
        headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
};

try {
    // ── 1. Seeded Products & Lookup by UUID and Legacy ID ────────────────────
    const list = await jsonFetch('/api/products');
    assert.equal(list.status, 200);
    assert.equal(list.body.products.length, 5, '5 Vedika products seeded in PostgreSQL');

    const byLegacy = await jsonFetch('/api/products/1');
    assert.equal(byLegacy.status, 200);
    assert.equal(byLegacy.body.name, 'Vedika Hair Oil');
    const productUuid = byLegacy.body._id;
    assert.match(productUuid, /^[0-9a-f-]{36}$/i);

    const byUuid = await jsonFetch(`/api/products/${productUuid}`);
    assert.equal(byUuid.status, 200);
    assert.equal(byUuid.body.legacyId, 1);

    // ── 2. User Signup, Login, Address, and Cart ─────────────────────────────
    const signup = await jsonFetch('/api/users/signup', {
        method: 'POST',
        body: JSON.stringify({ name: 'Aarav Mehta', email: 'aarav@example.com', password: 'Aarav!9876' }),
    });
    assert.equal(signup.status, 201);
    const userToken = signup.body.token;
    assert.ok(userToken);

    const addCart = await jsonFetch('/api/users/cart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({ productId: 1, quantity: 2 }),
    });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.body.cart.length, 1);
    assert.equal(addCart.body.cart[0].quantity, 2);

    const addAddr = await jsonFetch('/api/users/addresses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({
            name: 'Aarav Mehta',
            phone: '9876543210',
            street: '42 Indiranagar',
            city: 'Bengaluru',
            state: 'Karnataka',
            zipCode: '560038',
            isDefault: true,
        }),
    });
    assert.equal(addAddr.status, 201);
    assert.equal(addAddr.body.addresses.length, 1);

    // ── 3. Admin Login ───────────────────────────────────────────────────────
    const adminLogin = await jsonFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_PASSWORD }),
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;

    // ── 4. Guest Email OTP + Direct UPI Checkout + UTR + Admin Verify ────────
    const blockedGuest = await jsonFetch('/api/upi/create-order', {
        method: 'POST',
        body: JSON.stringify({
            customerName: 'Guest Riya',
            customerEmail: 'riya@example.com',
            customerPhone: '9811122233',
            shippingAddress: { pincode: '560001', street: '10 MG Rd', city: 'Bengaluru', state: 'Karnataka' },
            items: [{ productId: 1, quantity: 2 }],
        }),
    });
    assert.equal(blockedGuest.status, 400, 'Guest without OTP must be rejected');

    const otpReq = await jsonFetch('/api/upi/guest/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: 'riya@example.com', name: 'Guest Riya' }),
    });
    assert.equal(otpReq.status, 200);
    const otpMail = sentMails[sentMails.length - 1];
    const otpMatch = otpMail.subject.match(/(\d{6})/);
    assert.ok(otpMatch, 'OTP email sent');

    const otpVer = await jsonFetch('/api/upi/guest/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: 'riya@example.com', otp: otpMatch[1], challengeToken: otpReq.body.challengeToken }),
    });
    assert.equal(otpVer.status, 200);

    const upiOrder = await jsonFetch('/api/upi/create-order', {
        method: 'POST',
        body: JSON.stringify({
            customerName: 'Guest Riya',
            customerEmail: 'riya@example.com',
            customerPhone: '9811122233',
            shippingAddress: { pincode: '560001', street: '10 MG Rd', city: 'Bengaluru', state: 'Karnataka' },
            items: [{ productId: 1, quantity: 2 }],
            couponCode: 'VEDIKA10',
            guestVerificationToken: otpVer.body.verificationToken,
        }),
    });
    assert.equal(upiOrder.status, 201);
    assert.match(upiOrder.body.order.orderNumber, /^VD-\d{8}-\d{4}$/);
    // 2 * 499 = 998; 10% VEDIKA10 = 100 discount => 898
    assert.equal(upiOrder.body.order.totalAmount, 898);
    // Ensure NO premature "Order Received" email is sent before UPI payment is verified
    assert.equal(
        sentMails.filter((m) => m.to === 'riya@example.com' && /Order Received/i.test(m.subject)).length,
        0,
        'No Order Received email should go out before UPI payment succeeds'
    );

    const prodAfterUpi = await jsonFetch('/api/products/1');
    assert.equal(prodAfterUpi.body.stock, 98, 'Stock deducted from 100 to 98 in PostgreSQL');

    const submitUtr = await jsonFetch('/api/upi/submit-utr', {
        method: 'POST',
        body: JSON.stringify({ orderId: upiOrder.body.order.orderNumber, utr: '423456789012' }),
    });
    assert.equal(submitUtr.status, 200);
    assert.ok(sentMails.some((m) => m.to === 'owner@vedika.test' && m.subject.includes('423456789012')), 'Owner notified of UTR');

    const verifyUpi = await jsonFetch('/api/upi/admin/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ orderId: upiOrder.body.order.orderNumber }),
    });
    assert.equal(verifyUpi.status, 200);
    assert.equal(verifyUpi.body.order.status, 'confirmed');
    const confirmedMail = sentMails.find((m) => m.to === 'riya@example.com' && /Order Confirmed/i.test(m.subject));
    assert.ok(confirmedMail, 'Confirmed email must be sent once payment is verified');
    assert.ok(confirmedMail.html.includes('/images/vedika-logo-dark.jpg'), 'Email header must include VEDIKA logo');
    assert.ok(/vedika ayurveda/i.test(confirmedMail.html), 'Email header must include shop name');
    assert.ok(confirmedMail.html.includes('1000078466.jpg'), 'Confirmed email must include real product image thumbnail');
    assert.ok(confirmedMail.html.includes(upiOrder.body.order.orderNumber), 'Confirmed email must include order number');

    // 1-tap HMAC quick-action link embedded in owner alert email
    const ownerAlert = sentMails.find((m) => m.to === 'owner@vedika.test' && m.subject.includes('423456789012'));
    assert.ok(ownerAlert && ownerAlert.html.includes('/api/upi/quick-action?token='), 'Owner email must include 1-tap quick-action links');
    const badQuick = await fetch(`${base}/api/upi/quick-action?token=tampered.token`);
    assert.equal(badQuick.status, 400, 'Tampered quick-action link must be rejected');
    const tokenMatch = ownerAlert.html.match(/\/api\/upi\/quick-action\?token=([^"&]+)/);
    assert.ok(tokenMatch, 'Must extract quick-action token');
    const validQuick = await fetch(`${base}/api/upi/quick-action?token=${tokenMatch[1]}`);
    assert.equal(validQuick.status, 200, 'Valid quick-action link must respond 200 idempotently');
    assert.equal(verifyUpi.body.order.paymentStatus, 'paid');

    // Coupon reuse guard: same customer cannot reuse VEDIKA10 on a second order
    const reuseCoupon = await jsonFetch('/api/payment/cod', {
        method: 'POST',
        body: JSON.stringify({
            customerName: 'Guest Riya',
            customerEmail: 'riya@example.com',
            customerPhone: '9811122233',
            shippingAddress: { pincode: '560001', street: '10 MG Rd', city: 'Bengaluru', state: 'Karnataka' },
            items: [{ productId: 1, quantity: 2 }],
            couponCode: 'VEDIKA10',
            guestVerificationToken: otpVer.body.verificationToken,
        }),
    });
    assert.equal(reuseCoupon.status, 400, 'Same customer must be blocked from reusing a 1-use coupon');

    // ── 5. COD Order + User Cancel + Stock Restoration ───────────────────────
    const codOrder = await jsonFetch('/api/payment/cod', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({
            customerName: 'Aarav Mehta',
            customerEmail: 'aarav@example.com',
            customerPhone: '9876543210',
            shippingAddress: { pincode: '560038', street: '42 Indiranagar', city: 'Bengaluru', state: 'Karnataka' },
            items: [{ productId: 1, quantity: 3 }],
        }),
    });
    assert.equal(codOrder.status, 201);
    assert.equal(codOrder.body.order.paymentMethod, 'cod');

    const prodAfterCod = await jsonFetch('/api/products/1');
    assert.equal(prodAfterCod.body.stock, 95, 'Stock deducted to 95');

    const cancelCod = await jsonFetch(`/api/orders/${codOrder.body.orderId}/cancel`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(cancelCod.status, 200);

    const prodAfterCancel = await jsonFetch('/api/products/1');
    assert.equal(prodAfterCancel.body.stock, 98, 'Stock restored to 98 on cancellation');

    // ── 6. Guest Order Tracking PII Protection ───────────────────────────────
    const trackNoContact = await jsonFetch('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber: upiOrder.body.order.orderNumber }),
    });
    assert.equal(trackNoContact.status, 200);
    assert.equal(trackNoContact.body.order.shippingAddress, undefined);

    const trackWithPhone = await jsonFetch('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber: upiOrder.body.order.orderNumber, contact: '9811122233' }),
    });
    assert.equal(trackWithPhone.status, 200);
    assert.equal(trackWithPhone.body.order.shippingAddress.street, '10 MG Rd');

    // ── 7. Product Reviews & SQL Rating Recalculation ────────────────────────
    const createRev = await jsonFetch(`/api/reviews/product/${productUuid}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({ rating: 5, title: 'Pure & effective', comment: 'Loved the aroma and shine!' }),
    });
    assert.equal(createRev.status, 201);

    const getRevs = await jsonFetch('/api/reviews/product/1');
    assert.equal(getRevs.status, 200);
    assert.equal(getRevs.body.totalReviews, 1);
    assert.equal(getRevs.body.averageRating, 5);

    // ── 8. Shiprocket Pincode Check & Security Assertions ────────────────────
    const pinCheck = await jsonFetch('/api/shiprocket/serviceability/560001');
    assert.equal(pinCheck.status, 200);
    assert.equal(pinCheck.body.serviceable, true);

    const idorAttempt = await jsonFetch(`/api/orders/${upiOrder.body.order._id}`, {
        headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(idorAttempt.status, 403, 'User cannot view another order');

    const whLeak = await jsonFetch('/api/shipping-webhook/webhook-config');
    assert.equal(whLeak.status, 401, 'Webhook config requires admin token');

    const legacyCreate = await jsonFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ totalAmount: 1, paymentStatus: 'paid', items: [] }),
    });
    assert.equal(legacyCreate.status, 401, 'Legacy order creation blocked publicly');

    // ── 9. Admin Analytics & Order Stats (PostgreSQL SQL Queries) ────────────
    const adminStats = await jsonFetch('/api/orders/stats/summary', {
        headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.body.totalRevenue, 898);

    const productStats = await jsonFetch('/api/products/stats/summary', {
        headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(productStats.status, 200);
    assert.equal(productStats.body.totalProducts, 5);

    const analyticsRes = await jsonFetch('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.body.revenue.total, 898);
    assert.equal(analyticsRes.body.products.total, 5);

    // ── 10. Signup with REQUIRE_EMAIL_VERIFICATION=true (TIMESTAMPTZ Date) ─
    process.env.REQUIRE_EMAIL_VERIFICATION = 'true';
    const verifiedSignup = await jsonFetch('/api/users/signup', {
        method: 'POST',
        body: JSON.stringify({
            name: 'Meera Verify',
            email: 'meera.verify@example.com',
            password: 'M33r@V3dik4#92',
        }),
    });
    process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
    assert.equal(verifiedSignup.status, 201, `Expected 201, got ${verifiedSignup.status}: ${JSON.stringify(verifiedSignup.body)}`);
    assert.equal(verifiedSignup.body.requiresVerification, true);

    // ── 11. Admin Email Login & Modern Vedika Product CRUD ───────────────────
    const adminEmailLogin = await jsonFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: 'owner@vedika.test', password: process.env.ADMIN_PASSWORD }),
    });
    assert.equal(adminEmailLogin.status, 200, `Admin email login failed: ${JSON.stringify(adminEmailLogin.body)}`);
    assert.ok(adminEmailLogin.body.token);

    const newProd = await jsonFetch('/api/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminEmailLogin.body.token}` },
        body: JSON.stringify({
            name: 'Vedika Hibiscus Hair Mask',
            category: 'Hair Care',
            price: 549,
            stock: 40,
            image: '/images/1000078466.jpg',
            description: 'Deep conditioning Ayurvedic hibiscus hair mask for silky strong hair.',
            colors: [],
        }),
    });
    assert.equal(newProd.status, 201, `Vedika product create failed: ${JSON.stringify(newProd.body)}`);
    assert.equal(newProd.body.price, 549);

    const updatedProd = await jsonFetch(`/api/products/${newProd.body._id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminEmailLogin.body.token}` },
        body: JSON.stringify({ price: 499, stock: 35 }),
    });
    assert.equal(updatedProd.status, 200);
    assert.equal(updatedProd.body.price, 499);

    const deletedProd = await jsonFetch(`/api/products/${newProd.body._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminEmailLogin.body.token}` },
    });
    assert.equal(deletedProd.status, 200);

    // ── 12. Security Hardening: Privilege Escalation, Unsigned Webhook, Idempotency ─
    const jwtMod = (await import('jsonwebtoken')).default;
    const customerToken = jwtMod.sign({ id: '00000000-0000-0000-0000-000000000001' }, process.env.JWT_SECRET);
    const privEsc = await jsonFetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(privEsc.status, 403, 'Customer JWT must be rejected on admin endpoints');

    const staffToken = jwtMod.sign(
        { id: '00000000-0000-0000-0000-000000000002', role: 'staff', permissions: { manageSettings: false } },
        process.env.JWT_SECRET
    );
    const rbacDeny = await jsonFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({ siteName: 'Hacked' }),
    });
    assert.equal(rbacDeny.status, 403, 'RBAC must block staff without manageSettings permission');

    const unsignedWh = await jsonFetch('/api/payment/webhook', {
        method: 'POST',
        body: JSON.stringify({ event: 'payment.captured', payload: {} }),
    });
    assert.equal(unsignedWh.status, 401, 'Unsigned Razorpay webhook must fail closed with 401');

    // Idempotency-Key deduplication on UPI order creation
    const idemOtp = await jsonFetch('/api/upi/guest/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: 'idem@example.com', name: 'Idem Buyer' }),
    });
    const idemOtpCode = sentMails[sentMails.length - 1].subject.match(/(\d{6})/)[1];
    const idemVer = await jsonFetch('/api/upi/guest/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: 'idem@example.com', otp: idemOtpCode, challengeToken: idemOtp.body.challengeToken }),
    });
    const idemKey = 'idem_test_order_key_2026';
    const idemPayload = {
        customerName: 'Idem Buyer',
        customerEmail: 'idem@example.com',
        customerPhone: '9822233344',
        shippingAddress: { pincode: '560001', street: '1 Test St', city: 'Bengaluru', state: 'Karnataka' },
        items: [{ productId: 1, quantity: 1 }],
        guestVerificationToken: idemVer.body.verificationToken,
    };
    const firstIdem = await jsonFetch('/api/upi/create-order', {
        method: 'POST',
        headers: { 'Idempotency-Key': idemKey },
        body: JSON.stringify(idemPayload),
    });
    const secondIdem = await jsonFetch('/api/upi/create-order', {
        method: 'POST',
        headers: { 'Idempotency-Key': idemKey },
        body: JSON.stringify(idemPayload),
    });
    assert.equal(firstIdem.status, 201);
    assert.equal(secondIdem.status, 201);
    assert.equal(firstIdem.body.order.orderNumber, secondIdem.body.order.orderNumber, 'Idempotency-Key must replay original order');

    // Circuit Breaker & Queue unit checks
    const { getCircuitBreaker } = await import('../modules/resilience/circuitBreaker.js');
    const cb = getCircuitBreaker('test-cb', { failureThreshold: 2, resetTimeoutMs: 5000 });
    await assert.rejects(() => cb.execute(async () => { throw new Error('boom1'); }));
    await assert.rejects(() => cb.execute(async () => { throw new Error('boom2'); }));
    assert.equal(cb.snapshot().state, 'OPEN', 'Circuit breaker must open after threshold failures');

    const { enqueueJob, getQueueStats } = await import('../modules/queue/jobQueue.js');
    let ran = false;
    enqueueJob('unit-test-job', async () => { ran = true; });
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(ran, true, 'Background job queue must execute enqueued job');
    assert.ok(getQueueStats().completed >= 1);

    // 13. Security headers (CSP + HSTS preload), CSRF cookie guard & single-use reset tokens
    const secHealth = await fetch(`${base}/api/health`);
    assert.ok(secHealth.headers.get('content-security-policy'), 'CSP header must be present');
    assert.ok(
        (secHealth.headers.get('strict-transport-security') || '').includes('preload'),
        'HSTS header with preload must be present'
    );

    const csrfBlocked = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Cookie: `vedika_user_token=fake-cookie-token`,
            Origin: 'https://evil-attacker.example',
        },
        body: JSON.stringify({}),
    });
    assert.equal(csrfBlocked.status, 403, 'Cross-origin cookie POST must be blocked by CSRF protection');

    // Atomic single-use password reset token test (hashed in DB, consumed on first use)
    const { default: cryptoMod } = await import('crypto');
    const { default: UserModel } = await import('../models/User.js');
    const rawReset = cryptoMod.randomBytes(32).toString('hex');
    const hashReset = cryptoMod.createHash('sha256').update(rawReset).digest('hex');
    await UserModel.findByIdAndUpdate(signup.body.user._id || signup.body.user.id, {
        resetPasswordToken: hashReset,
        resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000),
    });
    const reset1 = await jsonFetch(`/api/users/reset-password/${rawReset}`, {
        method: 'POST',
        body: JSON.stringify({ password: 'NewStrong@Pass2026!' }),
    });
    assert.equal(reset1.status, 200, 'First use of valid reset token must succeed');
    const reset2 = await jsonFetch(`/api/users/reset-password/${rawReset}`, {
        method: 'POST',
        body: JSON.stringify({ password: 'AnotherStrong@Pass2027!' }),
    });
    assert.equal(reset2.status, 400, 'Replayed reset token must be rejected as already used');

    console.log('ALL POSTGRESQL E2E & SECURITY TESTS PASSED!');
} finally {
    server.close();
    await closeDB();
}
