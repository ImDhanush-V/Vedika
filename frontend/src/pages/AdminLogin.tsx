import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, User, ArrowRight, ArrowLeft, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react'
import { API_URL } from '@/config/api'
import '@/styles/admin.css'

export const AdminLogin = () => {
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await fetch(`${API_URL}/admin/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ username, password }),
            })

            const data = await response.json()

            if (response.ok) {
                localStorage.setItem('adminToken', data.token)
                localStorage.setItem('adminUser', JSON.stringify(data.admin))
                navigate('/admin/dashboard')
            } else {
                setError(data.message || 'Login failed')
            }
        } catch {
            setError('Connection error. Please make sure the server is running.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="admin-layout min-h-screen grid lg:grid-cols-12 bg-[#14110F] text-[#FAF5EE]">
            {/* Left Luxury Command Studio Visual Panel */}
            <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#120F0D]">
                <picture className="absolute inset-0 h-full w-full">
                    <source srcSet="/images/1000078477.webp" type="image/webp" />
                    <img
                        src="/images/1000078477.jpg"
                        alt="VEDIKA Ayurveda Formulations"
                        className="h-full w-full object-cover object-center opacity-75"
                    />
                </picture>
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(circle at 20% 15%, rgba(198,151,69,0.22) 0%, rgba(20,17,15,0) 45%), linear-gradient(180deg, rgba(18,15,13,0.55) 0%, rgba(18,15,13,0.45) 45%, rgba(18,15,13,0.92) 100%)',
                    }}
                />

                <div className="relative z-10 flex w-full flex-col justify-between p-12">
                    <Link to="/" className="inline-flex items-center gap-3 w-fit group">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Ayurveda"
                                className="h-12 w-12 rounded-2xl object-cover ring-2 ring-[#C69745]/70 shadow-[0_0_28px_rgba(198,151,69,0.3)] transition-transform duration-300 group-hover:scale-105"
                            />
                        </picture>
                        <div>
                            <p
                                className="text-xl font-semibold tracking-[0.18em] text-[#FAF5EE]"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </p>
                            <p className="text-[11px] uppercase tracking-[0.26em] text-[#E2BE74]">
                                Command Studio
                            </p>
                        </div>
                    </Link>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="max-w-lg"
                    >
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C69745]/40 bg-[#191614]/65 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2BE74] backdrop-blur-sm">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Operations &amp; Store Control
                        </div>
                        <h2
                            className="text-4xl xl:text-5xl font-medium leading-tight text-[#FAF5EE]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            Manage rituals, orders &amp; customers in real time.
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-[#FAF5EE]/75">
                            Verify UPI payments, update catalog pricing, track shipments, and respond to support inquiries — all from one encrypted workspace.
                        </p>

                        <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#C69745]/25 pt-6">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E2BE74]">RBAC</p>
                                <p className="mt-1 text-xs text-[#FAF5EE]/70">Role-protected routes</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E2BE74]">Live</p>
                                <p className="mt-1 text-xs text-[#FAF5EE]/70">15s order auto-sync</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E2BE74]">Secure</p>
                                <p className="mt-1 text-xs text-[#FAF5EE]/70">HttpOnly &amp; CSRF guard</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Right Dark-Luxury Login Form Panel */}
            <div className="flex flex-col justify-between bg-[#FAF5EE] px-6 py-8 text-[#191614] sm:px-10 lg:col-span-6 xl:col-span-5 lg:px-14 lg:py-10">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C4E42] hover:text-[#87322A] transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Website
                    </button>
                    <picture className="lg:hidden">
                        <source srcSet="/images/logo.webp" type="image/webp" />
                        <img
                            src="/images/logo.jpg"
                            alt="VEDIKA"
                            className="h-10 w-10 rounded-xl object-cover ring-1 ring-[#C69745]/60"
                        />
                    </picture>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="mx-auto w-full max-w-md py-10"
                >
                    {/* Mobile Header Banner */}
                    <div className="relative mb-6 h-32 w-full overflow-hidden rounded-2xl border border-[#C69745]/30 lg:hidden">
                        <picture>
                            <source srcSet="/images/1000078477.webp" type="image/webp" />
                            <img
                                src="/images/1000078477.jpg"
                                alt="VEDIKA Studio"
                                className="h-full w-full object-cover"
                            />
                        </picture>
                        <div className="absolute inset-0 bg-gradient-to-r from-[#161210]/85 via-[#161210]/50 to-transparent flex items-center gap-3 px-5">
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-11 w-11 rounded-xl object-cover ring-1 ring-[#C69745]/70"
                            />
                            <div className="text-[#FAF5EE]">
                                <p
                                    className="text-base font-semibold tracking-[0.16em]"
                                    style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                                >
                                    VEDIKA
                                </p>
                                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2BE74]">
                                    Admin Studio
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mb-8 flex items-center gap-4">
                        <picture className="hidden lg:block shrink-0">
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Logo"
                                className="h-14 w-14 rounded-2xl object-cover ring-2 ring-[#C69745]/50 shadow-[0_8px_24px_rgba(198,151,69,0.22)]"
                            />
                        </picture>
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6118]">
                                Restricted Portal
                            </p>
                            <h1
                                className="text-4xl font-semibold leading-tight text-[#191614]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                Admin Sign In
                            </h1>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D8C3] bg-white p-6 sm:p-8 shadow-[0_20px_60px_rgba(25,22,20,0.08)]">
                        <form onSubmit={handleLogin} className="space-y-5">
                            {error && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-3 rounded-xl border border-[#87322A]/25 bg-[#87322A]/5 p-3.5 text-sm text-[#5A1E18]"
                                >
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#87322A]" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="admin-username"
                                    className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42]"
                                >
                                    Username or Email
                                </label>
                                <div className="relative group">
                                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 transition-colors group-focus-within:text-[#87322A]" />
                                    <input
                                        id="admin-username"
                                        type="text"
                                        autoComplete="username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="w-full rounded-xl border border-[#E5D8C3] bg-[#FAF5EE]/60 py-3 pl-10 pr-4 text-sm text-[#191614] placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C69745]/25"
                                        placeholder="admin or pureayurvedicvedika@gmail.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label
                                        htmlFor="admin-password"
                                        className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4E42]"
                                    >
                                        Password
                                    </label>
                                    <Link
                                        to="/admin/forgot-password"
                                        className="text-xs font-medium text-[#8A6118] hover:text-[#87322A] transition-colors"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative group">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6118]/70 transition-colors group-focus-within:text-[#87322A]" />
                                    <input
                                        id="admin-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full rounded-xl border border-[#E5D8C3] bg-[#FAF5EE]/60 py-3 pl-10 pr-11 text-sm text-[#191614] placeholder:text-[#8C7B6B] transition-all focus:border-[#C69745] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C69745]/25"
                                        placeholder="Enter your password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8C7B6B] hover:text-[#191614] transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold tracking-wide text-[#FAF5EE] shadow-[0_8px_24px_rgba(25,22,20,0.2)] transition-all duration-150 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                                style={{
                                    background: loading
                                        ? '#5C4E42'
                                        : 'linear-gradient(135deg, #191614 0%, #3A2C22 100%)',
                                }}
                            >
                                {loading ? (
                                    <>
                                        <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                        Authenticating...
                                    </>
                                ) : (
                                    <>
                                        Access Dashboard
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#5C4E42]">
                        <ShieldCheck className="h-4 w-4 text-[#8A6118]" />
                        <span>Authorised Vedika Ayurveda administrators only</span>
                    </div>
                </motion.div>

                <div className="text-center text-[11px] text-[#8C7B6B]">
                    VEDIKA Ayurveda Command Studio • Protected Session
                </div>
            </div>
        </div>
    )
}

export default AdminLogin;
