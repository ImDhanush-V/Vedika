/**
 * Storefront Funnel & Real-Time Admin Analytics Controller
 * =============================================================================
 * Tracks real customer actions (product views, add-to-cart, checkout starts,
 * waiting-for-payment, payment failures) in PostgreSQL `store_events` and
 * powers live founder insights inside `/Lord/dashboard`.
 */
import { query as dbQuery } from '../config/db.js';
import { isPaymentConfigured } from '../config/security.js';

const ALLOWED_EVENTS = new Set([
    'product_view',
    'add_to_cart',
    'checkout_started',
    'payment_pending',
    'payment_failed',
]);

const cleanText = (val, maxLen = 160) => {
    if (val === undefined || val === null) return null;
    const s = String(val).replace(/[<>]/g, '').trim().slice(0, maxLen);
    return s || null;
};

/**
 * @route   POST /api/analytics/event
 * @desc    Record an anonymous storefront funnel event (non-blocking)
 * @access  Public (rate-limited)
 */
export const trackStoreEvent = async (req, res) => {
    try {
        const {
            sessionId,
            eventType,
            productId,
            productName,
            quantity,
            cartValue,
            customerName,
            customerEmail,
            customerPhone,
            orderNumber,
            metadata,
        } = req.body || {};

        const cleanType = cleanText(eventType, 40);
        const cleanSession = cleanText(sessionId, 80);

        if (!cleanSession || !ALLOWED_EVENTS.has(cleanType)) {
            return res.status(400).json({ success: false, message: 'Invalid analytics event.' });
        }

        const safeQty = Math.max(1, Math.min(99, parseInt(quantity, 10) || 1));
        const safeValue = Math.max(0, Math.min(1_000_000, Number(cartValue) || 0));

        // Keep metadata compact & safe
        let safeMeta = {};
        if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
            const items = Array.isArray(metadata.items)
                ? metadata.items.slice(0, 10).map((it) => ({
                    name: cleanText(it?.name, 100) || 'Product',
                    qty: Math.max(1, Math.min(99, parseInt(it?.qty, 10) || 1)),
                    price: Math.max(0, Number(it?.price) || 0),
                }))
                : undefined;
            safeMeta = {
                ...(items ? { items } : {}),
                ...(metadata.paymentMethod ? { paymentMethod: cleanText(metadata.paymentMethod, 20) } : {}),
                ...(metadata.reason ? { reason: cleanText(metadata.reason, 180) } : {}),
                ...(metadata.source ? { source: cleanText(metadata.source, 40) } : {}),
            };
        }

        await dbQuery(
            `INSERT INTO store_events
                (session_id, event_type, product_id, product_name, quantity, cart_value,
                 customer_name, customer_email, customer_phone, order_number, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)`,
            [
                cleanSession,
                cleanType,
                cleanText(productId, 80),
                cleanText(productName, 140),
                safeQty,
                safeValue,
                cleanText(customerName, 80),
                cleanText(customerEmail, 140),
                cleanText(customerPhone, 20),
                cleanText(orderNumber, 40),
                JSON.stringify(safeMeta),
            ]
        );

        res.status(201).json({ success: true });
    } catch (err) {
        console.error('Track store event error:', err.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

/**
 * @route   GET /api/admin/funnel-analytics
 * @desc    Real PostgreSQL funnel analytics, most viewed products,
 *          abandoned carts / waiting-for-payment, and Razorpay/Shiprocket health.
 * @access  Private (Admin)
 */
export const getFunnelAnalytics = async (req, res) => {
    try {
        const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const [
            eventsRes,
            ordersRes,
            pendingOrdersRes,
            gatewayOrdersRes,
        ] = await Promise.all([
            dbQuery(
                `SELECT session_id, event_type, product_id, product_name, quantity,
                        cart_value::float AS cart_value, customer_name, customer_email,
                        customer_phone, order_number, metadata, created_at
                 FROM store_events
                 WHERE created_at >= $1
                 ORDER BY created_at DESC
                 LIMIT 2500`,
                [since30d]
            ),
            dbQuery(
                `SELECT id, order_number, customer_name, customer_email, customer_phone,
                        items, total_amount::float AS total_amount, payment_method,
                        payment_status, upi_payment_status, status, shiprocket,
                        razorpay_payment_id, coupon_code, created_at
                 FROM orders
                 ORDER BY created_at DESC
                 LIMIT 500`
            ),
            dbQuery(
                `SELECT id, order_number, customer_name, customer_email, customer_phone,
                        items, total_amount::float AS total_amount, payment_method,
                        payment_status, upi_payment_status, status, created_at
                 FROM orders
                 WHERE payment_status = 'pending'
                   AND status NOT IN ('cancelled', 'refunded')
                 ORDER BY created_at DESC
                 LIMIT 50`
            ),
            dbQuery(
                `SELECT
                    COUNT(*) FILTER (WHERE payment_method = 'razorpay' AND payment_status = 'paid')::int AS rz_paid,
                    COUNT(*) FILTER (WHERE payment_method = 'razorpay' AND payment_status = 'pending')::int AS rz_pending,
                    COUNT(*) FILTER (WHERE payment_method = 'cod')::int AS cod_total,
                    COUNT(*) FILTER (WHERE payment_status = 'paid')::int AS total_paid,
                    COUNT(*) FILTER (WHERE created_at >= $1 AND payment_status = 'paid')::int AS paid_30d
                 FROM orders`,
                [since30d]
            ),
        ]);

        const events = eventsRes.rows || [];
        const allOrders = ordersRes.rows || [];

        // Build product view & add-to-cart leaderboard (real DB data)
        const productMap = new Map();
        const sessions = new Map();
        const paidEmails = new Set();
        const paidPhones = new Set();
        const paidOrderNumbers = new Set();

        for (const o of allOrders) {
            if (o.payment_status === 'paid') {
                if (o.order_number) paidOrderNumbers.add(String(o.order_number));
                if (o.customer_email) paidEmails.add(String(o.customer_email).trim().toLowerCase());
                const digits = String(o.customer_phone || '').replace(/\D/g, '');
                if (digits.length >= 10) paidPhones.add(digits.slice(-10));
            }
        }

        let productViews = 0;
        let addToCarts = 0;
        let checkoutsStarted = 0;
        let viewsToday = 0;
        let cartsToday = 0;

        for (const ev of events) {
            const evTime = new Date(ev.created_at).getTime();
            const isToday = evTime >= startOfToday.getTime();

            if (ev.event_type === 'product_view') {
                productViews += 1;
                if (isToday) viewsToday += 1;
            } else if (ev.event_type === 'add_to_cart') {
                addToCarts += 1;
                if (isToday) cartsToday += 1;
            } else if (ev.event_type === 'checkout_started') {
                checkoutsStarted += 1;
            }

            if (ev.product_name && (ev.event_type === 'product_view' || ev.event_type === 'add_to_cart')) {
                const key = ev.product_name.trim();
                const entry = productMap.get(key) || {
                    productId: ev.product_id || key,
                    productName: key,
                    views: 0,
                    addToCarts: 0,
                    lastSeenAt: ev.created_at,
                };
                if (ev.event_type === 'product_view') entry.views += 1;
                if (ev.event_type === 'add_to_cart') entry.addToCarts += 1;
                if (new Date(ev.created_at) > new Date(entry.lastSeenAt)) {
                    entry.lastSeenAt = ev.created_at;
                }
                productMap.set(key, entry);
            }

            // Aggregate per-session funnel (events arrive newest-first)
            const s = sessions.get(ev.session_id) || {
                sessionId: ev.session_id,
                stage: 'browsing',
                lastActivityAt: ev.created_at,
                firstActivityAt: ev.created_at,
                customerName: null,
                customerEmail: null,
                customerPhone: null,
                cartValue: 0,
                items: [],
                itemSet: new Set(),
                orderNumber: null,
                hasCart: false,
                hasCheckout: false,
                hasPaymentPending: false,
            };

            if (new Date(ev.created_at) < new Date(s.firstActivityAt)) {
                s.firstActivityAt = ev.created_at;
            }
            if (!s.customerName && ev.customer_name) s.customerName = ev.customer_name;
            if (!s.customerEmail && ev.customer_email) s.customerEmail = ev.customer_email;
            if (!s.customerPhone && ev.customer_phone) s.customerPhone = ev.customer_phone;
            if (!s.orderNumber && ev.order_number) s.orderNumber = ev.order_number;
            if (ev.cart_value > s.cartValue) s.cartValue = ev.cart_value;

            if (ev.event_type === 'add_to_cart') {
                s.hasCart = true;
                if (ev.product_name && !s.itemSet.has(ev.product_name)) {
                    s.itemSet.add(ev.product_name);
                    s.items.push({
                        name: ev.product_name,
                        qty: ev.quantity || 1,
                        price: ev.cart_value || 0,
                    });
                }
            }
            if (ev.event_type === 'checkout_started' || ev.event_type === 'payment_failed') {
                s.hasCheckout = true;
                if (Array.isArray(ev.metadata?.items) && ev.metadata.items.length > 0 && s.items.length === 0) {
                    s.items = ev.metadata.items;
                    ev.metadata.items.forEach((it) => s.itemSet.add(it.name));
                }
            }
            if (ev.event_type === 'payment_pending') {
                s.hasPaymentPending = true;
            }

            sessions.set(ev.session_id, s);
        }

        const mostViewed = Array.from(productMap.values())
            .map((p) => ({
                ...p,
                conversionRate: p.views > 0 ? Math.min(100, Math.round((p.addToCarts / p.views) * 100)) : 0,
            }))
            .sort((a, b) => b.views - a.views || b.addToCarts - a.addToCarts)
            .slice(0, 8);

        // Live abandoned carts & waiting-for-payment shoppers (sessions NOT yet paid)
        const abandonedSessions = [];
        for (const s of sessions.values()) {
            if (!s.hasCart && !s.hasCheckout && !s.hasPaymentPending) continue;
            const em = (s.customerEmail || '').trim().toLowerCase();
            const ph = String(s.customerPhone || '').replace(/\D/g, '').slice(-10);
            const alreadyPaid =
                (s.orderNumber && paidOrderNumbers.has(String(s.orderNumber))) ||
                (em && paidEmails.has(em)) ||
                (ph.length === 10 && paidPhones.has(ph));

            if (alreadyPaid) continue;

            abandonedSessions.push({
                id: `sess-${s.sessionId.slice(0, 12)}`,
                source: 'session',
                status: s.hasPaymentPending
                    ? 'waiting_payment'
                    : s.hasCheckout
                        ? 'checkout_started'
                        : 'in_cart',
                customerName: s.customerName || 'Guest Shopper',
                customerEmail: s.customerEmail || '',
                customerPhone: s.customerPhone || '',
                cartValue: s.cartValue || 0,
                items: s.items,
                orderNumber: s.orderNumber,
                lastActivityAt: s.lastActivityAt,
            });
        }

        // Also include real pending DB orders (initiated payment / awaiting Razorpay / UPI verification)
        const waitingOrders = (pendingOrdersRes.rows || []).map((o) => ({
            id: `ord-${o.id}`,
            source: 'order',
            status: o.upi_payment_status === 'PAYMENT_VERIFICATION' ? 'utr_review' : 'waiting_payment',
            customerName: o.customer_name || 'Customer',
            customerEmail: o.customer_email || '',
            customerPhone: o.customer_phone || '',
            cartValue: Number(o.total_amount) || 0,
            paymentMethod: o.payment_method,
            items: (o.items || []).map((it) => ({
                name: it.productName || 'Product',
                qty: Number(it.quantity) || 1,
                price: Number(it.price) || 0,
            })),
            orderNumber: o.order_number,
            lastActivityAt: o.created_at,
        }));

        // Combine & sort newest first (deduplicating order numbers)
        const orderNoSet = new Set(waitingOrders.map((w) => w.orderNumber).filter(Boolean));
        const activeCartsAndCheckouts = [
            ...waitingOrders,
            ...abandonedSessions.filter((s) => !s.orderNumber || !orderNoSet.has(s.orderNumber)),
        ]
            .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())
            .slice(0, 30);

        // Daily funnel chart (last 7 days)
        const dayMap = new Map();
        for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
            const key = d.toISOString().split('T')[0];
            dayMap.set(key, {
                date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                views: 0,
                carts: 0,
                orders: 0,
            });
        }
        for (const ev of events) {
            if (new Date(ev.created_at) < since7d) continue;
            const key = new Date(ev.created_at).toISOString().split('T')[0];
            const bucket = dayMap.get(key);
            if (!bucket) continue;
            if (ev.event_type === 'product_view') bucket.views += 1;
            if (ev.event_type === 'add_to_cart') bucket.carts += 1;
        }
        for (const o of allOrders) {
            if (o.payment_status !== 'paid' || new Date(o.created_at) < since7d) continue;
            const key = new Date(o.created_at).toISOString().split('T')[0];
            const bucket = dayMap.get(key);
            if (bucket) bucket.orders += 1;
        }

        // Shiprocket stats from real orders
        let shipmentsCreated = 0;
        let inTransit = 0;
        let delivered = 0;
        for (const o of allOrders) {
            const sr = o.shiprocket || {};
            if (sr.awbCode || sr.orderId) shipmentsCreated += 1;
            const st = String(sr.shipmentStatus || o.status || '').toLowerCase();
            if (st === 'in_transit' || st === 'shipped' || st === 'pickup_scheduled' || st === 'awb_assigned') {
                inTransit += 1;
            }
            if (st === 'delivered') delivered += 1;
        }

        const gw = gatewayOrdersRes.rows[0] || {};
        const paid30d = Number(gw.paid_30d) || 0;

        res.json({
            success: true,
            summary: {
                productViews,
                addToCarts,
                checkoutsStarted,
                paidOrders30d: paid30d,
                waitingPaymentCount: waitingOrders.length,
                abandonedCartsCount: activeCartsAndCheckouts.length,
                viewsToday,
                cartsToday,
                viewToCartRate: productViews > 0 ? Math.min(100, Math.round((addToCarts / productViews) * 100)) : 0,
                cartToOrderRate: addToCarts > 0 ? Math.min(100, Math.round((paid30d / addToCarts) * 100)) : 0,
            },
            mostViewed,
            activeCartsAndCheckouts,
            dailyTrend: Array.from(dayMap.values()),
            integrations: {
                razorpay: {
                    configured: isPaymentConfigured(),
                    mode: String(process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_live_') ? 'live' : 'test',
                    webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
                    paidOrders: Number(gw.rz_paid) || 0,
                    pendingOrders: Number(gw.rz_pending) || 0,
                },
                shiprocket: {
                    configured: Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD),
                    webhookConfigured: Boolean(process.env.SHIPROCKET_WEBHOOK_TOKEN),
                    shipmentsCreated,
                    inTransit,
                    delivered,
                },
                email: {
                    configured: Boolean(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY || (process.env.EMAIL_ID && process.env.EMAIL_PASSWORD)),
                    provider: process.env.BREVO_API_KEY ? 'Brevo API' : process.env.RESEND_API_KEY ? 'Resend API' : 'SMTP',
                },
            },
        });
    } catch (err) {
        console.error('Funnel analytics error:', err);
        res.status(500).json({ success: false, message: 'Unable to load storefront analytics.' });
    }
};
