import ContactMessage from '../models/ContactMessage.js';
import { sendContactInquiryEmail } from '../config/email.js';

/**
 * POST /api/contact — Public endpoint to submit customer inquiries
 */
export const submitContactInquiry = async (req, res) => {
    try {
        const { name, email, phone, subject, message } = req.body;

        if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in your name, email, subject, and message.'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address.'
            });
        }

        const inquiry = await ContactMessage.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone ? String(phone).trim() : '',
            subject: subject.trim(),
            message: message.trim()
        });

        let emailDispatched = false;
        try {
            emailDispatched = await sendContactInquiryEmail(inquiry);
            if (emailDispatched) {
                inquiry.emailDispatched = true;
                await inquiry.save();
            }
        } catch (emailErr) {
            console.error('Contact email dispatch failed:', emailErr.message);
        }

        res.status(201).json({
            success: true,
            message: 'Thank you for reaching out! Our team will get back to you within 24 hours.',
            inquiryId: inquiry._id,
            emailDispatched
        });
    } catch (error) {
        console.error('Submit contact inquiry error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to submit your message right now. Please email us directly at pureayurvedicvedika@gmail.com.'
        });
    }
};

/**
 * GET /api/contact — Admin endpoint to list contact messages
 */
export const getContactInquiries = async (req, res) => {
    try {
        const inquiries = await ContactMessage.find()
            .sort({ createdAt: -1 })
            .limit(100);
        res.json({ success: true, inquiries });
    } catch (error) {
        console.error('Contact operation error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

/**
 * PATCH /api/contact/:id — Admin endpoint to update inquiry status
 */
export const updateContactStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['new', 'read', 'resolved'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }
        const inquiry = await ContactMessage.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!inquiry) {
            return res.status(404).json({ success: false, message: 'Inquiry not found' });
        }
        res.json({ success: true, inquiry });
    } catch (error) {
        console.error('Contact operation error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};
