/**
 * UPI Payment Controller for VEDIKA
 * Handles: UPI config retrieval, server-side cart pricing, order creation with UPI,
 * UTR submission with idempotency, status checking, and admin verification/rejection.
 */
import Order from '../models/Order.js';
import { AuditLog } from '../models/EcommerceModels.js';
import { isValidId } from '../db/idUtils.js';
import { sendOrderReceivedEmail, sendOrderStatusEmail, sendAdminOrderNotification, sendGuestCheckoutOTPEmail } from '../config/email.js';
import {
    createGuestOtpChallenge,
    verifyGuestOtpChallenge,
    assertGuestVerifiedIfRequired,
} from '../modules/auth/guestVerificationService.js';
import {
    SHIPPING_CONFIG,
    calculateServerTotal,
    evaluateCoupon,
} from '../modules/pricing/pricingService.js';
import { deductOrderStock, restoreOrderStock } from '../modules/inventory/inventoryService.js';
import {
    generateOrderNumber,
    validateCheckoutCustomer,
    normalizeShippingAddress,
    recordCouponUsage,
} from '../modules/orders/orderFactory.js';

export { SHIPPING_CONFIG, calculateServerTotal };

// ── GET /api/upi/config — public ─────────────────────────────────────────────
export const getUpiConfig = (req, res) => {
    const upiId = process.env.UPI_ID || 'vedikaayurveda@upi';
    const displayName = process.env.UPI_DISPLAY_NAME || 'Vedika Ayurveda';
    const qrImage = process.env.UPI_QR_IMAGE || '/images/vedika-upi-qr.jpeg';

    res.json({
        success: true,
        upiId,
        displayName,
        qrImage,
        shippingConfig: SHIPPING_CONFIG
    });
};

// ── POST /api/upi/calculate — public ─────────────────────────────────────────
export const calculateTotal = async (req, res) => {
    try {
        const { items, couponCode } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_ITEMS', message: 'No items provided.' }
            });
        }

        const result = await calculateServerTotal(items, couponCode);
        res.json({
            success: true,
            subtotal: result.subtotal,
            shippingFee: result.shippingFee,
            discount: result.discount,
            total: result.total,
            freeShippingThreshold: SHIPPING_CONFIG.freeShippingAbove,
            appliedCoupon: result.appliedCoupon ? {
                code: result.appliedCoupon.code,
                discountType: result.appliedCoupon.discountType,
                discountValue: result.appliedCoupon.discountValue
            } : null
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            error: { code: 'CALCULATION_FAILED', message: err.message }
        });
    }
};

// ── POST /api/upi/guest/send-otp — public ────────────────────────────────────
export const sendGuestOtp = async (req, res) => {
    try {
        const { email, name } = req.body;
        const { otp, challengeToken, cleanEmail, expiresInSeconds } = createGuestOtpChallenge(email);
        await sendGuestCheckoutOTPEmail(cleanEmail, name, otp);
        res.json({
            success: true,
            message: `6-digit verification code sent to ${cleanEmail}.`,
            challengeToken,
            expiresInSeconds,
        });
    } catch (err) {
        const status = err.statusCode || 500;
        res.status(status).json({
            success: false,
            message: err.message || 'Could not send verification code.',
        });
    }
};

// ── POST /api/upi/guest/verify-otp — public ──────────────────────────────────
export const verifyGuestOtp = async (req, res) => {
    try {
        const { email, otp, challengeToken } = req.body;
        const { verificationToken, cleanEmail } = verifyGuestOtpChallenge({ email, otp, challengeToken });
        res.json({
            success: true,
            message: 'Email verified successfully.',
            email: cleanEmail,
            verificationToken,
        });
    } catch (err) {
        const status = err.statusCode || 400;
        res.status(status).json({
            success: false,
            message: err.message || 'Verification failed.',
        });
    }
};

// ── POST /api/upi/create-order — public (guest or authenticated) ──────────────
export const createUpiOrder = async (req, res) => {
    try {
        const {
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress,
            items,
            couponCode,
            userId,
            guestVerificationToken
        } = req.body;

        const normalized = validateCheckoutCustomer({ customerName, customerPhone, shippingAddress });

        assertGuestVerifiedIfRequired({
            reqUser: req.user,
            customerEmail,
            guestVerificationToken,
            paymentMethod: 'upi',
        });

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, error: { code: 'VALIDATION', message: 'Cart is empty.' } });
        }

        // Server-side pricing & stock verification
        const { validatedItems, subtotal, shippingFee, discount, total, appliedCoupon } = await calculateServerTotal(items, couponCode);

        // Reserve stock
        await deductOrderStock(validatedItems);

        const orderNumber = generateOrderNumber();
        const resolvedUserId = req.user?._id || (userId && isValidId(userId) ? userId : null);

        const order = new Order({
            userId: resolvedUserId,
            customerName: normalized.customerName,
            customerEmail: customerEmail?.trim() || '',
            customerPhone: normalized.customerPhone,
            items: validatedItems,
            totalAmount: total,
            subtotal,
            shippingFee,
            discount,
            couponCode: appliedCoupon?.code || null,
            shippingAddress: normalizeShippingAddress(shippingAddress, normalized.customerName, normalized.customerPhone),
            paymentMethod: 'upi',
            paymentStatus: 'pending',
            status: 'pending',
            orderNumber,
            stockReserved: true,
            stockDeductedAt: new Date(),
            upiPaymentStatus: 'PAYMENT_PENDING'
        });

        await order.save();

        // Update coupon usage
        await recordCouponUsage(appliedCoupon, {
            userId: resolvedUserId,
            customerEmail,
            orderId: order._id
        });

        // Generate standard UPI payment link
        const upiId = process.env.UPI_ID || 'vedikaayurveda@upi';
        const displayName = process.env.UPI_DISPLAY_NAME || 'Vedika Ayurveda';
        const upiPaymentUri = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(displayName)}&am=${total}&cu=INR&tn=${encodeURIComponent('Order ' + orderNumber)}`;

        // Send order received email (best effort)
        if (order.customerEmail) {
            try {
                await sendOrderReceivedEmail(order.customerEmail, order.customerName, order);
                order.emailsSent = order.emailsSent || {};
                order.emailsSent.orderReceived = true;
                await order.save();
            } catch (emailErr) {
                console.error('Order received email failed:', emailErr.message);
            }
        }

        res.status(201).json({
            success: true,
            order: {
                _id: order._id,
                orderNumber: order.orderNumber,
                totalAmount: order.totalAmount,
                subtotal: order.subtotal,
                shippingFee: order.shippingFee,
                discount: order.discount,
                upiPaymentStatus: order.upiPaymentStatus,
                customerName: order.customerName,
                customerEmail: order.customerEmail,
                upiPaymentUri,
                upiId,
                qrImage: process.env.UPI_QR_IMAGE || '/images/vedika-upi-qr.jpeg'
            }
        });
    } catch (err) {
        console.error('Create UPI order error:', err);
        res.status(400).json({
            success: false,
            error: { code: 'ORDER_FAILED', message: err.message || 'Failed to create order.' }
        });
    }
};

// ── POST /api/upi/submit-utr — public ────────────────────────────────────────
export const submitUtr = async (req, res) => {
    try {
        const { orderId, utr, screenshotUrl } = req.body;

        if (!orderId || !utr?.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'VALIDATION', message: 'Order reference and UTR are required.' }
            });
        }

        // Validate UTR format (12 to 22 characters alphanumeric/digits)
        const cleanUtr = utr.trim().replace(/\s/g, '');
        if (!/^[a-zA-Z0-9]{12,25}$/.test(cleanUtr)) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_UTR', message: 'Please enter a valid 12-digit UPI / UTR transaction reference number.' }
            });
        }

        let order = null;
        if (isValidId(orderId)) {
            order = await Order.findById(orderId);
        }
        if (!order) {
            order = await Order.findOne({ orderNumber: orderId });
        }

        if (!order) {
            return res.status(404).json({
                success: false,
                error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' }
            });
        }

        if (order.upiPaymentStatus === 'PAID') {
            return res.status(400).json({
                success: false,
                error: { code: 'ALREADY_PAID', message: 'This order is already verified and marked as paid.' }
            });
        }

        if (order.upiPaymentStatus === 'PAYMENT_VERIFICATION' && order.upiUtr) {
            return res.status(400).json({
                success: false,
                error: { code: 'ALREADY_SUBMITTED', message: 'A UTR has already been submitted for this order and is under review.' }
            });
        }

        // Idempotency: check if this UTR was already used for a different order
        const existingUtrOrder = await Order.findOne({
            upiUtr: cleanUtr,
            _id: { $ne: order._id }
        });

        if (existingUtrOrder) {
            return res.status(400).json({
                success: false,
                error: { code: 'DUPLICATE_UTR', message: 'This UTR has already been submitted for another order. Please check and re-enter.' }
            });
        }

        order.upiUtr = cleanUtr;
        if (screenshotUrl) order.upiScreenshotUrl = screenshotUrl;
        order.upiPaymentStatus = 'PAYMENT_VERIFICATION';
        order.upiUtrSubmittedAt = new Date();
        order.paymentStatus = 'pending';
        await order.save();

        // Notify admin by email (best-effort, does not block response)
        sendAdminOrderNotification(order).catch(err =>
            console.error('Admin notification failed silently:', err.message)
        );

        res.json({
            success: true,
            message: 'UTR submitted successfully. Your payment is being verified by our team.',
            orderNumber: order.orderNumber,
            upiPaymentStatus: order.upiPaymentStatus
        });
    } catch (err) {
        console.error('Submit UTR error:', err);
        res.status(500).json({
            success: false,
            error: { code: 'UTR_SUBMIT_FAILED', message: 'Failed to submit UTR. Please try again.' }
        });
    }
};

// ── GET /api/upi/order-status/:orderId — public ───────────────────────────────
export const getOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { phone } = req.query;

        let order = null;
        if (isValidId(orderId)) {
            order = await Order.findById(orderId).select(
                'orderNumber status paymentStatus upiPaymentStatus totalAmount subtotal shippingFee discount customerName customerEmail customerPhone shiprocket createdAt'
            );
        }
        if (!order) {
            order = await Order.findOne({ orderNumber: orderId }).select(
                'orderNumber status paymentStatus upiPaymentStatus totalAmount subtotal shippingFee discount customerName customerEmail customerPhone shiprocket createdAt'
            );
        }

        if (!order) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Order not found.' }
            });
        }

        // If phone provided, validate ownership; never leak email/phone publicly without verification
        let phoneVerified = false;
        if (phone) {
            const orderPhone = (order.customerPhone || '').replace(/\D/g, '');
            const reqPhone = String(phone).replace(/\D/g, '');
            if (!reqPhone || reqPhone.length < 10 || !orderPhone.endsWith(reqPhone.slice(-10))) {
                return res.status(403).json({
                    success: false,
                    error: { code: 'UNAUTHORIZED', message: 'Phone number does not match this order.' }
                });
            }
            phoneVerified = true;
        }

        const safeOrder = {
            _id: order._id,
            orderNumber: order.orderNumber,
            status: order.status,
            paymentStatus: order.paymentStatus,
            upiPaymentStatus: order.upiPaymentStatus,
            totalAmount: order.totalAmount,
            subtotal: order.subtotal,
            shippingFee: order.shippingFee,
            discount: order.discount,
            createdAt: order.createdAt,
            ...(phoneVerified
                ? {
                    customerName: order.customerName,
                    shiprocket: order.shiprocket,
                }
                : {}),
        };

        res.json({ success: true, order: safeOrder });
    } catch (err) {
        res.status(500).json({
            success: false,
            error: { code: 'FETCH_FAILED', message: 'Failed to fetch order status.' }
        });
    }
};

// ── POST /api/upi/coupon/validate — public ────────────────────────────────────
export const validateCoupon = async (req, res) => {
    try {
        const { code, subtotal } = req.body;

        if (!code || typeof code !== 'string') {
            return res.status(400).json({ success: false, message: 'Coupon code is required.' });
        }

        const cartSubtotal = Number(subtotal) || 0;
        const { coupon, discount, errorMessage } = await evaluateCoupon(code, cartSubtotal);

        if (!coupon) {
            const status = errorMessage === 'Invalid coupon code.' ? 404 : 400;
            return res.status(status).json({ success: false, message: errorMessage || 'Invalid coupon code.' });
        }

        res.json({
            success: true,
            coupon: {
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                discountAmount: discount,
                description: coupon.description
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error validating coupon.' });
    }
};

// ── POST /api/upi/verify — admin only ────────────────────────────────────────
export const verifyUpiPayment = async (req, res) => {
    try {
        const { orderId, adminNotes } = req.body;
        const adminUser = req.admin;

        let order = null;
        if (isValidId(orderId)) {
            order = await Order.findById(orderId);
        }
        if (!order) {
            order = await Order.findOne({ orderNumber: orderId });
        }

        if (!order) {
            return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found.' } });
        }

        const prevStatus = order.status;
        order.paymentStatus = 'paid';
        order.upiPaymentStatus = 'PAID';
        order.paymentId = order.upiUtr || order.paymentId;
        order.upiVerifiedAt = new Date();
        order.upiVerifiedBy = adminUser?.username || 'admin';
        order.status = 'confirmed';
        if (adminNotes) order.adminNotes = adminNotes;

        // Send confirmation email
        if (order.customerEmail) {
            try {
                await sendOrderStatusEmail(order.customerEmail, order.customerName, order, 'confirmed');
                order.emailsSent = order.emailsSent || {};
                order.emailsSent.orderConfirmed = true;
            } catch (emailErr) {
                console.error('Confirmation email failed:', emailErr.message);
            }
        }

        await order.save();

        // Audit log
        await AuditLog.create({
            adminUsername: adminUser?.username || 'admin',
            action: 'PAYMENT_VERIFIED',
            orderId: order._id,
            orderNumber: order.orderNumber,
            previousStatus: prevStatus,
            newStatus: 'confirmed',
            metadata: { utr: order.upiUtr, amount: order.totalAmount }
        });

        res.json({
            success: true,
            message: 'Payment verified successfully. Order is now confirmed.',
            order: {
                _id: order._id,
                orderNumber: order.orderNumber,
                status: order.status,
                paymentStatus: order.paymentStatus,
                upiPaymentStatus: order.upiPaymentStatus
            }
        });
    } catch (err) {
        console.error('Verify UPI payment error:', err);
        res.status(500).json({
            success: false,
            error: { code: 'VERIFY_FAILED', message: 'Failed to verify payment.' }
        });
    }
};

// ── POST /api/upi/reject — admin only ────────────────────────────────────────
export const rejectUpiPayment = async (req, res) => {
    try {
        const { orderId, reason } = req.body;
        const adminUser = req.admin;

        let order = null;
        if (isValidId(orderId)) {
            order = await Order.findById(orderId);
        }
        if (!order) {
            order = await Order.findOne({ orderNumber: orderId });
        }

        if (!order) {
            return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found.' } });
        }

        const prevStatus = order.status;
        order.paymentStatus = 'failed';
        order.upiPaymentStatus = 'PAYMENT_FAILED';
        order.upiRejectedAt = new Date();
        order.upiRejectedBy = adminUser?.username || 'admin';
        order.upiRejectionReason = reason || 'Payment verification failed.';
        order.status = 'cancelled';

        // Release reserved stock back to inventory
        if (order.stockReserved) {
            await restoreOrderStock(order.items);
            order.stockReserved = false;
        }

        await order.save();

        if (order.customerEmail) {
            try {
                await sendOrderStatusEmail(order.customerEmail, order.customerName, order, 'cancelled');
            } catch (emailErr) {
                console.error('Rejection email failed:', emailErr.message);
            }
        }

        // Audit log
        await AuditLog.create({
            adminUsername: adminUser?.username || 'admin',
            action: 'PAYMENT_REJECTED',
            orderId: order._id,
            orderNumber: order.orderNumber,
            previousStatus: prevStatus,
            newStatus: 'cancelled',
            metadata: { reason, utr: order.upiUtr }
        });

        res.json({
            success: true,
            message: 'Payment rejected. Order cancelled and inventory restored.',
            order: {
                _id: order._id,
                orderNumber: order.orderNumber,
                status: order.status,
                upiPaymentStatus: order.upiPaymentStatus
            }
        });
    } catch (err) {
        console.error('Reject UPI payment error:', err);
        res.status(500).json({
            success: false,
            error: { code: 'REJECT_FAILED', message: 'Failed to reject payment.' }
        });
    }
};

// ── GET /api/upi/admin/pending — admin only ───────────────────────────────────
export const getPendingVerifications = async (req, res) => {
    try {
        const { limit = 50, page = 1 } = req.query;
        const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

        const orders = await Order.find({
            upiPaymentStatus: 'PAYMENT_VERIFICATION'
        })
            .sort({ upiUtrSubmittedAt: -1 })
            .skip(skip)
            .limit(parseInt(limit, 10))
            .select('orderNumber totalAmount customerName customerEmail customerPhone upiUtr upiScreenshotUrl upiUtrSubmittedAt items createdAt');

        const total = await Order.countDocuments({ upiPaymentStatus: 'PAYMENT_VERIFICATION' });

        res.json({
            success: true,
            total,
            page: parseInt(page, 10),
            pages: Math.ceil(total / parseInt(limit, 10)),
            orders
        });
    } catch (err) {
        res.status(500).json({ success: false, error: { code: 'FETCH_FAILED', message: 'Failed to fetch pending verifications.' } });
    }
};
