/**
 * Micro-Module: Automatic Shiprocket Order Dispatch
 * =============================================================================
 * Automatically creates a ready-to-ship order in Shiprocket (with retry queue)
 * the moment an order is confirmed via Razorpay, Direct UPI approval, or COD.
 *
 * Safe by design:
 *  - Idempotent: skips if `order.shiprocket.orderId` already exists.
 *  - Non-blocking: runs via `enqueueJob` so checkout never slows down or fails.
 *  - Wallet-safe: creates the draft/ready order in Shiprocket WITHOUT charging
 *    or dispatching a courier until you click Generate Label / Schedule Pickup.
 *  - Opt-out flag: set `AUTO_SHIPROCKET_ORDER=false` in Render to pause anytime.
 */
import Order from '../../models/Order.js';
import { SiteSettings } from '../../models/Admin.js';
import { createShiprocketOrder } from '../../config/shiprocket.js';
import { isShiprocketConfigured } from './shippingService.js';
import { enqueueJob } from '../queue/jobQueue.js';

export const autoCreateShiprocketOrder = async (orderId) => {
    if (process.env.AUTO_SHIPROCKET_ORDER === 'false') {
        return { skipped: true, reason: 'disabled' };
    }
    if (!isShiprocketConfigured()) {
        return { skipped: true, reason: 'not_configured' };
    }

    const order = await Order.findById(orderId);
    if (!order) {
        return { skipped: true, reason: 'order_not_found' };
    }
    if (order.shiprocket?.orderId) {
        return { skipped: true, reason: 'already_created', shiprocketOrderId: order.shiprocket.orderId };
    }
    if (!['confirmed', 'processing'].includes(order.status)) {
        return { skipped: true, reason: 'status_not_ready' };
    }

    const addr = order.shippingAddress;
    if (
        !addr ||
        !addr.name ||
        !addr.phone ||
        !addr.street ||
        !addr.city ||
        !addr.state ||
        !(addr.zipCode || addr.pincode)
    ) {
        return { skipped: true, reason: 'incomplete_address' };
    }

    const settings = await SiteSettings.findOne();
    const pickupAddress = settings?.pickupAddress;
    const result = await createShiprocketOrder(order, pickupAddress);

    if (!result?.order_id) {
        throw new Error(result?.message || 'Shiprocket did not return an order_id');
    }

    order.shiprocket = {
        ...(order.shiprocket || {}),
        orderId: result.order_id,
        shipmentId: result.shipment_id,
        shipmentStatus: 'created',
        lastTrackedAt: new Date(),
    };
    order.status = 'processing';
    await order.save();

    console.log(JSON.stringify({
        level: 'info',
        event: 'auto_shiprocket_order_created',
        orderNumber: order.orderNumber,
        shiprocketOrderId: result.order_id,
        shipmentId: result.shipment_id,
    }));

    return { created: true, shiprocketOrderId: result.order_id, shipmentId: result.shipment_id };
};

/**
 * Enqueue automatic Shiprocket order creation with exponential-backoff retries.
 */
export const enqueueAutoShiprocketOrder = (orderId) => {
    if (!orderId || process.env.AUTO_SHIPROCKET_ORDER === 'false' || !isShiprocketConfigured()) {
        return;
    }
    const idStr = String(orderId);
    enqueueJob(`shiprocket-auto-order:${idStr}`, () => autoCreateShiprocketOrder(idStr), {
        maxRetries: 2,
    });
};

export default { autoCreateShiprocketOrder, enqueueAutoShiprocketOrder };
