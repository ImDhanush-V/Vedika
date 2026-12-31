import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { API_URL } from '@/config/api';
import { ADMIN_ROUTES } from '@/config/admin';
import {
    AdminAuthShell,
    adminUnderlineInput,
    adminPrimaryButton,
} from '@/components/auth/AdminAuthShell';

export const AdminLogin = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [website, setWebsite] = useState(''); // Honeypot bot trap
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ username, password, website }),
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('adminToken', data.token);
                localStorage.setItem('adminUser', JSON.stringify(data.admin));
                navigate(ADMIN_ROUTES.dashboard);
            } else {
                setError(data.message || 'Login failed');
            }
        } catch {
            setError('Unable to sign in right now. Please check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminAuthShell
            eyebrow="Vedika Store"
            title="Sign In"
            subtitle="Manage your orders, collection, and customers."
            backTo="/"
            backLabel="Store"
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

            <form onSubmit={handleLogin} className="space-y-6">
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
                        htmlFor="admin-username"
                        className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EE]/60 mb-1"
                    >
                        Username or Email
                    </label>
                    <input
                        id="admin-username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={adminUnderlineInput}
                        placeholder="Enter username or email"
                        required
                    />
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label
                            htmlFor="admin-password"
                            className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EE]/60"
                        >
                            Password
                        </label>
                        <Link
                            to={ADMIN_ROUTES.forgotPassword}
                            className="text-[11px] font-medium text-[#C69745] hover:text-[#E2BE74] hover:underline underline-offset-4 transition-colors"
                        >
                            Forgot?
                        </Link>
                    </div>
                    <div className="relative">
                        <input
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${adminUnderlineInput} pr-10`}
                            placeholder="Enter password"
                            required
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-0 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-white/45 hover:text-[#E2BE74] hover:bg-white/5 transition-all active:scale-90"
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={loading} className={adminPrimaryButton}>
                        {loading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Signing in...
                            </>
                        ) : (
                            <>
                                Sign In
                                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                            </>
                        )}
                    </button>
                </div>
            </form>
        </AdminAuthShell>
    );
};

export default AdminLogin;
