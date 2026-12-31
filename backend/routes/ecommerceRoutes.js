import express from 'express';
import {
    getAllCoupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    requestReturn,
    getAllReturns,
    updateReturnStatus,
    getAllRefunds,
    processRefund,
    getAuditLogs
} from '../controllers/ecommerceController.js';
import { authMiddleware } from '../middleware/auth.js';
import { getFunnelAnalytics, trackStoreEvent } from '../controllers/analyticsController.js';
import { publicLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// ── Public Routes ────────────────────────────────────────────────────────────
router.post('/returns/request', requestReturn);
router.post('/events', publicLimiter, trackStoreEvent);

// ── Admin Protected Routes ───────────────────────────────────────────────────
router.get('/funnel-analytics', authMiddleware, getFunnelAnalytics);
// Coupons
router.get('/coupons', authMiddleware, getAllCoupons);
router.post('/coupons', authMiddleware, createCoupon);
router.put('/coupons/:id', authMiddleware, updateCoupon);
router.delete('/coupons/:id', authMiddleware, deleteCoupon);

// Returns
router.get('/returns', authMiddleware, getAllReturns);
router.put('/returns/:id', authMiddleware, updateReturnStatus);

// Refunds
router.get('/refunds', authMiddleware, getAllRefunds);
router.post('/refunds', authMiddleware, processRefund);

// Audit Logs
router.get('/audit-logs', authMiddleware, getAuditLogs);

export default router;
