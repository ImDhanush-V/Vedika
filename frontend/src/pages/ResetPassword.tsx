import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import {
    CustomerAuthShell,
    authUnderlineInput,
    authPrimaryButton,
} from '@/components/auth/CustomerAuthShell';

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
            setError('This link is no longer valid. Please request a new reset link.');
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(true);
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch {
            setError("We couldn't update your password right now. Please try again in a moment.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <CustomerAuthShell
                eyebrow="Updated"
                title="Password Reset"
                subtitle="Your new password is ready to use."
                backTo="/login"
                backLabel="Sign In"
                imageSrc="/images/1000078476.jpg"
                imageWebp="/images/1000078476.webp"
                imageAlt="VEDIKA Ayurveda"
            >
                <div className="space-y-6">
                    <div className="flex items-start gap-3 border-l-2 border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3.5 text-sm text-[#3D3229] dark:text-emerald-100">
                        <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        <p>Sign in with your new password to continue exploring Vedika.</p>
                    </div>
                    <button type="button" onClick={() => navigate('/login')} className={authPrimaryButton}>
                        Sign In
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
                title="Request a New Link"
                subtitle="This reset link is missing or has already been used."
                backTo="/forgot-password"
                backLabel="Forgot Password"
                imageSrc="/images/1000078476.jpg"
                imageWebp="/images/1000078476.webp"
                imageAlt="VEDIKA Ayurveda"
            >
                <Link to="/forgot-password" className={authPrimaryButton}>
                    Get New Reset Link
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </CustomerAuthShell>
        );
    }

    return (
        <CustomerAuthShell
            eyebrow="New Password"
            title="Reset Password"
            subtitle="Choose a fresh password for your account."
            backTo="/login"
            backLabel="Sign In"
            imageSrc="/images/1000078476.jpg"
            imageWebp="/images/1000078476.webp"
            imageAlt="VEDIKA Ayurveda"
            panelHeadline="A fresh start for your Vedika account."
            panelCaption="Choose a password you haven't used before."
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
                    <label htmlFor="reset-password" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        New Password
                    </label>
                    <div className="relative">
                        <input
                            id="reset-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${authUnderlineInput} pr-10`}
                            placeholder="Enter new password"
                            required
                            minLength={8}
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
                    <p className="mt-1.5 text-[11px] text-[#8C7B6B]">
                        8+ characters with capital letter, number &amp; symbol.
                    </p>
                </div>

                <div>
                    <label htmlFor="reset-confirm-password" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        Confirm Password
                    </label>
                    <div className="relative">
                        <input
                            id="reset-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`${authUnderlineInput} pr-10`}
                            placeholder="Confirm new password"
                            required
                        />
                        <button
                            type="button"
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 text-[#8C7B6B] hover:text-[#191614] dark:hover:text-white transition-colors"
                        >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={loading} className={authPrimaryButton}>
                        {loading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Updating...
                            </>
                        ) : (
                            <>
                                Update Password
                                <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </button>
                </div>
            </form>
        </CustomerAuthShell>
    );
}
