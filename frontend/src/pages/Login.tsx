import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, AlertCircle, Loader2, Eye, EyeOff, ArrowLeft, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { API_URL } from '@/config/api';
import TwoFactorAuth from '@/components/TwoFactorAuth';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [show2FA, setShow2FA] = useState(false);
    const [twoFAData, setTwoFAData] = useState<{ userId: string; email: string } | null>(null);
    const navigate = useNavigate();
    const { login } = useAuth();
    const { syncCartWithServer } = useCart();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/users/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }

            if (data.requires2FA) {
                setTwoFAData({ userId: data.userId, email: data.email });
                setShow2FA(true);
                setLoading(false);
                return;
            }

            login(data.token, data.user);
            await syncCartWithServer();
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    interface User {
        id: string;
        name: string;
        email: string;
        isVerified: boolean;
    }

    const handle2FASuccess = async (token: string, user: User) => {
        login(token, user);
        await syncCartWithServer();
        setShow2FA(false);
        navigate('/');
    };

    const handle2FACancel = () => {
        setShow2FA(false);
        setTwoFAData(null);
        setPassword('');
    };

    return (
        <>
            {show2FA && twoFAData && (
                <TwoFactorAuth
                    userId={twoFAData.userId}
                    email={twoFAData.email}
                    onSuccess={handle2FASuccess}
                    onCancel={handle2FACancel}
                />
            )}

            <div className="min-h-screen grid lg:grid-cols-12 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
                {/* Left Editorial Photography Panel */}
                <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#191614]">
                    <picture className="absolute inset-0 h-full w-full">
                        <source srcSet="/images/hero.webp" type="image/webp" />
                        <img
                            src="/images/hero.jpg"
                            alt="VEDIKA Luxury Ayurvedic Formulations"
                            className="h-full w-full object-cover object-center scale-[1.02]"
                        />
                    </picture>
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(25,22,20,0.45) 0%, rgba(25,22,20,0.28) 45%, rgba(25,22,20,0.88) 100%)',
                        }}
                    />

                    <div className="relative z-10 flex w-full flex-col justify-between p-12 text-[#FAF5EE]">
                        <Link to="/" className="inline-flex items-center gap-3 w-fit group">
                            <picture>
                                <source srcSet="/images/logo.webp" type="image/webp" />
                                <img
                                    src="/images/logo.jpg"
                                    alt="VEDIKA Ayurveda"
                                    className="h-12 w-12 rounded-full object-cover ring-2 ring-[#C69745]/70 shadow-lg transition-transform duration-300 group-hover:scale-105"
                                />
                            </picture>
                            <div>
                                <p
                                    className="text-xl font-semibold tracking-[0.18em]"
                                    style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                                >
                                    VEDIKA
                                </p>
                                <p className="text-[11px] uppercase tracking-[0.26em] text-[#E2BE74]">
                                    Ayurveda
                                </p>
                            </div>
                        </Link>

                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            className="max-w-lg"
                        >
                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E2BE74]/40 bg-black/25 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2BE74] backdrop-blur-sm">
                                <Sparkles className="h-3.5 w-3.5" />
                                Ancient Wisdom • Modern Rituals
                            </div>
                            <h2
                                className="text-4xl xl:text-5xl font-medium leading-tight tracking-tight"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                Return to your daily botanical ritual.
                            </h2>
                            <p className="mt-4 text-sm leading-relaxed text-[#FAF5EE]/80">
                                Sign in to view your saved rituals, track deliveries, manage addresses, and enjoy seamless express checkout.
                            </p>
                            <div className="mt-8 flex items-center gap-6 border-t border-white/15 pt-6 text-xs text-[#FAF5EE]/75">
                                <span className="inline-flex items-center gap-1.5">
                                    <ShieldCheck className="h-4 w-4 text-[#E2BE74]" />
                                    100% Pure Botanicals
                                </span>
                                <span>•</span>
                                <span>Handcrafted in India</span>
                            </div>
                        </motion.div>
                    </div>
                </div>

                {/* Right Login Form Panel */}
                <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-6 xl:col-span-5 lg:px-14 lg:py-10">
                    <div className="flex items-center justify-between">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C4E42] dark:text-[#FAF5EE]/70 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Store
                        </Link>
                        <Link to="/" className="lg:hidden">
                            <picture>
                                <source srcSet="/images/logo.webp" type="image/webp" />
                                <img
                                    src="/images/logo.jpg"
                                    alt="VEDIKA"
                                    className="h-10 w-10 rounded-full object-cover ring-1 ring-[#C69745]/60"
                                />
                            </picture>
                        </Link>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="mx-auto w-full max-w-md py-10"
                    >
                        {/* Mobile Banner Image */}
                        <div className="relative mb-6 h-32 w-full overflow-hidden rounded-2xl border border-[#C69745]/25 lg:hidden">
                            <picture>
                                <source srcSet="/images/hero.webp" type="image/webp" />
                                <img
                                    src="/images/hero.jpg"
                                    alt="VEDIKA Ayurveda"
                                    className="h-full w-full object-cover"
                                />
                            </picture>
                            <div className="absolute inset-0 bg-gradient-to-r from-[#191614]/75 via-[#191614]/35 to-transparent flex items-center px-5">
                                <div className="text-[#FAF5EE]">
                                    <p
                                        className="text-lg font-semibold tracking-[0.14em]"
                                        style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                                    >
                                        VEDIKA
                                    </p>
                                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2BE74]">
                                        Pure Ayurveda
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6118] dark:text-[#E2BE74]">
                                Customer Sign In
                            </p>
                            <h1
                                className="mt-2 text-4xl font-semibold tracking-tight text-[#191614] dark:text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                Welcome Back
                            </h1>
                            <p className="mt-2 text-sm text-[#5C4E42] dark:text-white/65">
                                Access your orders, wishlist, and personalised Ayurvedic rituals.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-[#E5D8C3] dark:border-white/10 bg-white dark:bg-[#1A1715] p-6 sm:p-8 shadow-[0_18px_50px_rgba(25,22,20,0.06)]">
                            {error && (
                                <div
                                    role="alert"
                                    className="mb-5 flex items-start gap-3 rounded-xl border border-[#87322A]/25 bg-[#87322A]/5 dark:bg-[#87322A]/15 p-3.5 text-sm text-[#5A1E18] dark:text-[#F6D5D1]"
                                >
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#87322A] dark:text-[#F2A69E]" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div>
                                    <label
                                        htmlFor="customer-email"
                                        className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75"
                                    >
                                        Email Address
                                    </label>
                                    <div className="relative group">
                                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                                        <input
                                            id="customer-email"
                                            type="email"
                                            autoComplete="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full rounded-xl border border-[#E5D8C3] dark:border-white/15 bg-[#FAF5EE]/60 dark:bg-[#12100E] py-3 pl-10 pr-4 text-sm text-[#191614] dark:text-white placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white dark:focus:bg-[#151210] focus:outline-none focus:ring-2 focus:ring-[#C69745]/25"
                                            placeholder="you@example.com"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="mb-2 flex items-center justify-between">
                                        <label
                                            htmlFor="customer-password"
                                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75"
                                        >
                                            Password
                                        </label>
                                        <Link
                                            to="/forgot-password"
                                            className="text-xs font-medium text-[#8A6118] dark:text-[#E2BE74] hover:text-[#87322A] transition-colors"
                                        >
                                            Forgot password?
                                        </Link>
                                    </div>
                                    <div className="relative group">
                                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                                        <input
                                            id="customer-password"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full rounded-xl border border-[#E5D8C3] dark:border-white/15 bg-[#FAF5EE]/60 dark:bg-[#12100E] py-3 pl-10 pr-11 text-sm text-[#191614] dark:text-white placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white dark:focus:bg-[#151210] focus:outline-none focus:ring-2 focus:ring-[#C69745]/25"
                                            placeholder="Enter your password"
                                            required
                                        />
                                        <button
                                            type="button"
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8C7B6B] hover:text-[#191614] dark:hover:text-white transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold tracking-wide text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98] disabled:opacity-60"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Signing in...
                                        </>
                                    ) : (
                                        <>
                                            Sign In
                                            <ArrowRight className="h-4 w-4" />
                                        </>
                                    )}
                                </button>
                            </form>

                            <div className="mt-6 border-t border-[#E5D8C3]/80 dark:border-white/10 pt-5 text-center text-sm text-[#5C4E42] dark:text-white/65">
                                Don&apos;t have an account?{' '}
                                <Link
                                    to="/signup"
                                    className="font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline"
                                >
                                    Create account
                                </Link>
                            </div>
                        </div>

                        <p className="mt-5 text-center text-xs text-[#5C4E42] dark:text-white/55">
                            In a hurry? You can also shop with{' '}
                            <Link to="/collections" className="font-medium underline underline-offset-2 hover:text-[#87322A] dark:hover:text-[#E2BE74]">
                                Guest Checkout
                            </Link>
                            .
                        </p>
                    </motion.div>

                    <div className="text-center text-[11px] text-[#8C7B6B]">
                        © {new Date().getFullYear()} VEDIKA Ayurveda. All rights reserved.
                    </div>
                </div>
            </div>
        </>
    );
}
