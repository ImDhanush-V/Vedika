import express from 'express';
import {
    submitContactInquiry,
    getContactInquiries,
    updateContactStatus
} from '../controllers/contactController.js';
import { authMiddleware } from '../middleware/auth.js';
import { allowedFields } from '../middleware/validation.js';

const router = express.Router();

// Public contact form submission
router.post(
    '/',
    allowedFields(['name', 'email', 'phone', 'subject', 'message']),
    submitContactInquiry
);

// Admin inquiry management
router.get('/', authMiddleware, getContactInquiries);
router.patch('/:id', authMiddleware, allowedFields(['status']), updateContactStatus);

export default router;
