import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, Loader2, CheckCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import {
    CustomerAuthShell,
    authUnderlineInput,
    authPrimaryButton,
} from '@/components/auth/CustomerAuthShell';

export default function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [website, setWebsite] = useState(''); // Honeypot bot trap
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, website }),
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
                    ? 'Please check your email to verify your account.'
                    : 'Your account is ready! Redirecting to sign in...'
            );
            setSuccess(true);
            setTimeout(() => navigate('/login'), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <CustomerAuthShell
            eyebrow="Join Vedika"
            title="Create Account"
            subtitle="Save favourites, view orders, and shop effortlessly."
            backTo="/login"
            backLabel="Sign In"
            imageSrc="/images/1000078466.jpg"
            imageWebp="/images/1000078466.webp"
            imageAlt="VEDIKA Ayurveda Collection"
            showLeadShowcase={false}
            footer={
                <p className="text-xs text-[#6A5B4E] dark:text-white/55">
                    Already have an account?{' '}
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

            {success && (
                <div className="mb-6 flex items-start gap-2.5 border-l-2 border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 px-3.5 py-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                        <p className="font-semibold">Welcome to Vedika</p>
                        <p className="mt-0.5 opacity-85">{successMessage}</p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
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
                    <label htmlFor="signup-name" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        Full Name
                    </label>
                    <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={authUnderlineInput}
                        placeholder="Your full name"
                        required
                    />
                </div>

                <div>
                    <label htmlFor="signup-email" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        Email
                    </label>
                    <input
                        id="signup-email"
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
                    <label htmlFor="signup-password" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        Password
                    </label>
                    <div className="relative">
                        <input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${authUnderlineInput} pr-10`}
                            placeholder="Create password"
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
                    <p className="mt-1.5 text-[11px] text-[#8C7B6B]">
                        8+ characters with capital letter, number &amp; symbol.
                    </p>
                </div>

                <div>
                    <label htmlFor="signup-confirm-password" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6A5C] dark:text-white/60 mb-1">
                        Confirm Password
                    </label>
                    <div className="relative">
                        <input
                            id="signup-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`${authUnderlineInput} pr-10`}
                            placeholder="Re-enter password"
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
                    <button type="submit" disabled={loading || success} className={authPrimaryButton}>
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
                </div>
            </form>
        </CustomerAuthShell>
    );
}
