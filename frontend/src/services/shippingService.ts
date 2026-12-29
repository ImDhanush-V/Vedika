import { API_URL } from '@/config/api';

export interface PincodeServiceability {
    success: boolean;
    serviceable: boolean;
    mode: 'live' | 'estimated' | 'fallback';
    pickupPincode?: string;
    deliveryPincode: string;
    codAvailable: boolean;
    estimatedDays: string | null;
    recommendedCourier: string | null;
    shippingRate?: number;
}

export interface PostalLookupResult {
    city: string;
    state: string;
    area?: string;
}

export const lookupIndianPincode = async (pincode: string): Promise<PostalLookupResult | null> => {
    const clean = pincode.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) return null;

    const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
        const po = data[0].PostOffice[0];
        return {
            city: po.District || po.Block || po.Name || '',
            state: po.State || '',
            area: po.Name || po.Block || '',
        };
    }
    return null;
};

export const checkShiprocketServiceability = async (
    pincode: string,
    weightKg = 0.5,
    cod = false
): Promise<PincodeServiceability | null> => {
    const clean = pincode.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) return null;

    const res = await fetch(
        `${API_URL}/shiprocket/serviceability/${clean}?weight=${encodeURIComponent(weightKg)}&cod=${cod}`
    );
    if (!res.ok) return null;
    return res.json();
};
