import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    ArrowLeft,
    MapPin,
    Truck,
    CheckCircle2,
    Copy,
    Check,
    Sparkles,
    AlertCircle,
    Loader2,
    QrCode,
    ExternalLink,
    Download,
    Smartphone,
    HelpCircle,
    Eye,
    ChevronDown,
    ChevronUp,
    X,
    Lock,
    CreditCard,
    Banknote,
    Leaf,
    CalendarDays,
    MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/toast';
import { API_URL } from '@/config/api';
import { trackStoreEvent } from '@/lib/analytics';
import {
    fetchPaymentConfig,
    validatePromoCoupon,
    createDirectUpiOrder,
    submitDirectUpiUtr,
    createRazorpayOrder,
    verifyRazorpayPayment,
    recordRazorpayFailure,
    createCodOrder,
    loadRazorpaySdk,
    sendGuestCheckoutOtp,
    verifyGuestCheckoutOtp,
    type PaymentGatewayConfig
} from '@/services/paymentService';
import {
    lookupIndianPincode,
    checkShiprocketServiceability,
    type PincodeServiceability
} from '@/services/shippingService';

interface ShippingAddress {
    name: string;
    phone: string;
    street: string;
    landmark: string;
    city: string;
    state: string;
    pincode: string;
}

interface FormErrors {
    name?: string;
    phone?: string;
    email?: string;
    street?: string;
    pincode?: string;
    city?: string;
    state?: string;
    general?: string;
}

interface UpiConfig {
    upiId: string;
    displayName: string;
    qrImage: string | null;
}

type PaymentMethodOption = 'razorpay' | 'upi' | 'cod';

export default function Checkout() {
    const navigate = useNavigate();
    const { items, totalPrice, clearCart } = useCart();
    const { user, token } = useAuth();
    const { showToast } = useToast();

    // Step management: 'address' | 'payment' | 'success'
    const [step, setStep] = useState<'address' | 'payment' | 'success'>('address');

    // Address form state
    const [address, setAddress] = useState<ShippingAddress>({
        name: user?.name || '',
        phone: '',
        street: '',
        landmark: '',
        city: '',
        state: '',
        pincode: '',
    });

    const [customerEmail, setCustomerEmail] = useState(user?.email || '');
    const [errors, setErrors] = useState<FormErrors>({});

    // Pincode & Shiprocket serviceability state
    const [pincodeLoading, setPincodeLoading] = useState(false);
    const [pincodeSuccess, setPincodeSuccess] = useState<string | null>(null);
    const [pincodeLookupFailed, setPincodeLookupFailed] = useState(false);
    const [serviceability, setServiceability] = useState<PincodeServiceability | null>(null);
    const [confirmedItems, setConfirmedItems] = useState<Array<{ name: string; image: string; quantity: number; price: number; selectedColor?: string }>>([]);
    const [copiedOrderNo, setCopiedOrderNo] = useState(false);

    // Payment gateway capabilities & selection
    const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig>({
        razorpay: { enabled: true, mode: 'live', keyId: null },
        upi: {
            enabled: false,
            upiId: 'vedikaayurveda@upi',
            displayName: 'Vedika Ayurveda',
            qrImage: '/images/vedika-upi-qr.jpeg',
        },
        cod: { enabled: true, maxOrderAmount: 5000 },
        guestVerification: { enabled: false, mode: 'all', emailConfigured: false },
    });
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('razorpay');

    // Guest Email OTP Verification state (only needed when not logged in & policy enabled)
    const [guestOtpChallenge, setGuestOtpChallenge] = useState<string | null>(null);
    const [guestOtpInput, setGuestOtpInput] = useState('');
    const [guestVerificationToken, setGuestVerificationToken] = useState<string | null>(null);
    const [guestOtpSending, setGuestOtpSending] = useState(false);
    const [guestOtpVerifying, setGuestOtpVerifying] = useState(false);
    const [guestOtpMessage, setGuestOtpMessage] = useState<string | null>(null);
    const [guestOtpError, setGuestOtpError] = useState<string | null>(null);

    // UPI & Order state
    const [upiConfig, setUpiConfig] = useState<UpiConfig>({
        upiId: 'vedikaayurveda@upi',
        displayName: 'Vedika Ayurveda',
        qrImage: '/images/vedika-upi-qr.jpeg'
    });
    const [createdOrder, setCreatedOrder] = useState<any>(null);
    const [completedMethod, setCompletedMethod] = useState<PaymentMethodOption>('upi');
    const [liveUpiStatus, setLiveUpiStatus] = useState<'PAYMENT_VERIFICATION' | 'PAID' | 'PAYMENT_FAILED'>('PAYMENT_VERIFICATION');

    // Auto-poll payment status on confirmation screen so the page flips live
    // to PAID the instant Admin verifies the UTR in Command Studio.
    useEffect(() => {
        if (step !== 'success' || completedMethod !== 'upi' || !createdOrder?.orderNumber) return;
        if (liveUpiStatus === 'PAID' || liveUpiStatus === 'PAYMENT_FAILED') return;

        let cancelled = false;
        const poll = async () => {
            try {
                const res = await fetch(
                    `${API_URL}/upi/order-status/${encodeURIComponent(createdOrder.orderNumber)}`
                );
                if (!res.ok) return;
                const data = await res.json();
                const upiSt = data?.order?.upiPaymentStatus;
                const paySt = data?.order?.paymentStatus;
                if (cancelled) return;
                if (upiSt === 'PAID' || paySt === 'paid') {
                    setLiveUpiStatus('PAID');
                } else if (upiSt === 'PAYMENT_FAILED' || paySt === 'failed') {
                    setLiveUpiStatus('PAYMENT_FAILED');
                }
            } catch {
                // Keep polling silently on transient network hiccups
            }
        };

        poll();
        const id = window.setInterval(poll, 5000);
        return () => {
            cancelled = true;
            window.clearInterval(id);
        };
    }, [step, completedMethod, createdOrder?.orderNumber, liveUpiStatus]);
    const [utr, setUtr] = useState('');
    const [utrError, setUtrError] = useState('');
    const [submittingOrder, setSubmittingOrder] = useState(false);
    const [submittingUtr, setSubmittingUtr] = useState(false);
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [copiedAmount, setCopiedAmount] = useState(false);
    const [qrMode, setQrMode] = useState<'official' | 'dynamic'>('official');
    const [showUtrGuide, setShowUtrGuide] = useState(false);
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [showMobileSummary, setShowMobileSummary] = useState(false);

    // Coupon state
    const [couponInput, setCouponInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description?: string } | null>(null);
    const [couponLoading, setCouponLoading] = useState(false);
    const [couponError, setCouponError] = useState('');

    const payableTotal = Math.max(0, totalPrice - (appliedCoupon?.discountAmount || 0));
    const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const parcelWeightKg = Math.max(0.5, Number((totalUnits * 0.3).toFixed(2)));

    // Fetch payment gateway capabilities + UPI config on mount
    useEffect(() => {
        const loadPaymentConfigs = async () => {
            try {
                const cfg = await fetchPaymentConfig();
                setGatewayConfig(cfg);
                if (cfg.upi) {
                    setUpiConfig({
                        upiId: cfg.upi.upiId || 'vedikaayurveda@upi',
                        displayName: cfg.upi.displayName || 'Vedika Ayurveda',
                        qrImage: cfg.upi.qrImage || '/images/vedika-upi-qr.jpeg',
                    });
                }
                if (cfg.razorpay?.enabled) {
                    setPaymentMethod('razorpay');
                } else if (cfg.cod?.enabled) {
                    setPaymentMethod('cod');
                }
            } catch {
                // Fallback to /api/upi/config if payment config fails
                try {
                    const res = await fetch(`${API_URL}/upi/config`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success) {
                            setUpiConfig({
                                upiId: data.upiId || 'vedikaayurveda@upi',
                                displayName: data.displayName || 'Vedika Ayurveda',
                                qrImage: data.qrImage || '/images/vedika-upi-qr.jpeg',
                            });
                        }
                    }
                } catch {
                    console.warn('Using default UPI config');
                }
            }
        };
        loadPaymentConfigs();
    }, []);

    // Autofill user details if logged in
    useEffect(() => {
        if (user) {
            setAddress(prev => ({
                ...prev,
                name: prev.name || user.name || '',
            }));
            setCustomerEmail(prev => prev || user.email || '');
        }
    }, [user]);

    // Track real checkout_started event when shopper lands on Checkout with items
    useEffect(() => {
        if (step !== 'address' || items.length === 0) return;
        trackStoreEvent({
            eventType: 'checkout_started',
            cartValue: payableTotal,
            customerName: address.name || user?.name || undefined,
            customerEmail: customerEmail || user?.email || undefined,
            customerPhone: address.phone || undefined,
            metadata: {
                items: items.map((it) => ({
                    name: it.name,
                    qty: it.quantity,
                    price: it.selectedColorPrice || it.price,
                })),
                source: 'checkout_enter',
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step]);

    // Update checkout lead details inside Admin Live Insights as shopper fills contact info (debounced)
    useEffect(() => {
        if (step !== 'address' || items.length === 0) return;
        const hasPhone = address.phone.replace(/\D/g, '').length === 10;
        const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
        if (!hasPhone && !hasEmail) return;
        const timer = window.setTimeout(() => {
            trackStoreEvent({
                eventType: 'checkout_started',
                cartValue: payableTotal,
                customerName: address.name.trim() || undefined,
                customerEmail: customerEmail.trim() || undefined,
                customerPhone: address.phone.trim() || undefined,
                metadata: {
                    items: items.map((it) => ({
                        name: it.name,
                        qty: it.quantity,
                        price: it.selectedColorPrice || it.price,
                    })),
                    source: 'checkout_contact',
                },
            });
        }, 1200);
        return () => window.clearTimeout(timer);
    }, [address.name, address.phone, customerEmail, items, payableTotal, step]);

    // Automatic Pincode Lookup (India Post) + Shiprocket Serviceability Check
    const handlePincodeChange = async (pinValue: string) => {
        const cleanPin = pinValue.replace(/\D/g, '').slice(0, 6);
        setAddress(prev => ({ ...prev, pincode: cleanPin }));
        setErrors(prev => ({ ...prev, pincode: undefined }));
        setPincodeSuccess(null);
        setPincodeLookupFailed(false);
        setServiceability(null);

        if (cleanPin.length === 6) {
            setPincodeLoading(true);
            try {
                const [postal, ship] = await Promise.all([
                    lookupIndianPincode(cleanPin).catch(() => null),
                    checkShiprocketServiceability(cleanPin, parcelWeightKg, false).catch(() => null),
                ]);

                if (postal && (postal.city || postal.state)) {
                    setAddress(prev => ({
                        ...prev,
                        city: postal.city || prev.city,
                        state: postal.state || prev.state,
                    }));
                    setErrors(prev => ({ ...prev, city: undefined, state: undefined }));
                    setPincodeSuccess(
                        [postal.area && postal.area !== postal.city ? postal.area : '', postal.city, postal.state]
                            .filter(Boolean)
                            .join(', ')
                    );
                    showToast(`Location found: ${postal.city || ''}, ${postal.state || ''}`, 'success');
                } else {
                    setPincodeLookupFailed(true);
                }

                if (ship) {
                    setServiceability(ship);
                    if (!ship.codAvailable && paymentMethod === 'cod') {
                        setPaymentMethod('razorpay');
                    }
                }
            } finally {
                setPincodeLoading(false);
            }
        }
    };

    const guestNeedsEmailOtp = Boolean(
        !user &&
        gatewayConfig.guestVerification?.enabled &&
        (gatewayConfig.guestVerification.mode === 'all' || paymentMethod === 'cod')
    );

    const handleSendGuestOtp = async () => {
        const cleanEmail = customerEmail.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            const msg = 'Please enter a valid email address first.';
            setGuestOtpError(msg);
            showToast(msg, 'error');
            document.getElementById('checkout-email')?.focus();
            return;
        }
        setGuestOtpSending(true);
        setGuestOtpError(null);
        setGuestOtpMessage(null);
        try {
            const res = await sendGuestCheckoutOtp(cleanEmail, address.name);
            setGuestOtpChallenge(res.challengeToken);
            setGuestOtpMessage(res.message);
            showToast('6-digit verification code sent to your email!', 'success');
        } catch (err: any) {
            const msg = err.message || 'Could not send OTP.';
            setGuestOtpError(msg);
            showToast(msg, 'error');
        } finally {
            setGuestOtpSending(false);
        }
    };

    const handleVerifyGuestOtp = async () => {
        if (!guestOtpChallenge || guestOtpInput.trim().length !== 6) {
            const msg = 'Enter the 6-digit code sent to your email.';
            setGuestOtpError(msg);
            showToast(msg, 'error');
            return;
        }
        setGuestOtpVerifying(true);
        setGuestOtpError(null);
        try {
            const res = await verifyGuestCheckoutOtp(customerEmail.trim(), guestOtpInput.trim(), guestOtpChallenge);
            setGuestVerificationToken(res.verificationToken);
            setGuestOtpMessage('Email verified! You can now complete your guest order.');
            showToast('Email verified! You can now complete your order.', 'success');
        } catch (err: any) {
            const msg = err.message || 'Verification failed.';
            setGuestOtpError(msg);
            showToast(msg, 'error');
        } finally {
            setGuestOtpVerifying(false);
        }
    };

    // Client-side address validation with popup toast + auto-scroll/focus
    const validateAddress = (): boolean => {
        const errs: FormErrors = {};
        let firstFieldId: string | null = null;
        const flag = (field: keyof FormErrors, message: string, id: string) => {
            errs[field] = message;
            if (!firstFieldId) firstFieldId = id;
        };

        if (!address.name.trim()) {
            flag('name', 'Please enter your full name to continue', 'checkout-name');
        }
        if (!address.phone.trim()) {
            flag('phone', 'Please enter your 10-digit mobile number', 'checkout-phone');
        } else if (!/^[6-9]\d{9}$/.test(address.phone.replace(/\D/g, ''))) {
            flag('phone', 'Enter a valid 10-digit Indian mobile number', 'checkout-phone');
        }

        if (guestNeedsEmailOtp) {
            if (!customerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
                flag('email', 'Please enter a valid email address', 'checkout-email');
            } else if (!guestVerificationToken) {
                flag('email', 'Please verify your email to continue', 'checkout-email');
            }
        }

        if (!address.pincode.trim()) {
            flag('pincode', 'Please enter your 6-digit pincode', 'checkout-pincode');
        } else if (!/^\d{6}$/.test(address.pincode.trim())) {
            flag('pincode', 'Enter a valid 6-digit delivery pincode', 'checkout-pincode');
        } else if (serviceability && serviceability.serviceable === false) {
            flag('pincode', 'Sorry, delivery is currently unavailable for this pincode', 'checkout-pincode');
        }

        if (!address.city.trim()) {
            flag('city', 'Please enter your city or district', 'checkout-city');
        }
        if (!address.state.trim()) {
            flag('state', 'Please enter your state', 'checkout-state');
        }
        if (!address.street.trim()) {
            flag('street', 'Please enter your house number and street address', 'checkout-street');
        }

        setErrors(errs);
        const firstMessage = Object.values(errs)[0];
        if (firstMessage) {
            showToast(firstMessage, 'warning');
            if (firstFieldId) {
                const el = document.getElementById(firstFieldId);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el?.focus({ preventScroll: true });
            }
            return false;
        }
        return true;
    };

    // Validate & apply coupon code via backend
    const handleApplyCoupon = async () => {
        const cleanCode = couponInput.trim().toUpperCase();
        if (!cleanCode) return;

        setCouponLoading(true);
        setCouponError('');
        try {
            const coupon = await validatePromoCoupon(cleanCode, totalPrice);
            setAppliedCoupon({
                code: coupon.code,
                discountAmount: coupon.discountAmount,
                description: coupon.description,
            });
            setCouponInput(coupon.code);
            showToast(`Code ${coupon.code} applied! You saved ₹${Math.round(coupon.discountAmount)}.`, 'success');
        } catch (err: any) {
            setAppliedCoupon(null);
            const msg = err.message || 'Could not apply coupon';
            setCouponError(msg);
            showToast(msg, 'error');
        } finally {
            setCouponLoading(false);
        }
    };

    const buildOrderPayload = () => ({
        customerName: address.name.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: address.phone.trim(),
        shippingAddress: {
            name: address.name.trim(),
            phone: address.phone.trim(),
            street: address.street.trim(),
            landmark: address.landmark.trim() || undefined,
            city: address.city.trim(),
            state: address.state.trim(),
            pincode: address.pincode.trim(),
            country: 'India',
        },
        items: items.map(item => ({
            productId: item._id || item.id || item.legacyId,
            productName: item.name,
            quantity: item.quantity,
            price: item.selectedColorPrice || item.price,
            selectedColor: item.selectedColor,
        })),
        couponCode: appliedCoupon?.code || undefined,
        userId: user?.id || (user as any)?._id || undefined,
        guestVerificationToken: guestVerificationToken || undefined,
    });

    // Handle Checkout Submission across Razorpay, Direct UPI, and Cash on Delivery
    const handleProceedToPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateAddress()) return;

        setSubmittingOrder(true);
        setErrors({});

        try {
            const payload = buildOrderPayload();

            // ── Flow A: Online Payment (Razorpay) ────────────────────────────
            if (paymentMethod === 'razorpay') {
                const sdkLoaded = await loadRazorpaySdk();
                if (!sdkLoaded || !(window as any).Razorpay) {
                    throw new Error('Could not open online payment. Please check your connection and try again.');
                }

                const rzOrder = await createRazorpayOrder(payload, token);
                trackStoreEvent({
                    eventType: 'payment_pending',
                    cartValue: payableTotal,
                    customerName: payload.customerName,
                    customerEmail: payload.customerEmail,
                    customerPhone: payload.customerPhone,
                    orderNumber: rzOrder.orderNumber,
                    metadata: { paymentMethod: 'razorpay' },
                });

                const options = {
                    key: rzOrder.key,
                    amount: rzOrder.amount,
                    currency: rzOrder.currency || 'INR',
                    name: 'VEDIKA Ayurveda',
                    description: `Order ${rzOrder.orderNumber}`,
                    order_id: rzOrder.razorpayOrderId,
                    prefill: {
                        name: payload.customerName,
                        email: payload.customerEmail || '',
                        contact: payload.customerPhone,
                    },
                    theme: { color: '#87322A' },
                    handler: async (response: {
                        razorpay_order_id: string;
                        razorpay_payment_id: string;
                        razorpay_signature: string;
                    }) => {
                        try {
                            const verified = await verifyRazorpayPayment(
                                {
                                    ...response,
                                    orderId: rzOrder.orderId,
                                },
                                token
                            );
                            setConfirmedItems(
                                items.map(it => ({
                                    name: it.name,
                                    image: (Array.isArray(it.images) && it.images[0]) || it.image || '/images/vedika-logo-dark.jpg',
                                    quantity: it.quantity,
                                    price: it.selectedColorPrice || it.price,
                                    selectedColor: it.selectedColor,
                                }))
                            );
                            setCreatedOrder({
                                ...rzOrder.order,
                                _id: verified.order?._id || rzOrder.orderId,
                                orderNumber: verified.order?.orderNumber || rzOrder.orderNumber,
                                paymentId: response.razorpay_payment_id,
                            });
                            setCompletedMethod('razorpay');
                            setStep('success');
                            clearCart();
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        } catch (verifyErr: any) {
                            setErrors({ general: verifyErr.message || 'Payment verification failed. Please contact support.' });
                        } finally {
                            setSubmittingOrder(false);
                        }
                    },
                    modal: {
                        ondismiss: () => {
                            setSubmittingOrder(false);
                        },
                    },
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.on('payment.failed', async (resp: any) => {
                    await recordRazorpayFailure(
                        { orderId: rzOrder.orderId, reason: resp?.error?.description || 'Payment failed' },
                        token
                    );
                    trackStoreEvent({
                        eventType: 'payment_failed',
                        cartValue: payableTotal,
                        customerName: payload.customerName,
                        customerEmail: payload.customerEmail,
                        customerPhone: payload.customerPhone,
                        orderNumber: rzOrder.orderNumber,
                        metadata: { paymentMethod: 'razorpay', reason: resp?.error?.description || 'Payment failed' },
                    });
                    const failMsg = resp?.error?.description || 'Payment was declined. Please try again or choose Cash on Delivery.';
                    setErrors({ general: failMsg });
                    showToast(failMsg, 'error');
                    setSubmittingOrder(false);
                });
                rzp.open();
                return;
            }

            // ── Flow B: Cash on Delivery (COD) ───────────────────────────────
            if (paymentMethod === 'cod') {
                setConfirmedItems(
                    items.map(it => ({
                        name: it.name,
                        image: (Array.isArray(it.images) && it.images[0]) || it.image || '/images/vedika-logo-dark.jpg',
                        quantity: it.quantity,
                        price: it.selectedColorPrice || it.price,
                        selectedColor: it.selectedColor,
                    }))
                );
                const codRes = await createCodOrder(payload, token);
                setCreatedOrder(codRes.order);
                setCompletedMethod('cod');
                setStep('success');
                clearCart();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            // ── Flow C: Direct Merchant UPI QR & UTR ─────────────────────────
            const order = await createDirectUpiOrder(payload, token);
            setCreatedOrder(order);
            setCompletedMethod('upi');
            setStep('payment');
            clearCart();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err: any) {
            setErrors({ general: err.message || 'Unable to place order. Please try again.' });
        } finally {
            if (paymentMethod !== 'razorpay') {
                setSubmittingOrder(false);
            }
        }
    };

    // Handle 12-Digit UTR submission
    const handleSubmitUtr = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanUtr = utr.trim().replace(/\s/g, '');

        if (!cleanUtr || cleanUtr.length < 12) {
            setUtrError('Please enter a valid 12-digit UPI / UTR transaction reference number.');
            return;
        }

        setSubmittingUtr(true);
        setUtrError('');

        try {
            await submitDirectUpiUtr(createdOrder._id || createdOrder.orderNumber, cleanUtr);
            setStep('success');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err: any) {
            setUtrError(err.message || 'Failed to submit UTR. Please try again.');
        } finally {
            setSubmittingUtr(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2000);
    };

    const copyAmountToClipboard = (amt: number | string) => {
        navigator.clipboard.writeText(String(amt));
        setCopiedAmount(true);
        setTimeout(() => setCopiedAmount(false), 2000);
    };

    const activeTotal = createdOrder?.totalAmount || totalPrice;
    const upiPayLink = createdOrder?.upiPaymentUri || `upi://pay?pa=${upiConfig.upiId}&pn=${encodeURIComponent(upiConfig.displayName)}&am=${activeTotal}&cu=INR&tn=${encodeURIComponent('Order ' + (createdOrder?.orderNumber || ''))}`;

    const dynamicQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(upiPayLink)}&color=87-32-24`;
    const officialQrImageUrl = upiConfig.qrImage || '/images/vedika-upi-qr.jpeg';
    const codAllowedForAmount = gatewayConfig.cod.enabled && payableTotal <= gatewayConfig.cod.maxOrderAmount;
    const codAllowedForPincode = !serviceability || serviceability.codAvailable !== false;

    if (items.length === 0 && step === 'address') {
        return (
            <div className="min-h-screen pt-24 sm:pt-28 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
                <div className="max-w-xl mx-auto px-4 text-center py-20">
                    <div className="w-16 h-16 rounded-full bg-[#87322A]/10 text-[#87322A] dark:text-[#D4AF37] flex items-center justify-center mx-auto mb-4">
                        <Sparkles className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold font-['Cormorant_Garamond'] mb-3">Your Cart is Empty</h2>
                    <p className="text-sm text-[#191614]/60 dark:text-white/60 mb-6">
                        Please select from our authentic Ayurvedic formulations before proceeding to checkout.
                    </p>
                    <Button onClick={() => navigate('/collections')} className="bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl px-6 py-2.5">
                        Browse Collections
                    </Button>
                </div>
            </div>
        );
    }

    const ctaLabel = () => {
        if (submittingOrder) {
            if (paymentMethod === 'razorpay') return 'Opening payment...';
            if (paymentMethod === 'cod') return 'Placing your order...';
            return 'Processing...';
        }
        if (paymentMethod === 'razorpay') return `Pay Online • ₹${Math.round(payableTotal).toLocaleString('en-IN')}`;
        if (paymentMethod === 'cod') return `Place Order (COD) • ₹${Math.round(payableTotal).toLocaleString('en-IN')}`;
        return `Continue • ₹${Math.round(payableTotal).toLocaleString('en-IN')}`;
    };

    return (
        <div className="min-h-screen pt-[74px] sm:pt-24 pb-20 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">

                {/* Back Link & Navigation Bar */}
                <div className="mb-5 flex items-center justify-between">
                    <button
                        onClick={() => {
                            if (step === 'payment') setStep('address');
                            else navigate('/cart');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#6A5B4E] dark:text-white/70 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {step === 'payment' ? 'Delivery' : 'Back to Bag'}
                    </button>

                    <div className="flex items-center gap-1.5 text-xs text-[#6A5B4E] dark:text-white/60">
                        <Lock className="w-3 h-3 text-[#9A6E26] dark:text-[#E2BE74]" />
                        <span className="uppercase tracking-[0.12em]">Checkout</span>
                    </div>
                </div>

                {/* Clean Single-Line Step Indicator */}
                <div className="mb-7 max-w-md mx-auto">
                    <div className="grid grid-cols-3 gap-3 text-center text-[11px] tracking-[0.06em] whitespace-nowrap">
                        <div className={`pb-2 border-b-[1.5px] transition-colors ${step === 'address' ? 'border-[#87322A] text-[#191614] font-semibold dark:text-white dark:border-[#E2BE74]' : 'border-emerald-700 text-emerald-700 dark:text-emerald-400'}`}>
                            1. Delivery
                        </div>
                        <div className={`pb-2 border-b-[1.5px] transition-colors ${step === 'payment' ? 'border-[#87322A] text-[#191614] font-semibold dark:text-white dark:border-[#E2BE74]' : step === 'success' ? 'border-emerald-700 text-emerald-700' : 'border-[#E0D2BA] dark:border-gray-800 text-[#9C8C7C]'}`}>
                            2. Payment
                        </div>
                        <div className={`pb-2 border-b-[1.5px] transition-colors ${step === 'success' ? 'border-emerald-700 text-emerald-700 font-semibold' : 'border-[#E0D2BA] dark:border-gray-800 text-[#9C8C7C]'}`}>
                            3. Confirmed
                        </div>
                    </div>
                </div>

                {/* Step 1: Delivery & Payment */}
                {step === 'address' && (
                    <div>
                        <div className="mb-6 pb-4 border-b border-[#E3D5BE] dark:border-white/10">
                            <h1
                                className="text-[32px] sm:text-5xl font-medium tracking-tight text-[#191614] dark:text-white leading-none"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                Checkout
                            </h1>
                        </div>

                        {errors.general && (
                            <div className="mb-6 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                {errors.general}
                            </div>
                        )}

                        {/* Open Mobile Collapsible Order Summary */}
                        <div className="lg:hidden mb-6 border-b border-[#E3D5BE] dark:border-white/10 pb-4">
                            <button
                                type="button"
                                onClick={() => setShowMobileSummary(!showMobileSummary)}
                                className="w-full py-1 flex items-center justify-between text-left"
                            >
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xs uppercase tracking-[0.14em] text-[#6A5B4E] dark:text-white/60">Total</span>
                                    <span className="text-xl font-semibold text-[#191614] dark:text-white tabular-nums">
                                        ₹{Math.round(payableTotal).toLocaleString('en-IN')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1 text-xs font-medium text-[#87322A] dark:text-[#E2BE74]">
                                    <span>{showMobileSummary ? 'Hide items' : `${items.reduce((s, i) => s + i.quantity, 0)} ${items.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'items'}`}</span>
                                    {showMobileSummary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                            </button>

                            {showMobileSummary && (
                                <div className="mt-3 pt-3 border-t border-[#E3D5BE]/70 dark:border-white/10 space-y-2.5">
                                    {items.map((item) => (
                                        <div key={item.cartItemId || item._id || item.id} className="flex items-center justify-between gap-3 text-xs">
                                            <div className="min-w-0">
                                                <p className="font-medium text-[#191614] dark:text-white truncate">{item.name}</p>
                                                <p className="text-[#8C7B6B]">Qty {item.quantity}</p>
                                            </div>
                                            <p className="font-semibold text-[#191614] dark:text-white tabular-nums">
                                                ₹{Math.round((item.selectedColorPrice || item.price) * item.quantity).toLocaleString('en-IN')}
                                            </p>
                                        </div>
                                    ))}
                                    <div className="pt-2.5 border-t border-[#E3D5BE]/60 dark:border-white/10 flex gap-2">
                                        <input
                                            type="text"
                                            value={couponInput}
                                            onChange={(e) => {
                                                setCouponInput(e.target.value.toUpperCase());
                                                setCouponError('');
                                            }}
                                            placeholder="Coupon code"
                                            className="flex-1 min-w-0 px-0 py-2 bg-transparent border-b border-[#D8C7AC] dark:border-white/20 text-base sm:text-xs uppercase tracking-wider focus:outline-none focus:border-[#87322A] rounded-none"
                                        />
                                        {appliedCoupon ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAppliedCoupon(null);
                                                    setCouponInput('');
                                                }}
                                                className="px-3 py-1.5 text-xs font-medium text-[#87322A]"
                                            >
                                                Remove
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleApplyCoupon}
                                                disabled={couponLoading || !couponInput.trim()}
                                                className="px-4 py-1.5 rounded-full text-xs font-medium border border-[#87322A]/45 text-[#87322A] dark:text-[#E2BE74] disabled:opacity-40"
                                            >
                                                {couponLoading ? '...' : 'Apply'}
                                            </button>
                                        )}
                                    </div>
                                    {couponError && <p className="text-[11px] text-[#87322A]">{couponError}</p>}
                                    {appliedCoupon && (
                                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                                            {appliedCoupon.code} applied (-₹{Math.round(appliedCoupon.discountAmount)})
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="lg:grid lg:grid-cols-12 lg:gap-12">
                            {/* Open Editorial Form Column */}
                            <div className="lg:col-span-7">
                                <form onSubmit={handleProceedToPayment} noValidate className="space-y-5 font-['Plus_Jakarta_Sans']">
                                    {/* Full Name & Mobile */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                                Full Name *
                                            </label>
                                            <input
                                                id="checkout-name"
                                                type="text"
                                                autoComplete="name"
                                                value={address.name}
                                                onChange={(e) => setAddress(prev => ({ ...prev, name: e.target.value }))}
                                                placeholder="Priya Sharma"
                                                className={`w-full px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.name ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                                Mobile Number *
                                            </label>
                                            <input
                                                id="checkout-phone"
                                                type="tel"
                                                inputMode="tel"
                                                autoComplete="tel"
                                                value={address.phone}
                                                onChange={(e) => setAddress(prev => ({ ...prev, phone: e.target.value }))}
                                                placeholder="10-digit mobile number"
                                                maxLength={10}
                                                className={`w-full px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.phone ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            {errors.phone && <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>}
                                        </div>
                                    </div>

                                    {/* Email (+ Guest OTP Verification when enabled) */}
                                    <div>
                                        <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                            Email Address{guestNeedsEmailOtp ? ' *' : ''}
                                        </label>
                                        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                                            <input
                                                id="checkout-email"
                                                type="email"
                                                autoComplete="email"
                                                value={customerEmail}
                                                onChange={(e) => {
                                                    setCustomerEmail(e.target.value);
                                                    setGuestVerificationToken(null);
                                                    setGuestOtpChallenge(null);
                                                    setGuestOtpInput('');
                                                    setGuestOtpMessage(null);
                                                    setGuestOtpError(null);
                                                    setErrors(prev => ({ ...prev, email: undefined }));
                                                }}
                                                placeholder="you@example.com"
                                                className={`flex-1 px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.email ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            {guestNeedsEmailOtp && !guestVerificationToken && (
                                                <button
                                                    type="button"
                                                    onClick={handleSendGuestOtp}
                                                    disabled={guestOtpSending || !customerEmail.trim()}
                                                    className="px-4 py-2 rounded-full border border-[#87322A]/50 text-[#87322A] dark:text-[#E2BE74] hover:bg-[#87322A] hover:text-white text-xs font-medium whitespace-nowrap disabled:opacity-40 transition-colors"
                                                >
                                                    {guestOtpSending ? 'Sending...' : guestOtpChallenge ? 'Resend Code' : 'Verify Email'}
                                                </button>
                                            )}
                                            {guestNeedsEmailOtp && guestVerificationToken && (
                                                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-semibold whitespace-nowrap pb-2">
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    Verified
                                                </span>
                                            )}
                                        </div>

                                        {guestNeedsEmailOtp && guestOtpChallenge && !guestVerificationToken && (
                                            <div className="mt-3 pt-2 flex items-center gap-3">
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={guestOtpInput}
                                                    onChange={(e) => setGuestOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                    placeholder="6-digit code"
                                                    maxLength={6}
                                                    className="flex-1 px-0 py-2 bg-transparent border-b border-[#C69745] text-base font-mono tracking-widest focus:outline-none rounded-none"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleVerifyGuestOtp}
                                                    disabled={guestOtpVerifying || guestOtpInput.length !== 6}
                                                    className="px-5 py-2 rounded-full bg-[#87322A] hover:bg-[#72251F] text-white text-xs font-medium disabled:opacity-40"
                                                >
                                                    {guestOtpVerifying ? 'Checking...' : 'Confirm'}
                                                </button>
                                            </div>
                                        )}

                                        {guestOtpMessage && <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">{guestOtpMessage}</p>}
                                        {(guestOtpError || errors.email) && (
                                            <p className="text-[11px] text-red-500 mt-1">{guestOtpError || errors.email}</p>
                                        )}
                                    </div>

                                    {/* Pincode with auto-fill */}
                                    <div>
                                        <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                            Pincode *
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="checkout-pincode"
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete="postal-code"
                                                value={address.pincode}
                                                onChange={(e) => handlePincodeChange(e.target.value)}
                                                placeholder="6-digit pincode"
                                                maxLength={6}
                                                className={`w-full px-0 py-2.5 pr-8 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.pincode ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            <div className="absolute right-0 top-1/2 -translate-y-1/2">
                                                {pincodeLoading && <Loader2 className="h-4 w-4 animate-spin text-[#87322A]" />}
                                                {pincodeSuccess && !pincodeLoading && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                                            </div>
                                        </div>
                                        {pincodeLoading && (
                                            <p className="text-[11px] text-[#8C7B6B] mt-1">
                                                Checking pincode...
                                            </p>
                                        )}
                                        {pincodeSuccess && !pincodeLoading && (
                                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1">
                                                <MapPin className="h-3 w-3 shrink-0" />
                                                {pincodeSuccess}
                                            </p>
                                        )}
                                        {pincodeLookupFailed && !pincodeLoading && !errors.pincode && (
                                            <p className="text-[11px] text-[#9A6E26] mt-1">
                                                Please enter city and state below.
                                            </p>
                                        )}
                                        {serviceability && (
                                            <p className={`mt-1.5 text-[11px] flex items-center gap-1.5 ${serviceability.serviceable
                                                ? 'text-[#5C4E42] dark:text-white/70'
                                                : 'text-red-600 dark:text-red-400'
                                                }`}>
                                                <Truck className="w-3.5 h-3.5 shrink-0 text-[#9A6E26]" />
                                                {serviceability.serviceable ? (
                                                    <span>
                                                        Estimated delivery: <strong>{serviceability.estimatedDays}</strong>
                                                        {serviceability.codAvailable ? ' · COD available' : ' · Prepaid only'}
                                                    </span>
                                                ) : (
                                                    <span>Delivery is currently unavailable for this pincode.</span>
                                                )}
                                            </p>
                                        )}
                                        {errors.pincode && <p className="text-[11px] text-red-500 mt-1">{errors.pincode}</p>}
                                    </div>

                                    {/* City & State (2-col on mobile too — cleaner & shorter) */}
                                    <div className="grid grid-cols-2 gap-4 sm:gap-5">
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                                City *
                                            </label>
                                            <input
                                                id="checkout-city"
                                                type="text"
                                                autoComplete="address-level2"
                                                value={address.city}
                                                onChange={(e) => setAddress(prev => ({ ...prev, city: e.target.value }))}
                                                placeholder="City"
                                                className={`w-full px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.city ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            {errors.city && <p className="text-[11px] text-red-500 mt-1">{errors.city}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                                State *
                                            </label>
                                            <input
                                                id="checkout-state"
                                                type="text"
                                                autoComplete="address-level1"
                                                value={address.state}
                                                onChange={(e) => setAddress(prev => ({ ...prev, state: e.target.value }))}
                                                placeholder="State"
                                                className={`w-full px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.state ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                            />
                                            {errors.state && <p className="text-[11px] text-red-500 mt-1">{errors.state}</p>}
                                        </div>
                                    </div>

                                    {/* Street Address */}
                                    <div>
                                        <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                            Address *
                                        </label>
                                        <input
                                            id="checkout-street"
                                            type="text"
                                            autoComplete="street-address"
                                            value={address.street}
                                            onChange={(e) => setAddress(prev => ({ ...prev, street: e.target.value }))}
                                            placeholder="Flat, house no., street"
                                            className={`w-full px-0 py-2.5 bg-transparent border-b text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none rounded-none transition-colors ${errors.street ? 'border-red-500' : 'border-[#D8C7AC] dark:border-white/20 focus:border-[#87322A] dark:focus:border-[#E2BE74]'}`}
                                        />
                                        {errors.street && <p className="text-[11px] text-red-500 mt-1">{errors.street}</p>}
                                    </div>

                                    {/* Landmark */}
                                    <div>
                                        <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A6A5C] dark:text-white/60 mb-1">
                                            Landmark (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            value={address.landmark}
                                            onChange={(e) => setAddress(prev => ({ ...prev, landmark: e.target.value }))}
                                            placeholder="Nearby landmark"
                                            className="w-full px-0 py-2.5 bg-transparent border-b border-[#D8C7AC] dark:border-white/20 text-base sm:text-sm text-[#191614] dark:text-white placeholder:text-[#A99988] focus:outline-none focus:border-[#87322A] dark:focus:border-[#E2BE74] rounded-none transition-colors"
                                        />
                                    </div>

                                    {/* Payment Method Selection — Minimal Luxury Rows */}
                                    <div className="pt-6">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A6E26] dark:text-[#E2BE74] mb-3">
                                            Payment
                                        </p>

                                        <div className="divide-y divide-[#E3D5BE] dark:divide-white/10 border-t border-b border-[#E3D5BE] dark:border-white/10">
                                            {gatewayConfig.razorpay.enabled && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPaymentMethod('razorpay')}
                                                    className="w-full py-4 text-left flex items-center justify-between gap-3 transition-colors"
                                                >
                                                    <div className="flex items-center gap-3.5">
                                                        <CreditCard className={`w-4 h-4 shrink-0 ${paymentMethod === 'razorpay' ? 'text-[#87322A] dark:text-[#E2BE74]' : 'text-[#9C8C7C]'}`} />
                                                        <div>
                                                            <p className="text-sm font-semibold text-[#191614] dark:text-white">
                                                                Pay Online
                                                            </p>
                                                            <p className="text-[11px] text-[#7A6A5C] dark:text-white/60">
                                                                UPI, Cards &amp; NetBanking
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 ${paymentMethod === 'razorpay' ? 'border-[#87322A] dark:border-[#E2BE74]' : 'border-[#CBBBA0]'}`}>
                                                        {paymentMethod === 'razorpay' && <div className="w-2 h-2 rounded-full bg-[#87322A] dark:bg-[#E2BE74]" />}
                                                    </div>
                                                </button>
                                            )}

                                            {gatewayConfig.cod.enabled && (
                                                <button
                                                    type="button"
                                                    disabled={!codAllowedForAmount || !codAllowedForPincode}
                                                    onClick={() => setPaymentMethod('cod')}
                                                    className={`w-full py-4 text-left flex items-center justify-between gap-3 transition-colors ${!codAllowedForAmount || !codAllowedForPincode ? 'opacity-45 cursor-not-allowed' : ''}`}
                                                >
                                                    <div className="flex items-center gap-3.5">
                                                        <Banknote className={`w-4 h-4 shrink-0 ${paymentMethod === 'cod' ? 'text-[#87322A] dark:text-[#E2BE74]' : 'text-[#9C8C7C]'}`} />
                                                        <div>
                                                            <p className="text-sm font-semibold text-[#191614] dark:text-white">Cash on Delivery</p>
                                                            <p className="text-[11px] text-[#7A6A5C] dark:text-white/60">
                                                                {!codAllowedForAmount
                                                                    ? `Available up to ₹${gatewayConfig.cod.maxOrderAmount}`
                                                                    : !codAllowedForPincode
                                                                        ? 'Not available at this pincode'
                                                                        : 'Pay at your doorstep'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 ${paymentMethod === 'cod' ? 'border-[#87322A] dark:border-[#E2BE74]' : 'border-[#CBBBA0]'}`}>
                                                        {paymentMethod === 'cod' && <div className="w-2 h-2 rounded-full bg-[#87322A] dark:bg-[#E2BE74]" />}
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submittingOrder}
                                        className="w-full min-h-[52px] rounded-full bg-[#87322A] hover:bg-[#72251F] text-white text-[15px] font-medium tracking-wide shadow-[0_8px_24px_rgba(135,50,42,0.24)] transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
                                    >
                                        {submittingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                                        <span>{ctaLabel()}</span>
                                    </button>
                                </form>
                            </div>

                            {/* Open Editorial Summary (Desktop Sidebar) */}
                            <div className="hidden lg:block lg:col-span-5 lg:border-l lg:border-[#E3D5BE] dark:lg:border-white/10 lg:pl-10">
                                <div className="sticky top-28 space-y-5">
                                    <h2
                                        className="text-3xl font-medium text-[#191614] dark:text-white"
                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                    >
                                        Order Summary
                                    </h2>

                                    <div className="divide-y divide-[#E3D5BE]/70 dark:divide-white/10 max-h-72 overflow-y-auto">
                                        {items.map((item) => (
                                            <div key={item.cartItemId || item._id || item.id} className="py-3 flex items-center gap-3 text-sm">
                                                <img
                                                    src={(Array.isArray(item.images) && item.images[0]) || item.image || '/images/vedika-logo-dark.jpg'}
                                                    alt={item.name}
                                                    className="h-12 w-12 rounded-xl object-cover bg-[#EFE4D4] shrink-0"
                                                    onError={(e) => { e.currentTarget.src = '/images/vedika-logo-dark.jpg'; }}
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-medium text-[#191614] dark:text-white truncate">{item.name}</p>
                                                    <p className="text-xs text-[#8C7B6B]">Qty {item.quantity}</p>
                                                </div>
                                                <p className="font-medium text-[#191614] dark:text-white tabular-nums">
                                                    ₹{Math.round((item.selectedColorPrice || item.price) * item.quantity).toLocaleString('en-IN')}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Coupon Code */}
                                    <div className="pt-3 border-t border-[#E3D5BE] dark:border-white/10">
                                        <div className="flex items-end gap-3">
                                            <input
                                                type="text"
                                                value={couponInput}
                                                onChange={(e) => {
                                                    setCouponInput(e.target.value.toUpperCase());
                                                    setCouponError('');
                                                }}
                                                placeholder="Coupon code"
                                                className="flex-1 min-w-0 px-0 py-2 bg-transparent border-b border-[#D8C7AC] dark:border-white/20 text-xs uppercase tracking-wider focus:outline-none focus:border-[#87322A] rounded-none"
                                            />
                                            {appliedCoupon ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAppliedCoupon(null);
                                                        setCouponInput('');
                                                    }}
                                                    className="text-xs font-medium text-[#87322A] pb-2"
                                                >
                                                    Remove
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={handleApplyCoupon}
                                                    disabled={couponLoading || !couponInput.trim()}
                                                    className="px-4 py-1.5 rounded-full text-xs font-medium border border-[#87322A]/45 text-[#87322A] dark:text-[#E2BE74] hover:bg-[#87322A] hover:text-white disabled:opacity-40 transition-colors"
                                                >
                                                    {couponLoading ? '...' : 'Apply'}
                                                </button>
                                            )}
                                        </div>
                                        {couponError && <p className="text-[11px] text-[#87322A] mt-1">{couponError}</p>}
                                        {appliedCoupon && (
                                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 font-medium">
                                                {appliedCoupon.code} applied (-₹{Math.round(appliedCoupon.discountAmount)})
                                            </p>
                                        )}
                                    </div>

                                    <div className="pt-3 space-y-2.5 text-sm">
                                        <div className="flex justify-between text-[#5C4E42] dark:text-white/70">
                                            <span>Subtotal</span>
                                            <span className="font-medium text-[#191614] dark:text-white tabular-nums">₹{Math.round(totalPrice).toLocaleString('en-IN')}</span>
                                        </div>
                                        {appliedCoupon && (
                                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                                <span>{appliedCoupon.code}</span>
                                                <span className="font-medium tabular-nums">-₹{Math.round(appliedCoupon.discountAmount).toLocaleString('en-IN')}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-[#5C4E42] dark:text-white/70">
                                            <span>Shipping</span>
                                            <span className="font-medium text-emerald-700 dark:text-emerald-400">Complimentary</span>
                                        </div>
                                        <div className="border-t border-[#E3D5BE] dark:border-white/10 pt-3 flex justify-between items-baseline">
                                            <span className="text-sm font-semibold uppercase tracking-[0.14em] text-[#191614] dark:text-white">Total</span>
                                            <span className="text-2xl font-semibold text-[#191614] dark:text-white tabular-nums">
                                                ₹{Math.round(payableTotal).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 2: Direct UPI QR & UTR Submission */}
                {step === 'payment' && createdOrder && (
                    <div className="max-w-2xl mx-auto">
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#87322A]/10 text-[#87322A] dark:bg-amber-900/30 dark:text-amber-300 mb-2">
                                <QrCode className="w-3.5 h-3.5" />
                                Step 2: Instant UPI Payment
                            </div>
                            <h1 className="text-2xl sm:text-4xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white">
                                Scan & Pay with Any UPI App
                            </h1>
                            <p className="text-xs sm:text-sm text-[#191614]/60 dark:text-white/60 mt-1">
                                Order ID: <span className="font-bold text-[#87322A] dark:text-[#D4AF37]">{createdOrder.orderNumber}</span> • Total Amount: <span className="font-bold text-[#87322A] dark:text-[#D4AF37]">₹{createdOrder.totalAmount}</span>
                            </p>
                        </div>

                        <Card className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#1A1715] shadow-lg overflow-hidden">
                            <CardContent className="p-4 sm:p-8">

                                {/* UPI App Direct Action */}
                                <div className="mb-6">
                                    <a
                                        href={upiPayLink}
                                        className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-[#87322A] to-[#6d241d] hover:from-[#72251F] hover:to-[#571913] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.99]"
                                    >
                                        <Smartphone className="h-5 w-5" />
                                        <span>Tap to Pay ₹{createdOrder.totalAmount} in UPI App</span>
                                        <ExternalLink className="h-4 w-4 ml-1 opacity-80" />
                                    </a>
                                    <p className="text-center text-[11px] text-[#191614]/55 dark:text-white/55 mt-1.5">
                                        If your app shows a &ldquo;not a merchant&rdquo; warning, scan/save the QR or copy the UPI ID &amp; amount below.
                                    </p>
                                </div>

                                {/* QR Mode Switch Tabs */}
                                <div className="flex rounded-xl bg-[#FAF5EE] dark:bg-[#12100E] p-1 border border-[#E8DCC8] dark:border-gray-800 mb-6">
                                    <button
                                        type="button"
                                        onClick={() => setQrMode('official')}
                                        className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${qrMode === 'official' ? 'bg-[#87322A] text-white shadow-sm' : 'text-[#191614]/70 dark:text-white/70 hover:text-[#87322A]'}`}
                                    >
                                        Official Vedika QR Standee
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQrMode('dynamic')}
                                        className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${qrMode === 'dynamic' ? 'bg-[#87322A] text-white shadow-sm' : 'text-[#191614]/70 dark:text-white/70 hover:text-[#87322A]'}`}
                                    >
                                        Exact Amount QR (₹{createdOrder.totalAmount})
                                    </button>
                                </div>

                                {/* QR Code Display Card */}
                                <div className="bg-[#FAF5EE] dark:bg-[#12100E] p-4 sm:p-6 rounded-2xl border border-[#E8DCC8] dark:border-gray-800 flex flex-col items-center justify-center mb-6">
                                    {qrMode === 'official' ? (
                                        <div className="relative group max-w-[280px] sm:max-w-[320px] rounded-2xl overflow-hidden shadow-md border-2 border-[#C69745]/30 bg-white">
                                            <img
                                                src={officialQrImageUrl}
                                                alt="Official Vedika Ayurveda UPI QR Standee"
                                                className="w-full h-auto object-contain cursor-pointer transition-transform group-hover:scale-[1.02]"
                                                onClick={() => setIsQrModalOpen(true)}
                                            />
                                            <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm text-white text-[10px] px-2 py-1 rounded-md flex items-center gap-1 pointer-events-none">
                                                <Eye className="w-3 h-3" />
                                                <span>Tap to Zoom</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-white rounded-2xl shadow-md border border-[#E8DCC8]">
                                            <img
                                                src={dynamicQrCodeUrl}
                                                alt="Dynamic UPI QR Code"
                                                className="w-60 h-60 object-contain mx-auto"
                                            />
                                        </div>
                                    )}

                                    <div className="mt-4 flex flex-wrap gap-2 justify-center">
                                        <a
                                            href={officialQrImageUrl}
                                            download="Vedika-Ayurveda-UPI-QR.jpeg"
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-semibold text-[#87322A] dark:text-[#D4AF37] hover:bg-[#FAF5EE] transition-colors"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Save QR to Photos
                                        </a>

                                        <button
                                            type="button"
                                            onClick={() => copyAmountToClipboard(createdOrder.totalAmount)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-semibold hover:bg-[#FAF5EE] transition-colors"
                                        >
                                            {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                            <span>{copiedAmount ? 'Amount Copied!' : `Copy ₹${createdOrder.totalAmount}`}</span>
                                        </button>
                                    </div>

                                    <p className="text-xs text-[#191614]/60 dark:text-white/60 mt-3 flex items-center gap-1.5 text-center">
                                        <QrCode className="h-4 w-4 text-[#87322A] flex-shrink-0" />
                                        Scan with camera or UPI scanner in Google Pay, PhonePe, Paytm, or CRED
                                    </p>
                                </div>

                                {/* UPI VPA Copy Bar */}
                                <div className="mb-6 p-3.5 rounded-xl bg-[#FAF5EE] dark:bg-[#12100E] border border-[#E8DCC8] dark:border-gray-800 flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] uppercase font-bold tracking-wider text-[#191614]/50 dark:text-white/50">Vedika UPI ID</p>
                                        <p className="text-sm sm:text-base font-bold text-[#87322A] dark:text-[#D4AF37] break-all">{upiConfig.upiId}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(upiConfig.upiId)}
                                        className="px-3 py-2 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1.5 transition-colors flex-shrink-0 ml-3"
                                    >
                                        {copiedUpi ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                        <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                                    </button>
                                </div>

                                {/* Step 3: UTR Submission Form */}
                                <div className="pt-6 border-t border-[#E8DCC8] dark:border-gray-800">
                                    <div className="mb-4">
                                        <h3 className="text-base sm:text-lg font-bold text-[#191614] dark:text-white">
                                            Step 3: Enter 12-Digit UTR / Transaction Reference
                                        </h3>
                                        <p className="text-xs text-[#191614]/60 dark:text-white/60 mt-0.5">
                                            After completing the payment in your UPI app, enter the 12-digit UTR/Ref No. from the receipt to confirm your order.
                                        </p>
                                    </div>

                                    <form onSubmit={handleSubmitUtr} className="space-y-4 font-['Plus_Jakarta_Sans']">
                                        <div>
                                            <input
                                                type="text"
                                                value={utr}
                                                onChange={(e) => {
                                                    setUtr(e.target.value.replace(/[^a-zA-Z0-9]/g, ''));
                                                    setUtrError('');
                                                }}
                                                placeholder="e.g. 423456789012"
                                                maxLength={22}
                                                className={`w-full px-4 py-3.5 rounded-xl border text-base font-mono tracking-wider bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${utrError ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                            />
                                            {utrError && <p className="text-xs text-red-500 mt-1">{utrError}</p>}
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={submittingUtr || utr.trim().length < 12}
                                            className="w-full h-12 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-base font-semibold rounded-xl shadow-md transition-all"
                                        >
                                            {submittingUtr ? (
                                                <span className="flex items-center gap-2">
                                                    <Loader2 className="h-5 w-5 animate-spin" />
                                                    Verifying UTR Reference...
                                                </span>
                                            ) : (
                                                'Submit UTR & Confirm Order'
                                            )}
                                        </Button>
                                    </form>

                                    <div className="mt-4 pt-3 border-t border-[#E8DCC8]/60 dark:border-gray-800">
                                        <button
                                            type="button"
                                            onClick={() => setShowUtrGuide(!showUtrGuide)}
                                            className="flex items-center gap-1.5 text-xs text-[#87322A] dark:text-[#D4AF37] font-semibold hover:underline"
                                        >
                                            <HelpCircle className="w-3.5 h-3.5" />
                                            <span>Where do I find my 12-digit UTR number?</span>
                                            {showUtrGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                        </button>

                                        {showUtrGuide && (
                                            <div className="mt-3 p-3.5 rounded-xl bg-[#FAF5EE] dark:bg-[#12100E] border border-[#E8DCC8] dark:border-gray-800 text-xs text-[#191614]/80 dark:text-white/80 space-y-2 animate-in fade-in">
                                                <p><strong>Google Pay:</strong> Open payment &gt; scroll down to <strong>UPI transaction ID</strong> (12 digits starting with numbers like 4xxx).</p>
                                                <p><strong>PhonePe:</strong> Open payment receipt &gt; under 'Debited from', look for <strong>UTR: 4xxxxxxxxxxx</strong>.</p>
                                                <p><strong>Paytm:</strong> Open Passbook &gt; select transaction &gt; look for <strong>UPI Ref No.</strong></p>
                                                <p><strong>CRED:</strong> Tap payment details &gt; copy <strong>Bank Reference / UTR</strong>.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Step 3: Vedika Signature Order Confirmation */}
                {step === 'success' && createdOrder && (() => {
                    const isUpiFailed = completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_FAILED';
                    const isUpiPending = completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_VERIFICATION';
                    const firstName = (address.name || 'Friend').trim().split(/\s+/)[0];
                    const orderNo = createdOrder.orderNumber || '';
                    const waLink = `https://wa.me/919380164882?text=${encodeURIComponent(`Hi Vedika! Please send packing & delivery updates for my order ${orderNo}.`)}`;
                    const etaText = serviceability?.estimatedDays || '3–7 business days';

                    return (
                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="max-w-2xl mx-auto font-['Plus_Jakarta_Sans']"
                        >
                            <div className="relative overflow-hidden rounded-[28px] border border-[#E5D5B9] dark:border-[#C69745]/30 bg-[#FFFCF8] dark:bg-[#191614] shadow-[0_24px_70px_rgba(25,22,20,0.12)]">
                                {/* Vermilion & Gold Top Accent */}
                                <div className="h-1.5 w-full bg-gradient-to-r from-[#87322A] via-[#C69745] to-[#87322A]" />

                                {/* Editorial Celebration Header */}
                                <div
                                    className="relative px-5 pt-8 pb-7 sm:px-10 sm:pt-10 sm:pb-8 text-center border-b border-[#EFE3D0] dark:border-white/10"
                                    style={{
                                        background: isUpiFailed
                                            ? 'radial-gradient(circle at 50% 0%, rgba(220,38,38,0.10) 0%, rgba(255,252,248,0) 65%)'
                                            : isUpiPending
                                                ? 'radial-gradient(circle at 50% 0%, rgba(198,151,69,0.16) 0%, rgba(255,252,248,0) 65%)'
                                                : 'radial-gradient(circle at 50% 0%, rgba(198,151,69,0.20) 0%, rgba(135,50,42,0.04) 40%, rgba(255,252,248,0) 72%)',
                                    }}
                                >
                                    {/* Vedika Seal Logo */}
                                    <motion.div
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ delay: 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                        className="mx-auto mb-5 relative w-fit"
                                    >
                                        <picture>
                                            <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                                            <img
                                                src="/images/vedika-logo-dark.jpg"
                                                alt="VEDIKA Ayurveda"
                                                className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C69745] shadow-[0_10px_30px_rgba(198,151,69,0.3)]"
                                            />
                                        </picture>
                                        <motion.span
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.28, type: 'spring', stiffness: 320, damping: 18 }}
                                            className={`absolute -right-1.5 -bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full ring-2 ring-[#FFFCF8] dark:ring-[#191614] text-white ${
                                                isUpiFailed
                                                    ? 'bg-red-600'
                                                    : isUpiPending
                                                        ? 'bg-amber-600'
                                                        : 'bg-emerald-600'
                                            }`}
                                        >
                                            {isUpiFailed ? (
                                                <AlertCircle className="h-4 w-4" />
                                            ) : isUpiPending ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            ) : (
                                                <Check className="h-4 w-4 stroke-[3]" />
                                            )}
                                        </motion.span>
                                    </motion.div>

                                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74] mb-2">
                                        {isUpiFailed
                                            ? 'Action Needed'
                                            : isUpiPending
                                                ? 'Awaiting Confirmation'
                                                : 'Vedika Ayurveda • Order Confirmed'}
                                    </p>

                                    <h1
                                        className="text-3xl sm:text-4xl font-semibold text-[#191614] dark:text-[#FAF5EE] leading-tight"
                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                    >
                                        {isUpiFailed
                                            ? 'We Could Not Verify This Payment'
                                            : isUpiPending
                                                ? 'Holding Your Ritual Carefully'
                                                : completedMethod === 'cod'
                                                    ? `Your Ritual Is Reserved, ${firstName}.`
                                                    : `Your Ritual Is Confirmed, ${firstName}.`}
                                    </h1>

                                    <p className="mt-2.5 text-xs sm:text-sm text-[#5C4E42] dark:text-white/70 max-w-md mx-auto leading-relaxed">
                                        {isUpiFailed
                                            ? 'Please message us on WhatsApp with your payment screenshot so our team can assist right away.'
                                            : isUpiPending
                                                ? 'This screen updates automatically the moment your payment is confirmed.'
                                                : 'Thank you for shopping with Vedika. We are preparing your order with care.'}
                                    </p>

                                    {/* 1-Tap Order Number Pill */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(orderNo);
                                            setCopiedOrderNo(true);
                                            window.setTimeout(() => setCopiedOrderNo(false), 2000);
                                        }}
                                        className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#C69745]/50 bg-white dark:bg-[#12100E] px-4 py-2 text-xs font-semibold text-[#191614] dark:text-[#FAF5EE] shadow-sm transition-all hover:border-[#87322A] active:scale-[0.98]"
                                    >
                                        <span className="text-[#8C7B6B] font-normal">Order</span>
                                        <span className="font-mono tracking-wide text-[#87322A] dark:text-[#E2BE74]">#{orderNo}</span>
                                        {copiedOrderNo ? (
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-3.5 w-3.5 text-[#8C7B6B]" />
                                        )}
                                    </button>
                                </div>

                                <div className="p-5 sm:p-8 space-y-6">
                                    {/* 4-Step Live Journey Bar */}
                                    {!isUpiFailed && (
                                        <div className="rounded-2xl bg-[#FAF5EE] dark:bg-[#12100E] border border-[#EDE1CE] dark:border-white/10 p-4 sm:p-5">
                                            <div className="grid grid-cols-4 gap-1 text-center relative">
                                                {[
                                                    { label: 'Placed', active: true, done: !isUpiPending },
                                                    { label: 'Preparing', active: !isUpiPending, done: false },
                                                    { label: 'Shipped', active: false, done: false },
                                                    { label: 'Delivered', active: false, done: false },
                                                ].map((st, idx) => (
                                                    <div key={st.label} className="flex flex-col items-center">
                                                        <div
                                                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold mb-1.5 transition-colors ${
                                                                st.done
                                                                    ? 'bg-emerald-600 text-white'
                                                                    : st.active
                                                                        ? isUpiPending
                                                                            ? 'bg-amber-500 text-white'
                                                                            : 'bg-[#87322A] text-white'
                                                                        : 'bg-[#E8DCC8] dark:bg-white/10 text-[#8C7B6B]'
                                                            }`}
                                                        >
                                                            {st.done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                                                        </div>
                                                        <span className={`text-[10px] sm:text-[11px] font-semibold tracking-wide ${st.active || st.done ? 'text-[#191614] dark:text-[#FAF5EE]' : 'text-[#8C7B6B]'}`}>
                                                            {st.label}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="mt-3.5 pt-3 border-t border-[#E8DCC8]/70 dark:border-white/10 flex items-center justify-center text-[11px] text-[#5C4E42] dark:text-white/65">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <CalendarDays className="h-3.5 w-3.5 text-[#9A6E26]" />
                                                    Estimated delivery: <strong className="text-[#191614] dark:text-white">{etaText}</strong>
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Purchased Items Snapshot */}
                                    {confirmedItems.length > 0 && (
                                        <div className="rounded-2xl border border-[#EDE1CE] dark:border-white/10 bg-white dark:bg-[#141210] overflow-hidden">
                                            <div className="px-4 py-2.5 bg-[#FAF5EE]/70 dark:bg-white/5 border-b border-[#EDE1CE] dark:border-white/10 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6E26]">
                                                In Your Parcel
                                            </div>
                                            <div className="divide-y divide-[#F0E7D8] dark:divide-white/10">
                                                {confirmedItems.map((it, i) => (
                                                    <div key={`${it.name}-${i}`} className="flex items-center gap-3 p-3.5">
                                                        <img
                                                            src={it.image}
                                                            alt={it.name}
                                                            className="h-12 w-12 rounded-xl object-cover border border-[#E8DCC8] shrink-0"
                                                            onError={(e) => { e.currentTarget.src = '/images/vedika-logo-dark.jpg'; }}
                                                        />
                                                        <div className="min-w-0 flex-1 text-left">
                                                            <p className="text-sm font-semibold text-[#191614] dark:text-white truncate">{it.name}</p>
                                                            <p className="text-[11px] text-[#7A6A5C] dark:text-white/60">
                                                                Qty {it.quantity}{it.selectedColor ? ` · ${it.selectedColor}` : ''}
                                                            </p>
                                                        </div>
                                                        <p className="text-sm font-bold text-[#87322A] dark:text-[#E2BE74] whitespace-nowrap">
                                                            ₹{(it.price * it.quantity).toFixed(0)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Compact Receipt Summary */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs sm:text-sm">
                                        <div className="rounded-2xl bg-[#FAF5EE]/70 dark:bg-[#12100E] border border-[#EDE1CE] dark:border-white/10 p-4 space-y-2">
                                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6E26]">Payment Summary</p>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[#5C4E42] dark:text-white/60">
                                                    {completedMethod === 'cod' ? 'Pay on Delivery' : 'Amount Paid'}
                                                </span>
                                                <span className="text-base font-bold text-[#191614] dark:text-white">
                                                    ₹{createdOrder.totalAmount}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-[#5C4E42] dark:text-white/60">Shipping</span>
                                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">FREE</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-[#5C4E42] dark:text-white/60">Status</span>
                                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                    isUpiFailed
                                                        ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                                                        : isUpiPending
                                                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                }`}>
                                                    {isUpiFailed ? 'Failed' : isUpiPending ? 'Verifying' : completedMethod === 'cod' ? 'Confirmed (COD)' : 'PAID'}
                                                </span>
                                            </div>
                                            {completedMethod === 'razorpay' && createdOrder.paymentId && (
                                                <p className="pt-1.5 border-t border-[#E8DCC8]/70 dark:border-white/10 text-[11px] text-[#7A6A5C] dark:text-white/55 break-all">
                                                    Ref: <span className="font-mono">{createdOrder.paymentId}</span>
                                                </p>
                                            )}
                                            {completedMethod === 'upi' && utr && (
                                                <p className="pt-1.5 border-t border-[#E8DCC8]/70 dark:border-white/10 text-[11px] text-[#7A6A5C] dark:text-white/55 break-all">
                                                    UTR: <span className="font-mono">{utr}</span>
                                                </p>
                                            )}
                                        </div>

                                        <div className="rounded-2xl bg-[#FAF5EE]/70 dark:bg-[#12100E] border border-[#EDE1CE] dark:border-white/10 p-4 space-y-1.5">
                                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6E26]">Delivering To</p>
                                            <p className="font-semibold text-[#191614] dark:text-white">{address.name}</p>
                                            <p className="text-xs leading-relaxed text-[#5C4E42] dark:text-white/70">
                                                {address.street}
                                                {address.landmark ? `, ${address.landmark}` : ''}
                                                <br />
                                                {address.city}, {address.state} - {address.pincode}
                                            </p>
                                            <p className="text-xs text-[#7A6A5C] dark:text-white/60 pt-0.5">{address.phone}</p>
                                        </div>
                                    </div>

                                    {/* Apothecary Ritual Wisdom Quote */}
                                    <div className="rounded-2xl border-l-[3px] border-[#C69745] bg-[#FAF5EE] dark:bg-[#12100E] px-4 py-3.5 text-left flex items-start gap-3">
                                        <Leaf className="h-4 w-4 text-[#9A6E26] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A6E26] mb-0.5">
                                                Ritual Care Note
                                            </p>
                                            <p
                                                className="text-sm italic text-[#3D3229] dark:text-white/80 leading-relaxed"
                                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                            >
                                                &ldquo;Store your botanicals in a cool, dry place away from direct sunlight. Consistency turns gentle care into lasting radiance.&rdquo;
                                            </p>
                                        </div>
                                    </div>

                                    {/* Mobile-first Thumb-Friendly Action Buttons */}
                                    <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2.5 pt-1">
                                        <Button
                                            onClick={() => navigate(`/orders?order=${encodeURIComponent(orderNo)}`, { state: { contact: address.phone || customerEmail } })}
                                            className="min-h-[48px] w-full bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl text-sm font-semibold shadow-sm active:scale-[0.98]"
                                        >
                                            Track My Order
                                        </Button>
                                        <a
                                            href={waLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-600/35 bg-emerald-50 dark:bg-emerald-950/40 px-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-900/40 active:scale-[0.98]"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            WhatsApp Updates
                                        </a>
                                        <Button
                                            variant="outline"
                                            onClick={() => navigate('/collections')}
                                            className="min-h-[48px] w-full border-[#E5D5B9] rounded-xl hover:bg-[#FAF5EE] dark:hover:bg-white/5 text-sm font-semibold active:scale-[0.98]"
                                        >
                                            Keep Exploring
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })()}
            </div>

            {/* Fullscreen QR Modal */}
            {isQrModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setIsQrModalOpen(false)}
                >
                    <div className="relative max-w-sm w-full bg-white rounded-2xl overflow-hidden p-2 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <button
                            type="button"
                            onClick={() => setIsQrModalOpen(false)}
                            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <img
                            src={officialQrImageUrl}
                            alt="Vedika Ayurveda QR Standee Fullscreen"
                            className="w-full h-auto object-contain rounded-xl"
                        />
                        <div className="p-3 text-center">
                            <a
                                href={officialQrImageUrl}
                                download="Vedika-Ayurveda-UPI-QR.jpeg"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#87322A] text-white text-xs font-semibold hover:bg-[#72251F] transition-all"
                            >
                                <Download className="w-4 h-4" />
                                Download to Photos
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
