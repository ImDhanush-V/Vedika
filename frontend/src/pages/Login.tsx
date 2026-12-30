import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, Loader2, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { API_URL } from '@/config/api';
import TwoFactorAuth from '@/components/TwoFactorAuth';
import {
    CustomerAuthShell,
    authUnderlineInput,
    authPrimaryButton,
} from '@/components/auth/CustomerAuthShell';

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
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ email: email.trim(), password }),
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
            setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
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

            <CustomerAuthShell
                eyebrow="Welcome Back"
                title="Sign In"
                subtitle="Access your saved rituals, wishlist, and orders."
                backTo="/"
                backLabel="Store"
                imageSrc="/images/vedika-login-showcase.jpg"
                imageWebp="/images/vedika-login-showcase.webp"
                imageAlt="Vedika, Pure Care. Naturally. Full Collection"
                panelHeadline="Pure care, naturally crafted."
                panelCaption="Natural Beauty • Better Wellness • A Happier You"
                showLeadShowcase={true}
                showFounderNote={true}
                footer={
                    <div className="space-y-5">
                        <div className="flex items-center gap-3.5">
                            <span className="h-px flex-1 bg-[#E5D7C2] dark:bg-white/15" />
                            <span className="text-[10px] uppercase tracking-[0.22em] text-[#9C8C7C]">
                                New here?
                            </span>
                            <span className="h-px flex-1 bg-[#E5D7C2] dark:bg-white/15" />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                            <Link
                                to="/signup"
                                className="inline-flex min-h-[44px] sm:min-h-[46px] items-center justify-center rounded-full border border-[#87322A]/45 px-3 text-[11px] sm:text-xs font-medium uppercase tracking-[0.1em] sm:tracking-[0.14em] text-[#87322A] dark:text-[#E2BE74] dark:border-[#E2BE74]/40 transition-all duration-300 hover:bg-[#87322A] hover:text-[#FAF5EE] hover:border-[#87322A] active:scale-[0.98]"
                            >
                                Create Account
                            </Link>
                            <Link
                                to="/collections"
                                className="group inline-flex min-h-[44px] sm:min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#D5C3A6] dark:border-white/20 px-3 text-[11px] sm:text-xs font-medium uppercase tracking-[0.1em] sm:tracking-[0.14em] text-[#5B4D41] dark:text-white/75 transition-all duration-300 hover:border-[#C69745] hover:text-[#191614] dark:hover:text-[#FAF5EE] active:scale-[0.98]"
                            >
                                Browse Store
                                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </Link>
                        </div>
                    </div>
                }
                belowFooter={
                    /* Refined Founder's Glow Note on Mobile (Desktop version lives in carousel) */
                    <Link
                        to="/#philosophy"
                        className="group flex lg:hidden items-center gap-3.5 border-t border-[#E5D7C2] dark:border-white/10 pt-5 transition-opacity hover:opacity-90 active:scale-[0.99]"
                    >
                        <picture className="shrink-0">
                            <source srcSet="/images/vedika-founder-glow.webp" type="image/webp" />
                            <img
                                src="/images/vedika-founder-glow.jpg"
                                alt="Dr. Bhanupriya, Founder of Vedika"
                                className="h-12 w-12 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-[0_6px_16px_rgba(25,22,20,0.12)]"
                            />
                        </picture>
                        <div className="min-w-0 flex-1">
                            <p
                                className="text-[15px] italic leading-snug text-[#191614] dark:text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                &ldquo;Real Ayurveda for calm, naturally luminous skin.&rdquo;
                            </p>
                            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#9A6E26] dark:text-[#E2BE74]">
                                Dr. Bhanupriya • Founder
                            </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9A6E26] transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>
                }
            >
                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-start gap-2.5 border-l-2 border-[#87322A] bg-[#87322A]/5 px-3.5 py-2.5 text-xs sm:text-sm text-[#6E251E] dark:text-[#F6D5D1]"
                    >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#87322A]" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                    <div>
                        <label
                            htmlFor="customer-email"
                            className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A6A5C] dark:text-white/60 mb-1"
                        >
                            Email
                        </label>
                        <input
                            id="customer-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={authUnderlineInput}
                            placeholder="you@example.com"
                            required
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label
                                htmlFor="customer-password"
                                className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A6A5C] dark:text-white/60"
                            >
                                Password
                            </label>
                            <Link
                                to="/forgot-password"
                                className="text-[11px] font-medium text-[#9A6E26] dark:text-[#E2BE74] hover:text-[#87322A] hover:underline underline-offset-4 transition-colors"
                            >
                                Forgot?
                            </Link>
                        </div>
                        <div className="relative">
                            <input
                                id="customer-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`${authUnderlineInput} pr-10`}
                                placeholder="Enter password"
                                required
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-0 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-[#8C7B6B] hover:text-[#191614] hover:bg-[#191614]/5 dark:hover:text-white transition-all active:scale-90"
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    <div className="pt-2">
                        <button type="submit" disabled={loading} className={authPrimaryButton}>
                            {loading ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </CustomerAuthShell>
        </>
    );
}
