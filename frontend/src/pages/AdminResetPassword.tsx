import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, AlertCircle, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { API_URL } from '@/config/api';
import { ADMIN_ROUTES } from '@/config/admin';
import {
    AdminAuthShell,
    adminUnderlineInput,
    adminPrimaryButton,
} from '@/components/auth/AdminAuthShell';

export default function AdminResetPassword() {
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
            setError('Password must include uppercase, lowercase, number, and symbol (@$!%*?&)');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/admin/reset-password/${token}`, {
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
            setError('Unable to update password right now. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <AdminAuthShell
                eyebrow="Updated"
                title="Password Reset"
                subtitle="Your new password is ready to use."
                backTo={ADMIN_ROUTES.login}
                backLabel="Sign In"
            >
                <div className="space-y-6">
                    <div className="flex items-start gap-3 border-l-2 border-[#C69745] bg-[#C69745]/10 px-4 py-3.5 text-sm text-[#FAF5EE]/85">
                        <CheckCircle className="h-5 w-5 text-[#E2BE74] shrink-0 mt-0.5" />
                        <p>Sign in with your new password to return to your store.</p>
                    </div>
                    <button type="button" onClick={() => navigate(ADMIN_ROUTES.login)} className={adminPrimaryButton}>
                        Sign In
                        <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </AdminAuthShell>
        );
    }

    if (!token) {
        return (
            <AdminAuthShell
                eyebrow="Link Expired"
                title="Request a New Link"
                subtitle="This reset link is missing or has already been used."
                backTo={ADMIN_ROUTES.forgotPassword}
                backLabel="Forgot Password"
            >
                <Link to={ADMIN_ROUTES.forgotPassword} className={adminPrimaryButton}>
                    Get New Reset Link
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </AdminAuthShell>
        );
    }

    return (
        <AdminAuthShell
            eyebrow="New Password"
            title="Reset Password"
            subtitle="Choose a new password for your store account."
            backTo={ADMIN_ROUTES.login}
            backLabel="Sign In"
        >
            {error && (
                <div
                    role="alert"
                    className="mb-6 flex items-start gap-2.5 border-l-2 border-[#E07A6B] bg-[#87322A]/20 px-3.5 py-2.5 text-xs sm:text-sm text-[#F8D7D2]"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E07A6B]" />
                    <span>{error}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="admin-reset-password" className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EE]/60 mb-1">
                        New Password
                    </label>
                    <div className="relative">
                        <input
                            id="admin-reset-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${adminUnderlineInput} pr-10`}
                            placeholder="Enter new password"
                            required
                            minLength={8}
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 text-white/40 hover:text-[#E2BE74] transition-colors"
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#FAF5EE]/45">
                        8+ characters with capital letter, number &amp; symbol (@$!%*?&)
                    </p>
                </div>

                <div>
                    <label htmlFor="admin-reset-confirm" className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EE]/60 mb-1">
                        Confirm Password
                    </label>
                    <div className="relative">
                        <input
                            id="admin-reset-confirm"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`${adminUnderlineInput} pr-10`}
                            placeholder="Confirm new password"
                            required
                        />
                        <button
                            type="button"
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 text-white/40 hover:text-[#E2BE74] transition-colors"
                        >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={loading} className={adminPrimaryButton}>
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
        </AdminAuthShell>
    );
}
