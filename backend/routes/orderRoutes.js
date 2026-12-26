import express from 'express';
import {
    createOrder,
    getAllOrders,
    getUserOrders,
    getOrderById,
    updateOrderStatus,
    deleteOrder,
    getOrderStats,
    generateBill,
    cancelOrder,
    userDeleteOrder,
    trackOrderPublic
} from '../controllers/orderController.js';
import { authMiddleware, protect, protectOrAdmin } from '../middleware/auth.js';
import { idempotencyMiddleware } from '../middleware/idempotency.js';
import { sensitiveLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public guest order tracking (rate limited, requires contact match for PII)
router.post('/track', sensitiveLimiter, trackOrderPublic);

// User routes - must be before :id route
router.get('/my-orders', protect, getUserOrders);
router.put('/:id/cancel', protect, cancelOrder);  // User cancel order (before shipped)
router.delete('/:id/user-delete', protect, userDeleteOrder);  // User soft-delete order (after delivered)

// Protected route to get single order (owner user or admin only)
router.get('/:id', protectOrAdmin, getOrderById);

// Admin routes
router.post('/', authMiddleware, idempotencyMiddleware, createOrder);
router.get('/', authMiddleware, getAllOrders);
router.put('/:id/status', authMiddleware, updateOrderStatus);
router.delete('/:id', authMiddleware, deleteOrder);
router.get('/stats/summary', authMiddleware, getOrderStats);
router.post('/:id/generate-bill', authMiddleware, generateBill);

export default router;
