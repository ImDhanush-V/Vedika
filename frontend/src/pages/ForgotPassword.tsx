import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import { CustomerAuthShell } from '@/components/auth/CustomerAuthShell';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/users/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email }),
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

    if (success) {
        return (
            <CustomerAuthShell
                eyebrow="Reset Link Sent"
                title="Check Your Email"
                subtitle="A single-use secure link is on its way to your inbox."
                imageSrc="/images/1000078468.jpg"
                imageWebp="/images/1000078468.webp"
                imageAlt="VEDIKA Ayurveda"
                panelHeadline="Secure recovery, crafted for peace of mind."
                panelCaption="Reset links are hashed, single-use, and expire automatically after 1 hour."
            >
                <div className="text-center">
                    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/30">
                        <CheckCircle className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <p className="text-sm text-[#5C4E42] dark:text-white/75 leading-relaxed">
                        If an account exists for{' '}
                        <strong className="font-semibold text-[#191614] dark:text-white">{email}</strong>,
                        you&apos;ll receive a password reset link shortly.
                    </p>
                    <p className="mt-3 text-xs text-[#8C7B6B] dark:text-white/55">
                        Don&apos;t see it? Check your spam or promotions folder.
                    </p>
                    <div className="mt-6 space-y-3">
                        <button
                            type="button"
                            onClick={() => {
                                setSuccess(false);
                                setEmail('');
                            }}
                            className="w-full rounded-xl border border-[#C69745]/50 py-3 text-sm font-semibold text-[#8A6118] dark:text-[#E2BE74] transition-all duration-150 hover:bg-[#FAF5EE] dark:hover:bg-white/5 active:scale-[0.98]"
                        >
                            Try Another Email
                        </button>
                        <Link
                            to="/login"
                            className="block w-full rounded-xl bg-[#87322A] py-3 text-sm font-semibold text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98]"
                        >
                            Back to Login
                        </Link>
                    </div>
                </div>
            </CustomerAuthShell>
        );
    }

    return (
        <CustomerAuthShell
            eyebrow="Account Recovery"
            title="Forgot Password?"
            subtitle="Enter your registered email and we'll send you a one-time reset link."
            imageSrc="/images/1000078468.jpg"
            imageWebp="/images/1000078468.webp"
            imageAlt="VEDIKA Ayurveda"
            panelHeadline="We'll get you back to your ritual in moments."
            panelCaption="Reset links are SHA-256 hashed, work once, and automatically expire after 1 hour for your safety."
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
                    <label
                        htmlFor="forgot-email"
                        className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42] dark:text-white/75"
                    >
                        Email Address
                    </label>
                    <div className="relative group">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 group-focus-within:text-[#87322A]" />
                        <input
                            id="forgot-email"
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

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#87322A] py-3.5 text-sm font-semibold tracking-wide text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98] disabled:opacity-60"
                >
                    {loading ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Sending Reset Link...
                        </>
                    ) : (
                        <>
                            Send Reset Link
                            <ArrowRight className="h-4 w-4" />
                        </>
                    )}
                </button>
            </form>

            <div className="mt-6 border-t border-[#E5D8C3]/80 dark:border-white/10 pt-5 text-center text-sm text-[#5C4E42] dark:text-white/65">
                Remember your password?{' '}
                <Link to="/login" className="font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline">
                    Sign in
                </Link>
            </div>
        </CustomerAuthShell>
    );
}
