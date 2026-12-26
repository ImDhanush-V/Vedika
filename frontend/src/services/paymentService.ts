import { API_URL } from '@/config/api';

export interface PaymentGatewayConfig {
    razorpay: {
        enabled: boolean;
        mode: 'test' | 'live';
        keyId: string | null;
    };
    upi: {
        enabled: boolean;
        upiId: string;
        displayName: string;
        qrImage: string | null;
    };
    cod: {
        enabled: boolean;
        maxOrderAmount: number;
    };
    guestVerification?: {
        enabled: boolean;
        mode: 'all' | 'cod_only';
        emailConfigured: boolean;
    };
}

export interface CheckoutOrderPayload {
    customerName: string;
    customerEmail?: string;
    customerPhone: string;
    shippingAddress: {
        name: string;
        phone: string;
        street: string;
        landmark?: string;
        city: string;
        state: string;
        pincode: string;
        country: string;
    };
    items: Array<{
        productId: string | number | undefined;
        productName: string;
        quantity: number;
        price: number;
        selectedColor?: string;
    }>;
    couponCode?: string;
    userId?: string;
    guestVerificationToken?: string;
}

const buildHeaders = (token?: string | null): HeadersInit => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

export const fetchPaymentConfig = async (): Promise<PaymentGatewayConfig> => {
    const res = await fetch(`${API_URL}/payment/config`);
    if (!res.ok) {
        throw new Error('Failed to load payment gateway config');
    }
    return res.json();
};

export const validatePromoCoupon = async (code: string, subtotal: number) => {
    const res = await fetch(`${API_URL}/upi/coupon/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid coupon code');
    }
    return data.coupon as {
        code: string;
        discountType: string;
        discountValue: number;
        discountAmount: number;
        description?: string;
    };
};

export const sendGuestCheckoutOtp = async (email: string, name?: string) => {
    const res = await fetch(`${API_URL}/upi/guest/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not send verification code');
    }
    return data as { challengeToken: string; expiresInSeconds: number; message: string };
};

export const verifyGuestCheckoutOtp = async (email: string, otp: string, challengeToken: string) => {
    const res = await fetch(`${API_URL}/upi/guest/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, challengeToken }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid verification code');
    }
    return data as { verificationToken: string; email: string };
};

const generateIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const createDirectUpiOrder = async (payload: CheckoutOrderPayload, token?: string | null) => {
    const res = await fetch(`${API_URL}/upi/create-order`, {
        method: 'POST',
        headers: { ...buildHeaders(token), 'Idempotency-Key': generateIdempotencyKey() },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.error?.message || data.message || 'Failed to initialize UPI order');
    }
    return data.order;
};

export const submitDirectUpiUtr = async (orderId: string, utr: string) => {
    const res = await fetch(`${API_URL}/upi/submit-utr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateIdempotencyKey() },
        body: JSON.stringify({ orderId, utr }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.error?.message || data.message || 'UTR verification submission failed');
    }
    return data;
};

export const createRazorpayOrder = async (payload: CheckoutOrderPayload, token?: string | null) => {
    const res = await fetch(`${API_URL}/payment/create-order`, {
        method: 'POST',
        headers: { ...buildHeaders(token), 'Idempotency-Key': generateIdempotencyKey() },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to initialize Razorpay order');
    }
    return data;
};

export const verifyRazorpayPayment = async (
    payload: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
        orderId: string;
    },
    token?: string | null
) => {
    const res = await fetch(`${API_URL}/payment/verify`, {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Payment verification failed');
    }
    return data;
};

export const recordRazorpayFailure = async (
    payload: { orderId: string; reason?: string },
    token?: string | null
) => {
    await fetch(`${API_URL}/payment/failure`, {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
    }).catch(() => {});
};

export const createCodOrder = async (payload: CheckoutOrderPayload, token?: string | null) => {
    const res = await fetch(`${API_URL}/payment/cod`, {
        method: 'POST',
        headers: { ...buildHeaders(token), 'Idempotency-Key': generateIdempotencyKey() },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to place Cash on Delivery order');
    }
    return data;
};

/**
 * Dynamically load Razorpay Checkout JS SDK only when needed.
 */
export const loadRazorpaySdk = (): Promise<boolean> => {
    return new Promise((resolve) => {
        if ((window as any).Razorpay) {
            resolve(true);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
};
