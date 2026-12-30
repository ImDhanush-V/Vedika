import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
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

            <div
                className="relative min-h-screen w-full overflow-x-clip text-[#3A1F0C]"
                style={{
                    background:
                        'radial-gradient(circle at 18% 12%, #FAF1E6 0%, #F6E7D5 48%, #EEDAC2 100%)',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                }}
            >
                {/* Quiet Top Return Link */}
                <div className="relative z-20 mx-auto flex max-w-[1260px] items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-wide text-[#5A3418] transition-colors hover:text-[#2F4A1E]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Store</span>
                    </Link>
                </div>

                {/* Main Split Showcase Layout */}
                <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-[1260px] flex-col items-center justify-center gap-6 px-4 pb-10 pt-2 sm:px-8 lg:flex-row lg:gap-12 lg:py-8">
                    {/* Left: Exact Vedika Collection Showcase Photo (never cropped) */}
                    <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[440px] sm:max-w-[500px] lg:max-w-[560px] lg:flex-1"
                    >
                        <picture className="block w-full overflow-hidden rounded-[24px] sm:rounded-[30px] shadow-[0_22px_60px_rgba(90,50,20,0.14)] ring-1 ring-[#C6A27E]/25">
                            <source srcSet="/images/vedika-login-showcase.webp" type="image/webp" />
                            <img
                                src="/images/vedika-login-showcase.jpg"
                                alt="Vedika, Pure Care. Naturally. Saffron Face Pack, Hair Oil, Hair Cleanser, Kumkumadi Face Brightening Oil and Aloe Vera Saffron Gel"
                                className="block h-auto w-full object-contain"
                                loading="eager"
                            />
                        </picture>
                    </motion.div>

                    {/* Right: Warm Ivory Rounded Login Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className="flex w-full justify-center lg:max-w-[520px] lg:flex-1"
                    >
                        <form
                            onSubmit={handleSubmit}
                            className="flex w-full max-w-[500px] flex-col gap-4 rounded-[28px] bg-[#FCF5EF]/95 px-6 py-8 sm:px-10 sm:py-11 shadow-[0_18px_52px_rgba(90,50,20,0.14)] ring-1 ring-[#DECBB6]/70 backdrop-blur-sm"
                        >
                            {/* Heading */}
                            <div className="mb-1 text-center">
                                <h1 className="m-0 text-[38px] font-bold leading-[1.08] tracking-tight text-[#3A1F0C] sm:text-[46px]">
                                    Welcome Back!
                                </h1>
                                <p className="mt-1.5 text-[19px] font-semibold text-[#66462E] sm:text-[22px]">
                                    Login to your Vedika account
                                </p>
                            </div>

                            {error && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2.5 rounded-[14px] border border-[#87322A]/25 bg-[#87322A]/5 px-4 py-3 text-[15px] font-sans text-[#6B1F24]"
                                >
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#87322A]" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Email Input */}
                            <input
                                type="email"
                                aria-label="Email address"
                                placeholder="Email Address"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="h-[54px] w-full rounded-[14px] border border-[#C3AC95] bg-[#FFFAF5] px-4 text-[16px] font-medium text-[#3A1F0C] placeholder:text-[#8F7A66] transition-all focus:border-[#704522] focus:outline-none focus:ring-2 focus:ring-[#704522]/15 font-sans sm:h-[56px] sm:px-[18px]"
                            />

                            {/* Password Input with integrated Show/Hide toggle */}
                            <div className="relative flex items-center">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    aria-label="Password"
                                    placeholder="Password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="h-[54px] w-full rounded-[14px] border border-[#C3AC95] bg-[#FFFAF5] pl-4 pr-16 text-[16px] font-medium text-[#3A1F0C] placeholder:text-[#8F7A66] transition-all focus:border-[#704522] focus:outline-none focus:ring-2 focus:ring-[#704522]/15 font-sans sm:h-[56px] sm:pl-[18px]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3.5 rounded-lg px-2 py-1 text-[16px] font-semibold text-[#5A3418] transition-colors hover:text-[#2F4A1E]"
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>

                            {/* Forgot Password */}
                            <Link
                                to="/forgot-password"
                                className="self-end -mt-1 text-[17px] font-semibold text-[#5A3418] transition-colors hover:text-[#2F4A1E]"
                            >
                                Forgot Password?
                            </Link>

                            {/* Primary LOGIN Pill */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="mt-1 inline-flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#704522] text-[18px] font-bold tracking-[0.12em] text-white shadow-[0_10px_26px_rgba(112,69,34,0.28)] transition-all hover:bg-[#5A3418] active:scale-[0.985] disabled:opacity-65 sm:h-[56px]"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        <span>LOGGING IN...</span>
                                    </>
                                ) : (
                                    'LOGIN'
                                )}
                            </button>

                            {/* Delicate Divider */}
                            <div className="flex items-center gap-3 py-0.5 text-[16px] text-[#7A614A]">
                                <span className="h-px flex-1 bg-[#D8C4AE]" />
                                <span>or</span>
                                <span className="h-px flex-1 bg-[#D8C4AE]" />
                            </div>

                            {/* Secondary Create Account Outlined Pill */}
                            <button
                                type="button"
                                onClick={() => navigate('/signup')}
                                className="h-[52px] w-full rounded-full border border-[#8A5A32] bg-transparent text-[18px] font-bold tracking-[0.04em] text-[#5A3418] transition-all hover:bg-[#704522]/6 hover:text-[#3A1F0C] active:scale-[0.985] sm:h-[56px]"
                            >
                                Create Account
                            </button>

                            {/* Brand Tagline */}
                            <p className="mt-1 text-center text-[15px] font-semibold tracking-wide text-[#6A4C34] sm:text-[17px]">
                                Natural Beauty &bull; Better Wellness &bull; A Happier You
                            </p>
                        </form>
                    </motion.div>
                </div>
            </div>
        </>
    );
}
