import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { API_URL } from '@/config/api';
import { ADMIN_ROUTES } from '@/config/admin';
import {
    AdminAuthShell,
    adminUnderlineInput,
    adminPrimaryButton,
} from '@/components/auth/AdminAuthShell';

export default function AdminForgotPassword() {
    const [username, setUsername] = useState('');
    const [website, setWebsite] = useState(''); // Honeypot bot trap
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/admin/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, website }),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(true);
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Unable to reach the server right now. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <AdminAuthShell
                eyebrow="Sent"
                title="Check Your Email"
                subtitle="A reset link has been sent to your recovery email."
                backTo={ADMIN_ROUTES.login}
                backLabel="Sign In"
            >
                <div className="space-y-6">
                    <div className="flex items-start gap-3 border-l-2 border-[#C69745] bg-[#C69745]/10 px-4 py-3.5 text-sm text-[#FAF5EE]/85">
                        <CheckCircle className="h-5 w-5 text-[#E2BE74] shrink-0 mt-0.5" />
                        <p>
                            If an account matches <strong className="text-[#FAF5EE]">{username}</strong>, check your recovery inbox shortly.
                        </p>
                    </div>

                    <Link to={ADMIN_ROUTES.login} className={adminPrimaryButton}>
                        Back to Sign In
                        <ArrowRight className="h-4 w-4" />
                    </Link>

                    <button
                        type="button"
                        onClick={() => {
                            setSuccess(false);
                            setUsername('');
                        }}
                        className="w-full py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF5EE]/50 hover:text-[#E2BE74] transition-colors"
                    >
                        Try another username
                    </button>
                </div>
            </AdminAuthShell>
        );
    }

    return (
        <AdminAuthShell
            eyebrow="Account Help"
            title="Forgot Password?"
            subtitle="Enter your username to receive a reset link."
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
                <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                />
                <div>
                    <label
                        htmlFor="admin-forgot-username"
                        className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EE]/60 mb-1"
                    >
                        Username
                    </label>
                    <input
                        id="admin-forgot-username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={adminUnderlineInput}
                        placeholder="Enter username"
                        required
                    />
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={loading} className={adminPrimaryButton}>
                        {loading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            <>
                                Send Reset Link
                                <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </button>
                </div>

                <p className="text-center lg:text-left text-xs text-[#FAF5EE]/50 pt-1">
                    Remembered it?{' '}
                    <Link to={ADMIN_ROUTES.login} className="text-[#E2BE74] hover:underline underline-offset-4">
                        Sign in
                    </Link>
                </p>
            </form>
        </AdminAuthShell>
    );
}
