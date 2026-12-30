/**
 * Micro-Module: Pricing & Coupon Service
 * =============================================================================
 * Single Responsibility:
 *   Compute server-authoritative cart subtotals, shipping fees, coupon discounts,
 *   and total package weight (for Shiprocket) without trusting any client prices.
 *
 * Used by:
 *   - Direct UPI Checkout (`/api/upi/calculate`, `/api/upi/create-order`)
 *   - Razorpay Checkout (`/api/payment/create-order`)
 *   - Cash on Delivery Checkout (`/api/payment/cod`)
 */
import { Coupon } from '../../models/EcommerceModels.js';
import { query } from '../../config/db.js';
import { resolveProduct, getProductVariantInfo } from '../catalog/productResolver.js';
import { assertStockAvailable } from '../inventory/inventoryService.js';

export const SHIPPING_CONFIG = {
    standardFee: Number(process.env.STANDARD_SHIPPING_FEE ?? 0),
    freeShippingAbove: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 0),
    dispatchWindow: '24–48 hours',
    deliveryWindow: '3–7 business days',
    defaultItemWeightKg: 0.3,
    minParcelWeightKg: 0.5,
};

/**
 * Validate a coupon code against active window, global usage limit,
 * per-customer reuse guard (email / phone / userId), and subtotal.
 *
 * @param {string} couponCode
 * @param {number} subtotal
 * @param {{ userId?: string|null, customerEmail?: string|null, customerPhone?: string|null }} [customer]
 * @returns {Promise<{ coupon: object|null, discount: number, errorMessage?: string }>}
 */
export const evaluateCoupon = async (couponCode, subtotal, customer = {}) => {
    if (!couponCode || typeof couponCode !== 'string' || !couponCode.trim()) {
        return { coupon: null, discount: 0 };
    }

    const cleanCode = couponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode, active: true });
    if (!coupon) {
        return { coupon: null, discount: 0, errorMessage: 'Invalid coupon code.' };
    }

    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) {
        return { coupon: null, discount: 0, errorMessage: 'Coupon is not yet active.' };
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
        return { coupon: null, discount: 0, errorMessage: 'Coupon has expired.' };
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        return { coupon: null, discount: 0, errorMessage: 'Coupon usage limit has been reached.' };
    }
    if (subtotal < (coupon.minimumOrder || 0)) {
        return {
            coupon: null,
            discount: 0,
            errorMessage: `Minimum order amount of ₹${coupon.minimumOrder} required for this coupon.`,
        };
    }

    // Per-customer anti-abuse guard (default: 1 successful use per customer per coupon)
    const perCustomerLimit = Number(coupon.perUserLimit ?? 1);
    const cleanEmail = (customer.customerEmail || '').trim().toLowerCase();
    const cleanPhone = String(customer.customerPhone || '').replace(/\D/g, '').slice(-10);
    const cleanUserId = customer.userId ? String(customer.userId) : '';

    if (perCustomerLimit > 0 && (cleanEmail || cleanPhone || cleanUserId)) {
        let priorUses = 0;
        try {
            const conds = [];
            const params = [cleanCode];
            if (cleanUserId) {
                params.push(cleanUserId);
                conds.push(`user_id::text = $${params.length}`);
            }
            if (cleanEmail) {
                params.push(cleanEmail);
                conds.push(`LOWER(customer_email) = $${params.length}`);
            }
            if (cleanPhone && cleanPhone.length === 10) {
                params.push(cleanPhone);
                conds.push(`RIGHT(REGEXP_REPLACE(COALESCE(customer_phone, ''), '\\D', '', 'g'), 10) = $${params.length}`);
            }
            if (conds.length > 0) {
                const res = await query(
                    `SELECT COUNT(*)::int AS cnt FROM orders
                     WHERE UPPER(coupon_code) = $1
                       AND status NOT IN ('cancelled', 'failed')
                       AND (payment_status = 'paid' OR payment_method = 'cod' OR status IN ('confirmed', 'processing', 'shipped', 'delivered'))
                       AND (${conds.join(' OR ')})`,
                    params
                );
                priorUses = res.rows[0]?.cnt || 0;
            }
        } catch {
            // Fallback to coupon.usedBy array if query engine lacks regex functions
            const usedBy = Array.isArray(coupon.usedBy) ? coupon.usedBy : [];
            priorUses = usedBy.filter((u) => {
                if (cleanUserId && u.userId && String(u.userId) === cleanUserId) return true;
                if (cleanEmail && u.guestEmail && String(u.guestEmail).toLowerCase() === cleanEmail) return true;
                if (cleanPhone && u.phone && String(u.phone).slice(-10) === cleanPhone) return true;
                return false;
            }).length;
        }

        if (priorUses >= perCustomerLimit) {
            return {
                coupon: null,
                discount: 0,
                errorMessage: 'You have already used this coupon code on a previous order.',
            };
        }
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
        discount = Math.round((subtotal * coupon.discountValue) / 100);
        if (coupon.maximumDiscount) {
            discount = Math.min(discount, coupon.maximumDiscount);
        }
    } else if (coupon.discountType === 'fixed') {
        discount = Math.min(coupon.discountValue, subtotal);
    }

    return { coupon, discount };
};

/**
 * Resolve every cart item from MongoDB, validate inventory, and calculate totals.
 *
 * @param {Array<{ productId?: string|number, product?: string|number, id?: string|number, _id?: string, productName?: string, name?: string, quantity: number, selectedColor?: string }>} items
 * @param {string|null} [couponCode]
 * @param {{ strictCoupon?: boolean }} [options]
 */
export const calculateServerTotal = async (items, couponCode = null, options = {}) => {
    if (!Array.isArray(items) || items.length === 0) {
        const err = new Error('Cart is empty.');
        err.statusCode = 400;
        throw err;
    }

    let subtotal = 0;
    let totalUnits = 0;
    const resolvedEntries = [];
    const validatedItems = [];

    for (const item of items) {
        const identifier = item.productId || item.product || item.id || item._id;
        const fallbackName = item.productName || item.name;
        const productDoc = await resolveProduct(identifier, fallbackName);

        if (!productDoc) {
            const err = new Error(`Product not found: ${fallbackName || identifier}`);
            err.statusCode = 404;
            throw err;
        }

        const qty = parseInt(item.quantity, 10);
        if (!qty || qty < 1 || qty > 10) {
            const err = new Error(`Invalid quantity (1–10 allowed) for "${productDoc.name}".`);
            err.statusCode = 400;
            throw err;
        }

        const variantInfo = getProductVariantInfo(productDoc, item.selectedColor);
        if (variantInfo.invalidVariant) {
            const err = new Error(`Selected variant "${item.selectedColor}" not found for "${productDoc.name}".`);
            err.statusCode = 400;
            throw err;
        }

        resolvedEntries.push({
            productDoc,
            quantity: qty,
            selectedColor: item.selectedColor,
            availableStock: variantInfo.availableStock,
            inStock: variantInfo.inStock,
        });

        subtotal += variantInfo.unitPrice * qty;
        totalUnits += qty;
        validatedItems.push({
            product: productDoc._id,
            productName: productDoc.name,
            productImage: productDoc.image,
            quantity: qty,
            price: variantInfo.unitPrice,
            ...(item.selectedColor ? { selectedColor: item.selectedColor } : {}),
        });
    }

    // Validate all stock before proceeding
    assertStockAvailable(resolvedEntries);

    const shippingFee = subtotal >= SHIPPING_CONFIG.freeShippingAbove
        ? 0
        : SHIPPING_CONFIG.standardFee;

    const { coupon: appliedCoupon, discount, errorMessage } = await evaluateCoupon(
        couponCode,
        subtotal,
        options.customer || {}
    );
    if (options.strictCoupon && couponCode && errorMessage) {
        const err = new Error(errorMessage);
        err.statusCode = 400;
        throw err;
    }

    const total = Math.max(0, subtotal + shippingFee - discount);
    const totalWeightKg = Math.max(
        SHIPPING_CONFIG.minParcelWeightKg,
        Number((totalUnits * SHIPPING_CONFIG.defaultItemWeightKg).toFixed(2))
    );

    return {
        validatedItems,
        subtotal,
        shippingFee,
        discount,
        total,
        appliedCoupon,
        totalWeightKg,
    };
};
