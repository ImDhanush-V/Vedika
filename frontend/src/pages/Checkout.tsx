import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    MapPin,
    ShieldCheck,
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
    Banknote
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { API_URL } from '@/config/api';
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
    const [serviceability, setServiceability] = useState<PincodeServiceability | null>(null);

    // Payment gateway capabilities & selection
    const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig>({
        razorpay: { enabled: false, mode: 'test', keyId: null },
        upi: {
            enabled: true,
            upiId: 'vedikaayurveda@upi',
            displayName: 'Vedika Ayurveda',
            qrImage: '/images/vedika-upi-qr.jpeg',
        },
        cod: { enabled: true, maxOrderAmount: 5000 },
        guestVerification: { enabled: false, mode: 'all', emailConfigured: false },
    });
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('upi');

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

    // Automatic Pincode Lookup (India Post) + Shiprocket Serviceability Check
    const handlePincodeChange = async (pinValue: string) => {
        const cleanPin = pinValue.replace(/\D/g, '').slice(0, 6);
        setAddress(prev => ({ ...prev, pincode: cleanPin }));
        setErrors(prev => ({ ...prev, pincode: undefined }));
        setPincodeSuccess(null);
        setServiceability(null);

        if (cleanPin.length === 6) {
            setPincodeLoading(true);
            try {
                const [postal, ship] = await Promise.all([
                    lookupIndianPincode(cleanPin).catch(() => null),
                    checkShiprocketServiceability(cleanPin, parcelWeightKg, false).catch(() => null),
                ]);

                if (postal) {
                    setAddress(prev => ({
                        ...prev,
                        city: postal.city,
                        state: postal.state,
                    }));
                    setPincodeSuccess(`${postal.city}, ${postal.state}`);
                }

                if (ship) {
                    setServiceability(ship);
                    if (!ship.codAvailable && paymentMethod === 'cod') {
                        setPaymentMethod(gatewayConfig.razorpay.enabled ? 'razorpay' : 'upi');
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
            setGuestOtpError('Please enter a valid email address first.');
            return;
        }
        setGuestOtpSending(true);
        setGuestOtpError(null);
        setGuestOtpMessage(null);
        try {
            const res = await sendGuestCheckoutOtp(cleanEmail, address.name);
            setGuestOtpChallenge(res.challengeToken);
            setGuestOtpMessage(res.message);
        } catch (err: any) {
            setGuestOtpError(err.message || 'Could not send OTP.');
        } finally {
            setGuestOtpSending(false);
        }
    };

    const handleVerifyGuestOtp = async () => {
        if (!guestOtpChallenge || guestOtpInput.trim().length !== 6) {
            setGuestOtpError('Enter the 6-digit code sent to your email.');
            return;
        }
        setGuestOtpVerifying(true);
        setGuestOtpError(null);
        try {
            const res = await verifyGuestCheckoutOtp(customerEmail.trim(), guestOtpInput.trim(), guestOtpChallenge);
            setGuestVerificationToken(res.verificationToken);
            setGuestOtpMessage('Email verified! You can now complete your guest order.');
        } catch (err: any) {
            setGuestOtpError(err.message || 'Verification failed.');
        } finally {
            setGuestOtpVerifying(false);
        }
    };

    // Client-side address validation
    const validateAddress = (): boolean => {
        const errs: FormErrors = {};

        if (!address.name.trim()) errs.name = 'Please enter your full name';
        if (!address.phone.trim()) {
            errs.phone = 'Mobile number is required';
        } else if (!/^[6-9]\d{9}$/.test(address.phone.replace(/\D/g, ''))) {
            errs.phone = 'Please enter a valid 10-digit Indian mobile number';
        }

        if (guestNeedsEmailOtp) {
            if (!customerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
                errs.email = 'Valid email address is required for guest verification';
            } else if (!guestVerificationToken) {
                errs.email = 'Please verify your email with the 6-digit OTP code';
            }
        }

        if (!address.street.trim()) errs.street = 'Street address is required';
        if (!address.city.trim()) errs.city = 'City/District is required';
        if (!address.state.trim()) errs.state = 'State is required';

        if (!address.pincode.trim()) {
            errs.pincode = '6-digit pincode is required';
        } else if (!/^\d{6}$/.test(address.pincode.trim())) {
            errs.pincode = 'Please enter a valid 6-digit pincode';
        }

        if (serviceability && serviceability.serviceable === false) {
            errs.pincode = 'Sorry, our courier partners do not currently deliver to this pincode.';
        }

        setErrors(errs);
        return Object.keys(errs).length === 0;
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
        } catch (err: any) {
            setAppliedCoupon(null);
            setCouponError(err.message || 'Could not apply coupon');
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

            // ── Flow A: Razorpay Online Payment Gateway ──────────────────────
            if (paymentMethod === 'razorpay') {
                const sdkLoaded = await loadRazorpaySdk();
                if (!sdkLoaded || !(window as any).Razorpay) {
                    throw new Error('Could not load Razorpay Checkout SDK. Please check your connection or use Direct UPI.');
                }

                const rzOrder = await createRazorpayOrder(payload, token);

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
                    setErrors({ general: resp?.error?.description || 'Payment was declined. You can retry or choose UPI / COD.' });
                    setSubmittingOrder(false);
                });
                rzp.open();
                return;
            }

            // ── Flow B: Cash on Delivery (COD) ───────────────────────────────
            if (paymentMethod === 'cod') {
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
            if (paymentMethod === 'razorpay') return 'Opening Razorpay Gateway...';
            if (paymentMethod === 'cod') return 'Confirming COD Order...';
            return 'Securing Order & Preparing UPI QR...';
        }
        if (paymentMethod === 'razorpay') return `Pay Securely Online • ₹${payableTotal.toFixed(2)}`;
        if (paymentMethod === 'cod') return `Place Cash on Delivery Order • ₹${payableTotal.toFixed(2)}`;
        return `Continue to UPI Payment • ₹${payableTotal.toFixed(2)}`;
    };

    return (
        <div className="min-h-screen pt-20 sm:pt-28 pb-20 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* Back Link & Navigation Bar */}
                <div className="mb-6 flex items-center justify-between">
                    <button
                        onClick={() => {
                            if (step === 'payment') setStep('address');
                            else navigate('/cart');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#191614]/70 dark:text-white/70 hover:text-[#87322A] dark:hover:text-[#D4AF37] transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        {step === 'payment' ? 'Back to Shipping Details' : 'Back to Cart'}
                    </button>

                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                        <Lock className="w-3 h-3" />
                        <span>Safe &amp; Secure Checkout</span>
                    </div>
                </div>

                {/* Step Progress Indicator */}
                <div className="mb-8 max-w-xl mx-auto">
                    <div className="grid grid-cols-3 gap-2 text-center text-xs font-medium">
                        <div className={`pb-2 border-b-2 transition-colors ${step === 'address' ? 'border-[#87322A] text-[#87322A] font-bold dark:text-[#D4AF37]' : 'border-emerald-600 text-emerald-700 dark:text-emerald-400'}`}>
                            1. Shipping & Method
                        </div>
                        <div className={`pb-2 border-b-2 transition-colors ${step === 'payment' ? 'border-[#87322A] text-[#87322A] font-bold dark:text-[#D4AF37]' : step === 'success' ? 'border-emerald-600 text-emerald-700' : 'border-gray-300 dark:border-gray-800 text-gray-400'}`}>
                            2. Payment
                        </div>
                        <div className={`pb-2 border-b-2 transition-colors ${step === 'success' ? 'border-emerald-600 text-emerald-700 font-bold' : 'border-gray-300 dark:border-gray-800 text-gray-400'}`}>
                            3. Confirmation
                        </div>
                    </div>
                </div>

                {/* Step 1: Shipping Address, Serviceability & Payment Method */}
                {step === 'address' && (
                    <div>
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#87322A]/10 text-[#87322A] dark:bg-amber-900/30 dark:text-amber-300 mb-2">
                                <Sparkles className="w-3.5 h-3.5" />
                                Express Checkout
                            </div>
                            <h1 className="text-2xl sm:text-4xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white">
                                Delivery & Payment Selection
                            </h1>
                            <p className="text-xs sm:text-sm text-[#191614]/60 dark:text-white/60 mt-1">
                                Free nationwide delivery across India via Shiprocket courier partners.
                            </p>
                        </div>

                        {errors.general && (
                            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                {errors.general}
                            </div>
                        )}

                        {/* Mobile Collapsible Order Summary Trigger */}
                        <div className="lg:hidden mb-6">
                            <button
                                type="button"
                                onClick={() => setShowMobileSummary(!showMobileSummary)}
                                className="w-full p-4 rounded-2xl bg-white dark:bg-[#1A1715] border border-[#E8DCC8] dark:border-gray-800 flex items-center justify-between text-left shadow-sm"
                            >
                                <div>
                                    <span className="text-xs text-[#191614]/60 dark:text-white/60 block">Order Total</span>
                                    <span className="text-lg font-bold text-[#87322A] dark:text-[#D4AF37]">₹{payableTotal.toFixed(2)}</span>
                                    <span className="text-xs text-emerald-600 ml-2 font-medium">(Free Express Delivery)</span>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-[#87322A] font-medium">
                                    <span>{showMobileSummary ? 'Hide Items' : 'View Items'}</span>
                                    {showMobileSummary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                            </button>

                            {showMobileSummary && (
                                <div className="mt-2 p-4 rounded-2xl bg-white dark:bg-[#1A1715] border border-[#E8DCC8] dark:border-gray-800 divide-y divide-[#E8DCC8]/60 dark:divide-gray-800 animate-in fade-in">
                                    {items.map((item) => (
                                        <div key={item.cartItemId || item._id || item.id} className="py-2 flex justify-between items-center text-xs">
                                            <div>
                                                <p className="font-semibold text-[#191614] dark:text-white">{item.name}</p>
                                                <p className="text-[#191614]/50 dark:text-white/50">Qty: {item.quantity}</p>
                                            </div>
                                            <p className="font-bold text-[#87322A] dark:text-[#D4AF37]">₹{((item.selectedColorPrice || item.price) * item.quantity).toFixed(2)}</p>
                                        </div>
                                    ))}
                                    <div className="pt-3 mt-1">
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={couponInput}
                                                onChange={(e) => {
                                                    setCouponInput(e.target.value.toUpperCase());
                                                    setCouponError('');
                                                }}
                                                placeholder="Promo code (e.g. VEDIKA10)"
                                                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/60 dark:bg-[#12100E] text-base sm:text-xs uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-[#87322A]"
                                            />
                                            {appliedCoupon ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAppliedCoupon(null);
                                                        setCouponInput('');
                                                    }}
                                                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-red-200 text-red-600"
                                                >
                                                    Remove
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={handleApplyCoupon}
                                                    disabled={couponLoading || !couponInput.trim()}
                                                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#87322A] text-white disabled:opacity-50"
                                                >
                                                    {couponLoading ? '...' : 'Apply'}
                                                </button>
                                            )}
                                        </div>
                                        {couponError && <p className="text-[11px] text-red-500 mt-1">{couponError}</p>}
                                        {appliedCoupon && (
                                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                                                Code {appliedCoupon.code} applied (-₹{appliedCoupon.discountAmount})
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
                            {/* Address + Payment Selector Form */}
                            <div className="lg:col-span-2">
                                <Card className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#1A1715] shadow-sm">
                                    <CardContent className="p-4 sm:p-8">
                                        <form onSubmit={handleProceedToPayment} className="space-y-4 sm:space-y-5 font-['Plus_Jakarta_Sans']">
                                            {/* Full Name & Phone */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                        Full Name <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={address.name}
                                                        onChange={(e) => setAddress(prev => ({ ...prev, name: e.target.value }))}
                                                        placeholder="e.g. Priya Sharma"
                                                        className={`w-full px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.name ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                        Mobile Number (for Delivery SMS) <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        value={address.phone}
                                                        onChange={(e) => setAddress(prev => ({ ...prev, phone: e.target.value }))}
                                                        placeholder="10-digit mobile number"
                                                        maxLength={10}
                                                        className={`w-full px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.phone ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    {errors.phone && <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>}
                                                </div>
                                            </div>

                                            {/* Email (+ Guest OTP Verification when enabled) */}
                                            <div>
                                                <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                    Email Address (for Order Invoice & Tracking)
                                                    {guestNeedsEmailOtp && <span className="text-red-500"> *</span>}
                                                </label>
                                                <div className="flex flex-col sm:flex-row gap-2">
                                                    <input
                                                        type="email"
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
                                                        placeholder="yourname@example.com"
                                                        className={`flex-1 px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.email ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    {guestNeedsEmailOtp && !guestVerificationToken && (
                                                        <button
                                                            type="button"
                                                            onClick={handleSendGuestOtp}
                                                            disabled={guestOtpSending || !customerEmail.trim()}
                                                            className="px-4 py-3 rounded-xl bg-[#87322A] hover:bg-[#72251F] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                                                        >
                                                            {guestOtpSending ? 'Sending...' : guestOtpChallenge ? 'Resend Code' : 'Verify Email'}
                                                        </button>
                                                    )}
                                                    {guestNeedsEmailOtp && guestVerificationToken && (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-semibold whitespace-nowrap">
                                                            <CheckCircle2 className="w-4 h-4" />
                                                            Verified
                                                        </span>
                                                    )}
                                                </div>

                                                {guestNeedsEmailOtp && guestOtpChallenge && !guestVerificationToken && (
                                                    <div className="mt-2.5 p-3 rounded-xl bg-[#FAF5EE] dark:bg-[#12100E] border border-[#E8DCC8] dark:border-gray-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                                        <input
                                                            type="text"
                                                            value={guestOtpInput}
                                                            onChange={(e) => setGuestOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                            placeholder="Enter 6-digit OTP"
                                                            maxLength={6}
                                                            className="flex-1 px-3 py-2 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-white dark:bg-[#1A1715] text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#87322A]"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={handleVerifyGuestOtp}
                                                            disabled={guestOtpVerifying || guestOtpInput.length !== 6}
                                                            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                                                        >
                                                            {guestOtpVerifying ? 'Checking...' : 'Confirm OTP'}
                                                        </button>
                                                    </div>
                                                )}

                                                {guestOtpMessage && <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">{guestOtpMessage}</p>}
                                                {(guestOtpError || errors.email) && (
                                                    <p className="text-[11px] text-red-500 mt-1">{guestOtpError || errors.email}</p>
                                                )}
                                            </div>

                                            {/* Pincode with India Post Auto-Lookup + Shiprocket Serviceability */}
                                            <div>
                                                <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                    Pincode <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        value={address.pincode}
                                                        onChange={(e) => handlePincodeChange(e.target.value)}
                                                        placeholder="6-digit Pincode (e.g. 110001)"
                                                        maxLength={6}
                                                        className={`w-full px-4 py-3 pr-10 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.pincode ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                        {pincodeLoading && <Loader2 className="h-4 w-4 animate-spin text-[#87322A]" />}
                                                        {pincodeSuccess && !pincodeLoading && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                                                    </div>
                                                </div>
                                                {pincodeSuccess && (
                                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1">
                                                        <MapPin className="h-3 w-3" />
                                                        Location: {pincodeSuccess}
                                                    </p>
                                                )}
                                                {serviceability && (
                                                    <div className={`mt-2 px-3 py-2 rounded-lg text-[11px] flex items-center gap-2 border ${serviceability.serviceable
                                                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                                                        : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                                                        }`}>
                                                        <Truck className="w-3.5 h-3.5 shrink-0" />
                                                        {serviceability.serviceable ? (
                                                            <span>
                                                                Deliverable in <strong>{serviceability.estimatedDays}</strong> via {serviceability.recommendedCourier}
                                                                {serviceability.codAvailable ? ' • COD Available' : ' • Prepaid Only'}
                                                            </span>
                                                        ) : (
                                                            <span>Courier delivery is currently unavailable for this pincode.</span>
                                                        )}
                                                    </div>
                                                )}
                                                {errors.pincode && <p className="text-[11px] text-red-500 mt-1">{errors.pincode}</p>}
                                            </div>

                                            {/* City & State */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                        City / District <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={address.city}
                                                        onChange={(e) => setAddress(prev => ({ ...prev, city: e.target.value }))}
                                                        placeholder="City or District"
                                                        className={`w-full px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.city ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    {errors.city && <p className="text-[11px] text-red-500 mt-1">{errors.city}</p>}
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                        State <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={address.state}
                                                        onChange={(e) => setAddress(prev => ({ ...prev, state: e.target.value }))}
                                                        placeholder="State"
                                                        className={`w-full px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.state ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                    />
                                                    {errors.state && <p className="text-[11px] text-red-500 mt-1">{errors.state}</p>}
                                                </div>
                                            </div>

                                            {/* Street Address & Landmark */}
                                            <div>
                                                <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                    Flat, House No., Building, Street Address <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={address.street}
                                                    onChange={(e) => setAddress(prev => ({ ...prev, street: e.target.value }))}
                                                    placeholder="e.g. 402, Lotus Residency, MG Road"
                                                    className={`w-full px-4 py-3 rounded-xl border text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A] ${errors.street ? 'border-red-500' : 'border-[#E8DCC8] dark:border-gray-800'}`}
                                                />
                                                {errors.street && <p className="text-[11px] text-red-500 mt-1">{errors.street}</p>}
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-[#191614]/80 dark:text-white/80 mb-1.5">
                                                    Landmark (Optional)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={address.landmark}
                                                    onChange={(e) => setAddress(prev => ({ ...prev, landmark: e.target.value }))}
                                                    placeholder="e.g. Near City Hospital"
                                                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCC8] dark:border-gray-800 text-base sm:text-sm bg-[#FAF5EE]/50 dark:bg-[#12100E] text-[#191614] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#87322A]"
                                                />
                                            </div>

                                            {/* Payment Method Selection */}
                                            <div className="pt-4 border-t border-[#E8DCC8] dark:border-gray-800">
                                                <label className="block text-xs font-bold uppercase tracking-wider text-[#191614]/80 dark:text-white/80 mb-3">
                                                    Choose Payment Method
                                                </label>

                                                <div className="space-y-2.5">
                                                    {/* Option 1: Razorpay Online Gateway (when configured) */}
                                                    {gatewayConfig.razorpay.enabled && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPaymentMethod('razorpay')}
                                                            className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${paymentMethod === 'razorpay'
                                                                ? 'border-[#87322A] bg-[#87322A]/5 ring-1 ring-[#87322A]'
                                                                : 'border-[#E8DCC8] dark:border-gray-800 hover:border-[#C69745]'
                                                                }`}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-9 h-9 rounded-lg bg-[#87322A]/10 text-[#87322A] dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                                                                    <CreditCard className="w-4 h-4" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-semibold">
                                                                        Online Payment (Razorpay)
                                                                        <span className="ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                                                                            Instant Confirm
                                                                        </span>
                                                                    </p>
                                                                    <p className="text-[11px] text-[#191614]/60 dark:text-white/60">
                                                                        Cards, Google Pay, PhonePe, Paytm, NetBanking & Wallets
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'razorpay' ? 'border-[#87322A]' : 'border-gray-300'}`}>
                                                                {paymentMethod === 'razorpay' && <div className="w-2 h-2 rounded-full bg-[#87322A]" />}
                                                            </div>
                                                        </button>
                                                    )}

                                                    {/* Option 2: Direct Merchant UPI QR & UTR */}
                                                    <button
                                                        type="button"
                                                        onClick={() => setPaymentMethod('upi')}
                                                        className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${paymentMethod === 'upi'
                                                            ? 'border-[#87322A] bg-[#87322A]/5 ring-1 ring-[#87322A]'
                                                            : 'border-[#E8DCC8] dark:border-gray-800 hover:border-[#C69745]'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-9 h-9 rounded-lg bg-[#87322A]/10 text-[#87322A] dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                                                                <QrCode className="w-4 h-4" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-semibold">
                                                                    Direct Merchant UPI (QR / App)
                                                                    <span className="ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                                        0% Fee
                                                                    </span>
                                                                </p>
                                                                <p className="text-[11px] text-[#191614]/60 dark:text-white/60">
                                                                    Scan official QR or pay directly in UPI app & submit 12-digit UTR
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'upi' ? 'border-[#87322A]' : 'border-gray-300'}`}>
                                                            {paymentMethod === 'upi' && <div className="w-2 h-2 rounded-full bg-[#87322A]" />}
                                                        </div>
                                                    </button>

                                                    {/* Option 3: Cash on Delivery */}
                                                    {gatewayConfig.cod.enabled && (
                                                        <button
                                                            type="button"
                                                            disabled={!codAllowedForAmount || !codAllowedForPincode}
                                                            onClick={() => setPaymentMethod('cod')}
                                                            className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${!codAllowedForAmount || !codAllowedForPincode
                                                                ? 'opacity-50 cursor-not-allowed border-[#E8DCC8] dark:border-gray-800'
                                                                : paymentMethod === 'cod'
                                                                    ? 'border-[#87322A] bg-[#87322A]/5 ring-1 ring-[#87322A]'
                                                                    : 'border-[#E8DCC8] dark:border-gray-800 hover:border-[#C69745]'
                                                                }`}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-9 h-9 rounded-lg bg-[#87322A]/10 text-[#87322A] dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                                                                    <Banknote className="w-4 h-4" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-semibold">Cash on Delivery (COD)</p>
                                                                    <p className="text-[11px] text-[#191614]/60 dark:text-white/60">
                                                                        {!codAllowedForAmount
                                                                            ? `Available up to ₹${gatewayConfig.cod.maxOrderAmount}`
                                                                            : !codAllowedForPincode
                                                                                ? 'COD is not serviceable at this pincode'
                                                                                : 'Pay cash or UPI at your doorstep upon delivery'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'cod' ? 'border-[#87322A]' : 'border-gray-300'}`}>
                                                                {paymentMethod === 'cod' && <div className="w-2 h-2 rounded-full bg-[#87322A]" />}
                                                            </div>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <Button
                                                type="submit"
                                                disabled={submittingOrder}
                                                className="w-full h-12 bg-[#87322A] hover:bg-[#72251F] text-white text-base font-semibold rounded-xl shadow-md transition-all mt-4"
                                            >
                                                {submittingOrder ? (
                                                    <span className="flex items-center gap-2">
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                        {ctaLabel()}
                                                    </span>
                                                ) : (
                                                    ctaLabel()
                                                )}
                                            </Button>
                                        </form>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Cart Summary (Desktop Sidebar) */}
                            <div className="hidden lg:block lg:col-span-1">
                                <Card className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#1A1715] shadow-sm sticky top-28">
                                    <CardContent className="p-6">
                                        <h2 className="text-xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-4">
                                            Order Summary
                                        </h2>

                                        <div className="divide-y divide-[#E8DCC8]/60 dark:divide-gray-800 mb-4 max-h-60 overflow-y-auto">
                                            {items.map((item) => (
                                                <div key={item.cartItemId || item._id || item.id} className="py-2.5 flex justify-between items-center text-xs">
                                                    <div>
                                                        <p className="font-semibold text-[#191614] dark:text-white">{item.name}</p>
                                                        <p className="text-[#191614]/50 dark:text-white/50">Qty: {item.quantity}</p>
                                                    </div>
                                                    <p className="font-bold text-[#87322A] dark:text-[#D4AF37]">
                                                        ₹{((item.selectedColorPrice || item.price) * item.quantity).toFixed(2)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Coupon Code */}
                                        <div className="mb-4 pt-3 border-t border-[#E8DCC8] dark:border-gray-800">
                                            <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#191614]/70 dark:text-white/70 mb-1.5">
                                                Promo / Ritual Code
                                            </label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={couponInput}
                                                    onChange={(e) => {
                                                        setCouponInput(e.target.value.toUpperCase());
                                                        setCouponError('');
                                                    }}
                                                    placeholder="Enter code (e.g. VEDIKA10)"
                                                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/60 dark:bg-[#12100E] text-xs uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-[#87322A]"
                                                />
                                                {appliedCoupon ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setAppliedCoupon(null);
                                                            setCouponInput('');
                                                        }}
                                                        className="px-3 py-2 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50"
                                                    >
                                                        Remove
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={handleApplyCoupon}
                                                        disabled={couponLoading || !couponInput.trim()}
                                                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#87322A] text-white hover:bg-[#72251F] disabled:opacity-50"
                                                    >
                                                        {couponLoading ? '...' : 'Apply'}
                                                    </button>
                                                )}
                                            </div>
                                            {couponError && <p className="text-[11px] text-red-500 mt-1">{couponError}</p>}
                                            {appliedCoupon && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                                                    Code {appliedCoupon.code} applied (-₹{appliedCoupon.discountAmount})
                                                </p>
                                            )}
                                        </div>

                                        <div className="border-t border-[#E8DCC8] dark:border-gray-800 pt-3 space-y-2 text-xs">
                                            <div className="flex justify-between text-[#191614]/70 dark:text-white/70">
                                                <span>Subtotal</span>
                                                <span className="font-semibold text-[#191614] dark:text-white">₹{totalPrice.toFixed(2)}</span>
                                            </div>
                                            {appliedCoupon && (
                                                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                                    <span>Coupon ({appliedCoupon.code})</span>
                                                    <span className="font-semibold">-₹{appliedCoupon.discountAmount.toFixed(2)}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between text-[#191614]/70 dark:text-white/70">
                                                <span>Delivery</span>
                                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                                    FREE across India
                                                </span>
                                            </div>

                                            <div className="border-t border-[#E8DCC8] dark:border-gray-800 pt-3 flex justify-between items-center">
                                                <span className="text-sm font-bold text-[#191614] dark:text-white">Final Payable</span>
                                                <span className="text-xl font-bold text-[#87322A] dark:text-[#D4AF37]">
                                                    ₹{payableTotal.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Trust Highlights */}
                                        <div className="mt-6 pt-4 border-t border-[#E8DCC8] dark:border-gray-800 space-y-2 text-[11px] text-[#191614]/60 dark:text-white/60">
                                            <div className="flex items-center gap-1.5">
                                                <ShieldCheck className="h-3.5 w-3.5 text-[#87322A]" />
                                                Safe & Easy Checkout • UPI, Cards & COD
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Truck className="h-3.5 w-3.5 text-amber-600" />
                                                Shiprocket Live Tracking upon dispatch
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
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

                {/* Step 3: Order Placed & Real-Time Tracking */}
                {step === 'success' && createdOrder && (
                    <div className="max-w-2xl mx-auto text-center font-['Plus_Jakarta_Sans']">
                        <Card className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#1A1715] shadow-xl p-6 sm:p-10">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                                completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_FAILED'
                                    ? 'bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                                    : completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_VERIFICATION'
                                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            }`}>
                                {completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_FAILED' ? (
                                    <AlertCircle className="h-10 w-10 stroke-[2.5]" />
                                ) : completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_VERIFICATION' ? (
                                    <Loader2 className="h-9 w-9 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="h-10 w-10 stroke-[2.5]" />
                                )}
                            </div>

                            <h1 className="text-2xl sm:text-3xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-2">
                                {completedMethod === 'razorpay'
                                    ? 'Order Confirmed & Payment Verified!'
                                    : completedMethod === 'cod'
                                        ? 'Order Confirmed (Cash on Delivery)!'
                                        : liveUpiStatus === 'PAID'
                                            ? 'Payment Verified & Order Confirmed!'
                                            : liveUpiStatus === 'PAYMENT_FAILED'
                                                ? 'Payment Verification Unsuccessful'
                                                : 'Order Received & Payment Verification In Progress'}
                            </h1>
                            <p className="text-xs sm:text-sm text-[#191614]/70 dark:text-white/70 max-w-md mx-auto mb-6">
                                Thank you, <span className="font-semibold text-[#87322A] dark:text-[#D4AF37]">{address.name}</span>.{' '}
                                {completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_VERIFICATION'
                                    ? 'Your order is secured. This page updates automatically the moment your UPI payment is confirmed.'
                                    : completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_FAILED'
                                        ? 'We could not verify this UTR reference. Please contact us on WhatsApp (+91 93801 64882) with your payment screenshot.'
                                        : 'Your Ayurvedic order is confirmed, email receipt sent, and queued for dispatch via Shiprocket.'}
                            </p>

                            <div className="p-4 rounded-xl bg-[#FAF5EE] dark:bg-[#12100E] border border-[#E8DCC8] dark:border-gray-800 text-left mb-6 space-y-2.5 text-xs sm:text-sm">
                                <div className="flex justify-between items-center">
                                    <span className="text-[#191614]/60 dark:text-white/60">Order Number:</span>
                                    <span className="font-bold text-[#87322A] dark:text-[#D4AF37]">{createdOrder.orderNumber}</span>
                                </div>
                                {completedMethod === 'upi' && utr && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-[#191614]/60 dark:text-white/60">Submitted UTR:</span>
                                        <span className="font-mono font-semibold">{utr}</span>
                                    </div>
                                )}
                                {completedMethod === 'razorpay' && createdOrder.paymentId && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-[#191614]/60 dark:text-white/60">Razorpay Payment ID:</span>
                                        <span className="font-mono font-semibold">{createdOrder.paymentId}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center">
                                    <span className="text-[#191614]/60 dark:text-white/60">
                                        {completedMethod === 'cod' ? 'Payable on Delivery:' : 'Total Paid:'}
                                    </span>
                                    <span className="font-bold">₹{createdOrder.totalAmount} (Free Express Shipping)</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#191614]/60 dark:text-white/60">Status:</span>
                                    {completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_VERIFICATION' ? (
                                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded text-xs">
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                            Checking Live · Under Verification
                                        </span>
                                    ) : completedMethod === 'upi' && liveUpiStatus === 'PAYMENT_FAILED' ? (
                                        <span className="inline-flex items-center gap-1 font-semibold text-red-700 bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded text-xs">
                                            <AlertCircle className="w-3 h-3" />
                                            Verification Failed
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded text-xs">
                                            <CheckCircle2 className="w-3 h-3" />
                                            {completedMethod === 'cod' ? 'Confirmed • Preparing Dispatch' : 'PAID • Confirmed & Preparing Dispatch'}
                                        </span>
                                    )}
                                </div>
                                <div className="flex justify-between items-start pt-2 border-t border-[#E8DCC8]/60 dark:border-gray-800">
                                    <span className="text-[#191614]/60 dark:text-white/60">Delivery Address:</span>
                                    <span className="font-medium text-right max-w-[260px]">
                                        {address.street}, {address.city}, {address.state} - {address.pincode}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 justify-center flex-wrap">
                                <Button
                                    onClick={() => navigate(`/orders?order=${encodeURIComponent(createdOrder.orderNumber)}`, { state: { contact: address.phone || customerEmail } })}
                                    className="h-11 bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl text-sm font-semibold"
                                >
                                    Track My Order Status
                                </Button>
                                <a
                                    href={`https://wa.me/919380164882?text=${encodeURIComponent(`Hi Vedika! Please send packing & delivery updates for my order ${createdOrder.orderNumber}.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-600/35 bg-emerald-50 dark:bg-emerald-950/40 px-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                                >
                                    Get Updates on WhatsApp
                                </a>
                                <Button
                                    variant="outline"
                                    onClick={() => navigate('/collections')}
                                    className="h-11 border-[#E8DCC8] rounded-xl hover:bg-[#FAF5EE] text-sm"
                                >
                                    Continue Exploring
                                </Button>
                            </div>
                        </Card>
                    </div>
                )}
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
