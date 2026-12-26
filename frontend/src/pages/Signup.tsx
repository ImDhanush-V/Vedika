import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, AlertCircle, Loader2, CheckCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import { CustomerAuthShell } from '@/components/auth/CustomerAuthShell';

export default function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            setLoading(false);
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters long');
            setLoading(false);
            return;
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
        if (!passwordRegex.test(password)) {
            setError('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)');
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_URL}/users/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                if (data.errors && Array.isArray(data.errors)) {
                    const errorMessages = data.errors.map((err: { message: string }) => err.message).join('. ');
                    throw new Error(errorMessages);
                }
                throw new Error(data.message || 'Signup failed');
            }

            setSuccessMessage(
                data.requiresVerification
                    ? 'Please check your email to verify your account. Redirecting to login...'
                    : 'Your account is active! Redirecting to login...'
            );
            setSuccess(true);
            setTimeout(() => navigate('/login'), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    const inputClasses =
        'w-full rounded-xl border border-[#E5D8C3] dark:border-white/15 bg-[#FAF5EE]/60 dark:bg-[#12100E] py-3 pl-10 pr-4 text-sm text-[#191614] dark:text-white placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white dark:focus:bg-[#151210] focus:outline-none focus:ring-2 focus:ring-[#C69745]/25';

    return (
        <CustomerAuthShell
            eyebrow="Join Vedika"
            title="Create Account"
            subtitle="Start your Ayurvedic ritual with order tracking, saved addresses & wishlist sync."
            backTo="/"
            backLabel="Back to Store"
            imageSrc="/images/1000078466.jpg"
            imageWebp="/images/1000078466.webp"
            imageAlt="VEDIKA Herbal Care Collection"
            panelHeadline="Begin your journey to timeless botanical glow."
            panelCaption="Cold-pressed oils, saffron-infused gels, and handcrafted formulations inspired by classic Vedic rituals."
            footer={
                <p className="text-xs text-[#5C4E42] dark:text-white/55">
                    Prefer to check out without an account?{' '}
                    <Link to="/collections" className="font-medium underline underline-offset-2 hover:text-[#87322A] dark:hover:text-[#E2BE74]">
                        Continue as Guest
                    </Link>
                </p>
            }
        >
            {error && (
                <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-xl border border-[#87322A]/25 bg-[#87322A]/5 dark:bg-[#87322A]/15 p-3.5 text-sm text-[#5A1E18] dark:text-[#F6D5D1]"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#87322A] dark:text-[#F2A69E]" />
                    <span>{error}</span>
                </div>
            )}

            {success && (
                <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-600/25 bg-emerald-50 dark:bg-emerald-900/20 p-3.5 text-sm text-emerald-900 dark:text-emerald-200">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                        <p className="font-semibold">Registration successful!</p>
                        <p className="mt-0.5">{successMessage || 'Redirecting to login...'}</p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="signup-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        Full Name
                    </label>
                    <div className="relative group">
                        <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="signup-name"
                            type="text"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={inputClasses}
                            placeholder="Your full name"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="signup-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        Email Address
                    </label>
                    <div className="relative group">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="signup-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={inputClasses}
                            placeholder="you@example.com"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="signup-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        Password
                    </label>
                    <div className="relative group">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${inputClasses} pr-11`}
                            placeholder="Create a strong password"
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
                    <p className="mt-1.5 text-[11px] text-[#5C4E42] dark:text-white/55">
                        Min 8 characters with uppercase, lowercase, number &amp; special char (@$!%*?&amp;)
                    </p>
                </div>

                <div>
                    <label htmlFor="signup-confirm-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        Confirm Password
                    </label>
                    <div className="relative group">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="signup-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`${inputClasses} pr-11`}
                            placeholder="Re-enter your password"
                            required
                        />
                        <button
                            type="button"
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8C7B6B] hover:text-[#191614] dark:hover:text-white transition-colors"
                        >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading || success}
                    className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold tracking-wide text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98] disabled:opacity-60"
                >
                    {loading ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating account...
                        </>
                    ) : (
                        <>
                            Create Account
                            <ArrowRight className="h-4 w-4" />
                        </>
                    )}
                </button>
            </form>

            <div className="mt-6 border-t border-[#E5D8C3]/80 dark:border-white/10 pt-5 text-center text-sm text-[#5C4E42] dark:text-white/65">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline">
                    Sign in
                </Link>
            </div>
        </CustomerAuthShell>
    );
}
