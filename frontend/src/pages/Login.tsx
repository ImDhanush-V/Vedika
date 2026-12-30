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
                footer={
                    <p className="text-xs text-[#6A5B4E] dark:text-white/55">
                        New to Vedika?{' '}
                        <Link
                            to="/signup"
                            className="font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline underline-offset-4"
                        >
                            Create an account
                        </Link>
                    </p>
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

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label
                            htmlFor="customer-email"
                            className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1"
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
                                className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60"
                            >
                                Password
                            </label>
                            <Link
                                to="/forgot-password"
                                className="text-[11px] font-medium text-[#9A6E26] dark:text-[#E2BE74] hover:text-[#87322A] transition-colors"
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
                                className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 text-[#8C7B6B] hover:text-[#191614] dark:hover:text-white transition-colors"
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
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </CustomerAuthShell>
        </>
    );
}
