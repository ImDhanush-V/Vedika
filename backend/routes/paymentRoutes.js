import express from 'express';
import {
    getPaymentConfig,
    createRazorpayOrder,
    verifyPayment,
    handlePaymentFailure,
    getOrderByToken,
    razorpayWebhook,
    createCODOrder,
    getRefundStatus,
    getPaymentTimeline
} from '../controllers/paymentController.js';
import { optionalProtect, protectOrAdmin } from '../middleware/auth.js';

// Security imports
import { paymentLimiter } from '../middleware/rateLimiter.js';
import { idempotencyMiddleware } from '../middleware/idempotency.js';
import { allowedFields } from '../middleware/validation.js';

const router = express.Router();

// =============================================================================
// PAYMENT ROUTES (All rate limited)
// =============================================================================

/**
 * @route   GET /api/payment/config
 * @desc    Get active payment gateway capabilities (Razorpay, Direct UPI, COD)
 * @access  Public
 */
router.get('/config', getPaymentConfig);

/**
 * @route   POST /api/payment/create-order
 * @desc    Create Razorpay order (guest or authenticated user)
 * @access  Public / Optional Auth
 * @security Rate limited (payment), Input validated
 */
router.post('/create-order',
    optionalProtect,
    paymentLimiter,
    idempotencyMiddleware,
    allowedFields([
        'items', 'totalAmount', 'customerName', 'customerEmail',
        'customerPhone', 'shippingAddress', 'couponCode', 'userId',
        'guestVerificationToken'
    ]),
    createRazorpayOrder
);

/**
 * @route   POST /api/payment/verify
 * @desc    Verify payment after Razorpay checkout
 * @access  Public / Optional Auth
 * @security Rate limited (payment)
 */
router.post('/verify',
    optionalProtect,
    paymentLimiter,
    allowedFields([
        'razorpay_payment_id', 'razorpay_order_id', 'razorpay_signature',
        'orderId', 'paymentToken'
    ]),
    verifyPayment
);

/**
 * @route   POST /api/payment/failure
 * @desc    Handle payment failure
 * @access  Public / Optional Auth
 * @security Rate limited (payment)
 */
router.post('/failure',
    optionalProtect,
    paymentLimiter,
    allowedFields(['orderId', 'paymentToken', 'error', 'reason']),
    handlePaymentFailure
);

/**
 * @route   GET /api/payment/order/:token
 * @desc    Get order by payment token
 * @access  Public
 */
router.get('/order/:token', getOrderByToken);

/**
 * @route   POST /api/payment/webhook
 * @desc    Razorpay webhook endpoint
 * @access  Public (authenticated via Razorpay signature)
 * @note    Raw body parser needed for signature verification
 *          DO NOT add any body parsing middleware before this
 *          The signature must be verified against the raw request body
 */
router.post('/webhook',
    express.raw({ type: 'application/json' }),
    razorpayWebhook
);

/**
 * @route   POST /api/payment/cod
 * @desc    Create Cash on Delivery order
 * @access  Private
 * @security Rate limited (payment)
 */
router.post('/cod',
    optionalProtect,
    paymentLimiter,
    allowedFields([
        'items', 'totalAmount', 'customerName', 'customerEmail',
        'customerPhone', 'shippingAddress', 'couponCode', 'userId',
        'guestVerificationToken'
    ]),
    createCODOrder
);

/**
 * @route   GET /api/payment/refund-status/:orderId
 * @desc    Get refund status for an order
 * @access  Private (User or Admin)
 */
router.get('/refund-status/:orderId', protectOrAdmin, getRefundStatus);

/**
 * @route   GET /api/payment/timeline/:orderId
 * @desc    Get payment timeline for an order (Razorpay dashboard style)
 * @access  Private (User or Admin)
 */
router.get('/timeline/:orderId', protectOrAdmin, getPaymentTimeline);

export default router;
