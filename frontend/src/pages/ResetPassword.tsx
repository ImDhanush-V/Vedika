import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, Loader2, CheckCircle, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import { CustomerAuthShell } from '@/components/auth/CustomerAuthShell';

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!token) {
            setError('Invalid or missing reset token. Please request a new password reset link.');
        }
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters long');
            return;
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
        if (!passwordRegex.test(password)) {
            setError('Password must contain uppercase, lowercase, number, and special character (@$!%*?&)');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/users/reset-password/${token}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ password }),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(true);
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Network error. Please check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    const inputClasses =
        'w-full rounded-xl border border-[#E5D8C3] dark:border-white/15 bg-[#FAF5EE]/60 dark:bg-[#12100E] py-3 pl-10 pr-11 text-sm text-[#191614] dark:text-white placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white dark:focus:bg-[#151210] focus:outline-none focus:ring-2 focus:ring-[#C69745]/25';

    if (success) {
        return (
            <CustomerAuthShell
                eyebrow="All Set"
                title="Password Updated"
                subtitle="Your account password has been changed securely."
                imageSrc="/images/1000078476.jpg"
                imageWebp="/images/1000078476.webp"
                imageAlt="VEDIKA Ayurveda"
            >
                <div className="text-center">
                    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/30">
                        <CheckCircle className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <p className="text-sm text-[#5C4E42] dark:text-white/75 leading-relaxed">
                        This reset link has now been permanently closed. You can sign in using your new password.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98]"
                    >
                        Go to Login
                        <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </CustomerAuthShell>
        );
    }

    if (!token) {
        return (
            <CustomerAuthShell
                eyebrow="Link Expired"
                title="Invalid Reset Link"
                subtitle="This link is missing, expired, or has already been used."
                backTo="/forgot-password"
                backLabel="Request New Link"
                imageSrc="/images/1000078476.jpg"
                imageWebp="/images/1000078476.webp"
                imageAlt="VEDIKA Ayurveda"
            >
                <div className="text-center">
                    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#87322A]/10">
                        <AlertCircle className="h-7 w-7 text-[#87322A] dark:text-[#F2A69E]" />
                    </div>
                    <p className="text-sm text-[#5C4E42] dark:text-white/75">
                        For your security, each reset link works only once. Please request a fresh one below.
                    </p>
                    <Link
                        to="/forgot-password"
                        className="mt-6 block w-full rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98]"
                    >
                        Request New Link
                    </Link>
                </div>
            </CustomerAuthShell>
        );
    }

    return (
        <CustomerAuthShell
            eyebrow="New Password"
            title="Reset Password"
            subtitle="Choose a strong password you haven't used recently."
            imageSrc="/images/1000078476.jpg"
            imageWebp="/images/1000078476.webp"
            imageAlt="VEDIKA Ayurveda"
            panelHeadline="A fresh start for your Vedika account."
            panelCaption="We enforce strong passwords and block reuse of your last 5 passwords to keep your account protected."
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

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label htmlFor="reset-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        New Password
                    </label>
                    <div className="relative group">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="reset-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={inputClasses}
                            placeholder="Enter new password"
                            required
                            minLength={8}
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
                    <label htmlFor="reset-confirm-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75">
                        Confirm Password
                    </label>
                    <div className="relative group">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="reset-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={inputClasses}
                            placeholder="Confirm new password"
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
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold tracking-wide text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98] disabled:opacity-60"
                >
                    {loading ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Resetting Password...
                        </>
                    ) : (
                        <>
                            Reset Password
                            <ArrowRight className="h-4 w-4" />
                        </>
                    )}
                </button>
            </form>
        </CustomerAuthShell>
    );
}
