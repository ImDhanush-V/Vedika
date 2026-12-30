/**
 * Micro-Module: Order Factory
 * =============================================================================
 * Single Responsibility:
 *   Normalize shipping addresses (including Shiprocket `pincode` & `zipCode`
 *   dual fields), generate unique customer-facing order numbers (`VD-YYYYMMDD-XXXX`),
 *   validate checkout customer payloads, and persist coupon usage.
 */
import { Coupon } from '../../models/EcommerceModels.js';
import { query } from '../../config/db.js';
import { isValidId } from '../../db/idUtils.js';

/**
 * Generate a unique customer-facing order number: VD-YYYYMMDD-XXXX
 */
export const generateOrderNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const seq = Math.floor(1000 + Math.random() * 9000);
    return `VD-${year}${month}${day}-${seq}`;
};

/**
 * Validate customer & shipping address fields uniformly across UPI, Razorpay, and COD.
 * Throws an Error with `statusCode = 400` if invalid.
 */
export const validateCheckoutCustomer = ({ customerName, customerPhone, shippingAddress }) => {
    const cleanPhone = String(customerPhone || shippingAddress?.phone || '').replace(/\D/g, '');
    const cleanPincode = String(shippingAddress?.pincode || shippingAddress?.zipCode || '').trim();

    if (!customerName || !String(customerName).trim()) {
        const err = new Error('Customer name is required.');
        err.statusCode = 400;
        throw err;
    }
    if (cleanPhone.length < 10 || cleanPhone.length > 13) {
        const err = new Error('Valid 10-digit mobile number is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!/^\d{6}$/.test(cleanPincode)) {
        const err = new Error('Valid 6-digit Indian pincode is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!shippingAddress?.street || !String(shippingAddress.street).trim()) {
        const err = new Error('Delivery street address is required.');
        err.statusCode = 400;
        throw err;
    }

    return {
        customerName: String(customerName).trim(),
        customerPhone: cleanPhone.slice(-10),
        pincode: cleanPincode,
    };
};

/**
 * Normalize shipping address with both `zipCode` and `pincode` so Mongoose
 * schema consumers and Shiprocket API integrators always see valid values.
 */
export const normalizeShippingAddress = (shippingAddress, customerName, customerPhone) => {
    const pincode = String(shippingAddress?.pincode || shippingAddress?.zipCode || '').trim();
    return {
        name: String(shippingAddress?.name || customerName).trim(),
        phone: String(shippingAddress?.phone || customerPhone).replace(/\D/g, '').slice(-10),
        street: String(shippingAddress?.street || '').trim(),
        landmark: String(shippingAddress?.landmark || '').trim(),
        city: String(shippingAddress?.city || 'City').trim(),
        state: String(shippingAddress?.state || 'State').trim(),
        zipCode: pincode,
        pincode,
        country: String(shippingAddress?.country || 'India').trim(),
    };
};

/**
 * Record coupon redemption atomically so concurrent checkouts can never
 * exceed `usage_limit`, and log customer identifiers (userId, email, phone).
 */
export const recordCouponUsage = async (appliedCoupon, { userId, customerEmail, customerPhone, orderId }) => {
    if (!appliedCoupon?._id) return;

    // Atomic conditional increment protects global usage_limit under concurrency
    const cleanPhone = String(customerPhone || '').replace(/\D/g, '').slice(-10);
    const res = await query(
        `UPDATE coupons
         SET used_count = used_count + 1, updated_at = NOW()
         WHERE id = $1
           AND active = true
           AND (usage_limit IS NULL OR used_count < usage_limit)
         RETURNING id`,
        [appliedCoupon._id]
    );
    if (!res.rows?.length) {
        const err = new Error('Coupon usage limit has been reached.');
        err.statusCode = 400;
        throw err;
    }

    await Coupon.findByIdAndUpdate(appliedCoupon._id, {
        $push: {
            usedBy: {
                ...(userId && isValidId(userId) ? { userId } : {}),
                ...(customerEmail ? { guestEmail: String(customerEmail).trim().toLowerCase() } : {}),
                ...(cleanPhone.length === 10 ? { phone: cleanPhone } : {}),
                orderId,
                usedAt: new Date(),
            },
        },
    });
};
