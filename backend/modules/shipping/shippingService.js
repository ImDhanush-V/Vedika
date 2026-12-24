/**
 * Micro-Module: Shipping & Serviceability Service (Shiprocket)
 * =============================================================================
 * Single Responsibility:
 *   Provide clean shipping status checks, live Shiprocket pincode serviceability
 *   + ETA + COD eligibility lookups (with graceful pre-Shiprocket estimation),
 *   and calculate order weight for carrier dispatch.
 */
import { isDbConnected } from '../../config/db.js';
import { getCourierServiceability, getDefaultPickupLocation, getPickupLocationDetails } from '../../config/shiprocket.js';
import { SiteSettings } from '../../models/Admin.js';

const isPlaceholder = (val) =>
    !val || val.includes('your-') || val.includes('example.com') || val.includes('<');

/**
 * Check whether real Shiprocket API credentials are configured.
 */
export const isShiprocketConfigured = () => {
    return (
        !isPlaceholder(process.env.SHIPROCKET_EMAIL) &&
        !isPlaceholder(process.env.SHIPROCKET_PASSWORD)
    );
};

/**
 * Resolve the origin pickup pincode from SiteSettings, Shiprocket API, or env.
 */
export const resolvePickupPincode = async () => {
    try {
        if (isDbConnected()) {
            const settings = await SiteSettings.findOne();
            if (settings?.pickupAddress?.pincode) {
                return String(settings.pickupAddress.pincode).trim();
            }
        }
    } catch {
        // Ignore DB lookup issues and fall back
    }

    if (isShiprocketConfigured()) {
        try {
            const defaultLoc = await getDefaultPickupLocation();
            if (defaultLoc) {
                const details = await getPickupLocationDetails(defaultLoc);
                if (details?.pincode) return String(details.pincode).trim();
            }
        } catch {
            // Fall back to env
        }
    }

    return String(process.env.PICKUP_PINCODE || '110001').trim();
};

/**
 * Check courier serviceability and estimated delivery window for a 6-digit pincode.
 * Falls back gracefully to standard pan-India estimates if Shiprocket API credentials
 * are not configured yet (so local development and pre-launch testing still work).
 *
 * @param {{ deliveryPincode: string, weightKg?: number, cod?: boolean }} params
 */
export const checkPincodeServiceability = async ({ deliveryPincode, weightKg = 0.5, cod = false }) => {
    const cleanPin = String(deliveryPincode || '').trim();
    if (!/^\d{6}$/.test(cleanPin)) {
        const err = new Error('Please enter a valid 6-digit Indian pincode.');
        err.statusCode = 400;
        throw err;
    }

    const pickupPincode = await resolvePickupPincode();

    if (!isShiprocketConfigured()) {
        return {
            success: true,
            serviceable: true,
            mode: 'estimated',
            pickupPincode,
            deliveryPincode: cleanPin,
            codAvailable: true,
            estimatedDays: '3–5 business days',
            recommendedCourier: 'Standard Express Courier (Configure Shiprocket API for live rates)',
            couriersCount: 1,
        };
    }

    try {
        const result = await getCourierServiceability(pickupPincode, cleanPin, weightKg, cod);
        const couriers = result?.data?.available_courier_companies || [];

        if (couriers.length === 0) {
            return {
                success: true,
                serviceable: false,
                mode: 'live',
                pickupPincode,
                deliveryPincode: cleanPin,
                codAvailable: false,
                estimatedDays: null,
                recommendedCourier: null,
                couriersCount: 0,
            };
        }

        const recommendedId = result?.data?.recommended_courier_company_id;
        const bestCourier =
            couriers.find((c) => c.courier_company_id === recommendedId) ||
            [...couriers].sort((a, b) => (a.rate || 9999) - (b.rate || 9999))[0];

        const codAvailable = couriers.some((c) => c.cod === 1 || c.cod === true);

        return {
            success: true,
            serviceable: true,
            mode: 'live',
            pickupPincode,
            deliveryPincode: cleanPin,
            codAvailable,
            estimatedDays: bestCourier?.etd || `${bestCourier?.estimated_delivery_days || '3–5'} days`,
            recommendedCourier: bestCourier?.courier_name || 'Shiprocket Partner',
            shippingRate: bestCourier?.rate ?? 0,
            couriersCount: couriers.length,
        };
    } catch (err) {
        console.warn('Live Shiprocket serviceability fallback:', err.message);
        return {
            success: true,
            serviceable: true,
            mode: 'fallback',
            pickupPincode,
            deliveryPincode: cleanPin,
            codAvailable: true,
            estimatedDays: '3–6 business days',
            recommendedCourier: 'Express Delivery',
            couriersCount: 0,
        };
    }
};
