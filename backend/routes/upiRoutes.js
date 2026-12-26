import express from 'express';
import {
    getUpiConfig,
    calculateTotal,
    sendGuestOtp,
    verifyGuestOtp,
    createUpiOrder,
    submitUtr,
    getOrderStatus,
    validateCoupon,
    verifyUpiPayment,
    rejectUpiPayment,
    quickActionUpi,
    getPendingVerifications
} from '../controllers/upiController.js';
import { authMiddleware, optionalProtect } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { idempotencyMiddleware } from '../middleware/idempotency.js';
import { emailLimiter, paymentLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// ── Public UPI payment & guest verification routes ───────────────────────────
router.get('/config', getUpiConfig);
router.post('/calculate', calculateTotal);
router.post('/guest/send-otp', emailLimiter, sendGuestOtp);
router.post('/guest/verify-otp', verifyGuestOtp);
router.post('/create-order', optionalProtect, paymentLimiter, idempotencyMiddleware, createUpiOrder);
router.post('/submit-utr', paymentLimiter, idempotencyMiddleware, submitUtr);
router.get('/order-status/:orderId', getOrderStatus);
router.post('/coupon/validate', validateCoupon);

// ── Admin 1-tap signed email approval link (HMAC protected, 72h TTL) ─────────
router.get('/quick-action', quickActionUpi);

// ── Admin verification routes (protected) ────────────────────────────────────
router.get('/admin/pending', authMiddleware, requirePermission('manageOrders'), getPendingVerifications);
router.post('/admin/verify', authMiddleware, requirePermission('manageOrders'), verifyUpiPayment);
router.post('/admin/reject', authMiddleware, requirePermission('manageOrders'), rejectUpiPayment);

export default router;
