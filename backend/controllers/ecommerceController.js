/**
 * Ecommerce Controller for Vedika
 * Handles: Coupons, Returns, Refunds, and Audit Logs
 */
import { Coupon, Return, Refund, AuditLog } from '../models/EcommerceModels.js';
import Order from '../models/Order.js';
import { query as dbQuery } from '../config/db.js';
import { isValidId } from '../db/idUtils.js';

// ── Coupons & Creator Collaborations ─────────────────────────────────────────

export const getAllCoupons = async (req, res) => {
    try {
        const [coupons, statsRes] = await Promise.all([
            Coupon.find().sort({ createdAt: -1 }),
            dbQuery(
                `SELECT
                    UPPER(TRIM(coupon_code)) AS code,
                    COUNT(*)::int AS total_orders,
                    COUNT(*) FILTER (WHERE payment_status = 'paid')::int AS paid_orders,
                    COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0)::float AS paid_revenue,
                    COALESCE(SUM(discount) FILTER (WHERE payment_status = 'paid'), 0)::float AS total_discount
                 FROM orders
                 WHERE coupon_code IS NOT NULL AND TRIM(coupon_code) <> ''
                 GROUP BY UPPER(TRIM(coupon_code))`
            ),
        ]);

        const statsMap = new Map();
        for (const row of statsRes.rows || []) {
            statsMap.set(row.code, row);
        }

        const enriched = coupons.map((c) => {
            const obj = typeof c.toObject === 'function' ? c.toObject() : c;
            const st = statsMap.get(String(obj.code || '').toUpperCase());
            const paidRevenue = st ? Number(st.paid_revenue) : 0;
            const commPct = Number(obj.commissionPercent) || 0;
            return {
                ...obj,
                stats: {
                    totalOrders: st ? Number(st.total_orders) : 0,
                    paidOrders: st ? Number(st.paid_orders) : 0,
                    paidRevenue,
                    totalDiscount: st ? Number(st.total_discount) : 0,
                    estimatedCommission: commPct > 0 ? Math.round((paidRevenue * commPct) / 100) : 0,
                },
            };
        });

        res.json({ success: true, coupons: enriched });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

export const createCoupon = async (req, res) => {
    try {
        const {
            code,
            discountType,
            discountValue,
            minimumOrder,
            maximumDiscount,
            usageLimit,
            perUserLimit,
            startsAt,
            expiresAt,
            description,
            partnerName,
            partnerEmail,
            commissionPercent,
            active
        } = req.body;

        if (!code || !discountType || discountValue === undefined) {
            return res.status(400).json({ success: false, message: 'Code, discountType, and discountValue are required.' });
        }

        const existing = await Coupon.findOne({ code: code.trim().toUpperCase() });
        if (existing) {
            return res.status(400).json({ success: false, message: 'A coupon with this code already exists.' });
        }

        const coupon = new Coupon({
            code: code.trim().toUpperCase(),
            discountType,
            discountValue: Number(discountValue),
            minimumOrder: Number(minimumOrder) || 0,
            maximumDiscount: maximumDiscount ? Number(maximumDiscount) : null,
            usageLimit: usageLimit ? Number(usageLimit) : null,
            perUserLimit: perUserLimit ? Number(perUserLimit) : 1,
            startsAt: startsAt ? new Date(startsAt) : new Date(),
            expiresAt: expiresAt ? new Date(expiresAt) : null,
            description: description || '',
            partnerName: partnerName ? String(partnerName).trim() : null,
            partnerEmail: partnerEmail ? String(partnerEmail).trim() : null,
            commissionPercent: Math.max(0, Math.min(50, Number(commissionPercent) || 0)),
            active: active !== false
        });

        await coupon.save();

        await AuditLog.create({
            adminUsername: req.admin?.username || 'admin',
            action: 'COUPON_CREATED',
            metadata: { code: coupon.code, discountType, discountValue }
        });

        res.status(201).json({ success: true, coupon });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

export const updateCoupon = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        if (updates.code) {
            updates.code = updates.code.trim().toUpperCase();
        }

        const coupon = await Coupon.findByIdAndUpdate(id, updates, { new: true });
        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Coupon not found.' });
        }

        await AuditLog.create({
            adminUsername: req.admin?.username || 'admin',
            action: 'COUPON_UPDATED',
            metadata: { couponId: id, code: coupon.code }
        });

        res.json({ success: true, coupon });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

export const deleteCoupon = async (req, res) => {
    try {
        const { id } = req.params;
        const coupon = await Coupon.findByIdAndDelete(id);
        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Coupon not found.' });
        }

        await AuditLog.create({
            adminUsername: req.admin?.username || 'admin',
            action: 'COUPON_DELETED',
            metadata: { code: coupon.code }
        });

        res.json({ success: true, message: 'Coupon deleted successfully.' });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

// ── Returns ──────────────────────────────────────────────────────────────────

export const requestReturn = async (req, res) => {
    try {
        const { orderNumber, customerEmail, customerPhone, reason, description, images } = req.body;

        if (!orderNumber || !reason || !description) {
            return res.status(400).json({
                success: false,
                message: 'Order number, reason, and detailed description are required.'
            });
        }

        const order = await Order.findOne({
            $or: [
                { orderNumber: orderNumber.trim() },
                ...(isValidId(orderNumber.trim()) ? [{ _id: orderNumber.trim() }] : [])
            ]
        });

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found.' });
        }

        // Require email or phone verification matching the order
        const reqEmail = (customerEmail || '').trim().toLowerCase();
        const reqPhone = (customerPhone || '').replace(/\D/g, '');
        const orderEmail = (order.customerEmail || '').trim().toLowerCase();
        const orderPhone = (order.customerPhone || '').replace(/\D/g, '');

        if (!reqEmail && reqPhone.length < 10) {
            return res.status(400).json({ success: false, message: 'Customer email or 10-digit phone is required to verify order ownership.' });
        }

        const emailMatches = Boolean(reqEmail && orderEmail && reqEmail === orderEmail);
        const phoneMatches = Boolean(reqPhone.length >= 10 && orderPhone && orderPhone.endsWith(reqPhone.slice(-10)));

        if (!emailMatches && !phoneMatches) {
            return res.status(403).json({ success: false, message: 'Provided email or phone does not match this order.' });
        }

        const newReturn = new Return({
            orderId: order._id,
            orderNumber: order.orderNumber,
            userId: order.userId || null,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            reason,
            description,
            images: images || [],
            status: 'REQUESTED'
        });

        await newReturn.save();

        res.status(201).json({
            success: true,
            message: 'Return request submitted successfully. Our team will review and contact you.',
            returnId: newReturn._id
        });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

export const getAllReturns = async (req, res) => {
    try {
        const returns = await Return.find().sort({ createdAt: -1 });
        res.json({ success: true, returns });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

export const updateReturnStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, adminNotes, trackingDetails } = req.body;

        const returnItem = await Return.findById(id);
        if (!returnItem) {
            return res.status(404).json({ success: false, message: 'Return not found.' });
        }

        const prevStatus = returnItem.status;
        returnItem.status = status;
        if (adminNotes) returnItem.adminNotes = adminNotes;
        if (trackingDetails) returnItem.trackingDetails = trackingDetails;
        returnItem.processedBy = req.admin?.username || 'admin';
        returnItem.processedAt = new Date();

        await returnItem.save();

        await AuditLog.create({
            adminUsername: req.admin?.username || 'admin',
            action: status === 'APPROVED' ? 'RETURN_APPROVED' : 'RETURN_REJECTED',
            orderId: returnItem.orderId,
            orderNumber: returnItem.orderNumber,
            previousStatus: prevStatus,
            newStatus: status,
            metadata: { returnId: id, adminNotes }
        });

        res.json({ success: true, return: returnItem });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// ── Refunds ──────────────────────────────────────────────────────────────────

export const getAllRefunds = async (req, res) => {
    try {
        const refunds = await Refund.find().sort({ createdAt: -1 });
        res.json({ success: true, refunds });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

export const processRefund = async (req, res) => {
    try {
        const {
            orderId,
            returnId,
            refundAmount,
            refundMethod,
            refundReference,
            notes,
            bankDetails
        } = req.body;

        if (!orderId || !refundAmount || !refundMethod) {
            return res.status(400).json({
                success: false,
                message: 'orderId, refundAmount, and refundMethod are required.'
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found.' });
        }

        const refund = new Refund({
            orderId: order._id,
            orderNumber: order.orderNumber,
            returnId: returnId || null,
            userId: order.userId || null,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            refundAmount: Number(refundAmount),
            refundMethod,
            refundStatus: 'COMPLETED',
            refundReference: refundReference || `REF-${Date.now()}`,
            bankDetails: bankDetails || {},
            processedBy: req.admin?.username || 'admin',
            processedAt: new Date(),
            notes: notes || ''
        });

        await refund.save();

        // Update order status
        order.status = 'refunded';
        order.paymentStatus = 'refunded';
        order.refundStatus = 'completed';
        order.refundAmount = Number(refundAmount);
        order.refundCompletedAt = new Date();
        order.refundNotes = notes || '';
        await order.save();

        if (returnId) {
            await Return.findByIdAndUpdate(returnId, {
                status: 'REFUNDED',
                refundId: refund._id
            });
        }

        await AuditLog.create({
            adminUsername: req.admin?.username || 'admin',
            action: 'REFUND_COMPLETED',
            orderId: order._id,
            orderNumber: order.orderNumber,
            metadata: { refundAmount, refundMethod, refundReference }
        });

        res.json({ success: true, message: 'Refund recorded and processed successfully.', refund });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// ── Audit Logs ───────────────────────────────────────────────────────────────

export const getAuditLogs = async (req, res) => {
    try {
        const { limit = 50, page = 1 } = req.query;
        const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

        const logs = await AuditLog.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit, 10));

        const total = await AuditLog.countDocuments();

        res.json({
            success: true,
            total,
            page: parseInt(page, 10),
            pages: Math.ceil(total / parseInt(limit, 10)),
            logs
        });
    } catch (err) {
        console.error('Storefront operation error:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};
