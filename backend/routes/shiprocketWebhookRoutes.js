import express from 'express';
import { handleShipmentWebhook, getWebhookConfig } from '../controllers/shiprocketWebhookController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Webhook endpoint - receives POST requests from Shiprocket
// Security is handled via x-api-key header verification in controller
router.post('/webhook', handleShipmentWebhook);

// Get webhook configuration details (Admin only - contains webhook secret token)
router.get('/webhook-config', authMiddleware, getWebhookConfig);

export default router;
