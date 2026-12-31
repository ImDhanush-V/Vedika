import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import {
    CustomerAuthShell,
    authUnderlineInput,
    authPrimaryButton,
} from '@/components/auth/CustomerAuthShell';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [website, setWebsite] = useState(''); // Honeypot bot trap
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, website }),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(true);
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch {
            setError("We couldn't reach our store right now. Please try again in a moment.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <CustomerAuthShell
                eyebrow="Sent"
                title="Check Your Email"
                subtitle="A reset link is on its way to your inbox."
                backTo="/login"
                backLabel="Sign In"
                imageSrc="/images/1000078468.jpg"
                imageWebp="/images/1000078468.webp"
                imageAlt="VEDIKA Ayurveda"
                panelHeadline="Back to your ritual in moments."
                panelCaption="Follow the link in your email to choose a new password."
            >
                <div className="space-y-6">
                    <div className="flex items-start gap-3 border-l-2 border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3.5 text-sm text-[#3D3229] dark:text-emerald-100">
                        <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        <p>
                            If an account exists for <strong>{email}</strong>, you&apos;ll receive a link shortly. Check spam if you don&apos;t see it.
                        </p>
                    </div>

                    <Link to="/login" className={authPrimaryButton}>
                        Back to Sign In
                        <ArrowRight className="h-4 w-4" />
                    </Link>

                    <button
                        type="button"
                        onClick={() => {
                            setSuccess(false);
                            setEmail('');
                        }}
                        className="w-full py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#7A6A5C] hover:text-[#87322A] transition-colors"
                    >
                        Try another email
                    </button>
                </div>
            </CustomerAuthShell>
        );
    }

    return (
        <CustomerAuthShell
            eyebrow="Account Help"
            title="Forgot Password?"
            subtitle="Enter your email and we'll send you a reset link."
            backTo="/login"
            backLabel="Sign In"
            imageSrc="/images/1000078468.jpg"
            imageWebp="/images/1000078468.webp"
            imageAlt="VEDIKA Ayurveda"
            panelHeadline="Back to your ritual in moments."
            panelCaption="Enter the email linked to your Vedika account to continue."
            footer={
                <p className="text-xs text-[#6A5B4E] dark:text-white/55">
                    Remembered it?{' '}
                    <Link
                        to="/login"
                        className="font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline underline-offset-4"
                    >
                        Sign in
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
                        htmlFor="forgot-email"
                        className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1"
                    >
                        Email
                    </label>
                    <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={authUnderlineInput}
                        placeholder="you@example.com"
                        required
                    />
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={loading} className={authPrimaryButton}>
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
            </form>
        </CustomerAuthShell>
    );
}
