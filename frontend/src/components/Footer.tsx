import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Instagram, Youtube, Mail, Phone, Plus, Minus, Check } from 'lucide-react'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { VedikaWordmark } from '@/components/ui/VedikaWordmark'
import type { Product } from '@/types/product'

interface FooterGroup {
    id: string
    heading: string
    links: { label: string; to: string }[]
}

const socialLinks = [
    {
        icon: Instagram,
        href: 'https://www.instagram.com/vedika_pure_ayur?stkn=emRzOTlkMHpudnVv',
        label: 'Instagram',
        external: true,
    },
    { icon: Youtube, href: 'https://www.youtube.com', label: 'YouTube', external: true },
    { icon: Mail, href: 'mailto:pureayurvedicvedika@gmail.com', label: 'Email', external: false },
    { icon: Phone, href: 'tel:+919380164882', label: 'Phone', external: false },
]

const paymentBadges = [
    { label: 'UPI', style: 'bg-[#FAF5EE] text-[#191614]' },
    { label: 'RuPay', style: 'bg-[#FAF5EE] text-[#1A4E8A]' },
    { label: 'VISA', style: 'bg-[#1A3C8B] text-white' },
    { label: 'Mastercard', style: 'bg-[#1F1B18] text-[#F5C563] border border-white/20' },
    { label: 'NetBanking', style: 'bg-[#FAF5EE] text-[#2F3A32]' },
    { label: 'COD', style: 'bg-[#C69745]/20 text-[#E8C574] border border-[#C69745]/45' },
]

const shortProductName = (name: string) =>
    name
        .replace(/^Vedika\s+/i, '')
        .replace(/Face Brightening Oil/i, 'Oil')
        .replace(/Aloe Vera Saffron Gel/i, 'Aloe Saffron Gel')
        .trim()

export const Footer = () => {
    const [email, setEmail] = useState('')
    const [subscribed, setSubscribed] = useState(false)
    const [openGroup, setOpenGroup] = useState<string | null>(null)
    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts)

    // Keep footer Shop links synced to live DB UUIDs & Admin-renamed titles
    useEffect(() => {
        let alive = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 30_000)
            .then((data) => {
                if (!alive) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setCatalog(list)
            })
            .catch(() => {})
        return () => {
            alive = false
        }
    }, [])

    const groups = useMemo<FooterGroup[]>(() => {
        const shopLinks = catalog.slice(0, 5).map((p) => ({
            label: shortProductName(p.name),
            to: `/product/${p._id || p.id || (p as Partial<VedikaStoryProduct>).id}`,
        }))

        return [
            {
                id: 'shop',
                heading: 'Shop',
                links:
                    shopLinks.length > 0
                        ? shopLinks
                        : [{ label: 'All Formulations', to: '/collections' }],
            },
            {
                id: 'vedika',
                heading: 'Vedika',
                links: [
                    { label: 'Our Story', to: '/#philosophy' },
                    { label: 'Daily Rituals', to: '/#rituals' },
                    { label: 'All Collections', to: '/collections' },
                ],
            },
            {
                id: 'care',
                heading: 'Customer Care',
                links: [
                    { label: 'Contact Us', to: '/contact' },
                    { label: 'Track Order', to: '/orders' },
                    { label: 'Shipping Policy', to: '/shipping-policy' },
                ],
            },
            {
                id: 'account',
                heading: 'Account',
                links: [
                    { label: 'Sign In', to: '/login' },
                    { label: 'Create Account', to: '/signup' },
                    { label: 'My Profile', to: '/profile' },
                    { label: 'My Bag', to: '/cart' },
                ],
            },
            {
                id: 'legal',
                heading: 'Legal',
                links: [
                    { label: 'Privacy Policy', to: '/privacy-policy' },
                    { label: 'Terms of Use', to: '/terms' },
                    { label: 'Returns & Replacement', to: '/refund-policy' },
                ],
            },
        ]
    }, [catalog])

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault()
        if (!email.trim()) return
        setSubscribed(true)
        setEmail('')
        window.setTimeout(() => setSubscribed(false), 4000)
    }

    return (
        <footer className="bg-[#110F0D] text-[#FAF5EE] overflow-hidden border-t border-[#C69745]/22">
            {/* ── 1. Top Newsletter Band (Giant Underline Input + Gold Pill CTA) ── */}
            <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 pb-12 sm:pt-20 sm:pb-16">
                <div className="mb-8 sm:mb-10">
                    <h3
                        className="text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-tight text-[#FAF5EE] leading-tight"
                        style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                    >
                        Join the{' '}
                        <VedikaWordmark tone="light" className="text-[1.12em] font-medium mx-0.5" />{' '}
                        Circle
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] text-[#FAF5EE]/65 max-w-xl font-light">
                        Receive seasonal Ayurvedic rituals, small-batch launches, and stories crafted for calm skin and luminous hair — straight to your inbox.
                    </p>
                </div>

                {subscribed ? (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 py-4 text-base sm:text-lg text-[#E8C574]"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C69745]/20 border border-[#C69745]/50">
                            <Check className="h-4 w-4 text-[#E8C574]" />
                        </span>
                        <span>Welcome to the Vedika Circle. You&apos;re on the list.</span>
                    </motion.div>
                ) : (
                    <form
                        onSubmit={handleSubscribe}
                        className="flex flex-col md:flex-row md:items-end gap-5 md:gap-8"
                    >
                        <div className="flex-1 min-w-0">
                            <label htmlFor="footer-newsletter-email" className="sr-only">
                                Email address
                            </label>
                            <input
                                id="footer-newsletter-email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email address"
                                className="w-full bg-transparent border-b border-white/25 focus:border-[#E8C574] pb-3.5 text-2xl sm:text-3xl lg:text-[40px] font-medium tracking-tight text-[#FAF5EE] placeholder:text-[#FAF5EE]/38 rounded-none outline-none transition-colors"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full md:w-auto min-h-[52px] px-9 rounded-full bg-[#C69745] hover:bg-[#E2BE74] text-[#110F0D] text-sm font-semibold tracking-[0.04em] shadow-[0_10px_28px_rgba(198,151,69,0.24)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] shrink-0"
                        >
                            Join the newsletter
                        </button>
                    </form>
                )}
            </div>

            {/* ── 2. Navigation Grid (Desktop 5-Col + Follow | Mobile Accordions) ── */}
            <div className="border-y border-white/12">
                <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12">
                    {/* TABLET & DESKTOP GRID (3-col tablet, full 5-col laptop/desktop) */}
                    <div className="hidden md:grid md:grid-cols-12">
                        <div className="md:col-span-8 lg:col-span-9 grid grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-8 py-10 lg:py-14 pr-6 lg:pr-8">
                            {groups.map((group) => (
                                <div key={group.id}>
                                    <h4 className="text-[13px] font-semibold tracking-[0.02em] text-[#FAF5EE] mb-3.5 lg:mb-4">
                                        {group.heading === 'Vedika' ? (
                                            <VedikaWordmark tone="light" className="text-[18px]" />
                                        ) : (
                                            group.heading
                                        )}
                                    </h4>
                                    <ul className="space-y-2.5">
                                        {group.links.map((item) => (
                                            <li key={item.label}>
                                                <Link
                                                    to={item.to}
                                                    className="text-[13px] text-[#FAF5EE]/68 hover:text-[#E8C574] transition-colors duration-200 font-light"
                                                >
                                                    {item.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        {/* Right Vertical Divider + Follow Social Column */}
                        <div className="md:col-span-4 lg:col-span-3 border-l border-white/12 py-10 lg:py-14 pl-6 lg:pl-10 flex flex-col justify-start">
                            <h4 className="text-[13px] font-semibold tracking-[0.02em] text-[#FAF5EE] mb-3">
                                Follow
                            </h4>
                            <p className="text-[13px] text-[#FAF5EE]/65 font-light mb-5">
                                Connect with us on our social channels
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5">
                                {socialLinks.map((social) => (
                                    <a
                                        key={social.label}
                                        href={social.href}
                                        target={social.external ? '_blank' : undefined}
                                        rel={social.external ? 'noopener noreferrer' : undefined}
                                        aria-label={social.label}
                                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF5EE] text-[#110F0D] hover:bg-[#E8C574] hover:scale-105 transition-all duration-200 active:scale-95"
                                    >
                                        <social.icon className="h-4 w-4 stroke-[2]" />
                                    </a>
                                ))}
                            </div>
                            <p className="mt-6 text-[11px] text-[#FAF5EE]/45 leading-relaxed">
                                +91 93801 64882<br />
                                pureayurvedicvedika@gmail.com
                            </p>
                        </div>
                    </div>

                    {/* MOBILE ACCORDION STACK */}
                    <div className="md:hidden py-8">
                        <Link to="/" className="inline-block mb-6" aria-label="Vedika Home">
                            <picture>
                                <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                                <img
                                    src="/images/vedika-logo-dark.jpg"
                                    alt="Vedika"
                                    className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/60"
                                />
                            </picture>
                        </Link>

                        <div className="divide-y divide-white/10">
                            {groups.map((group) => {
                                const isOpen = openGroup === group.id
                                return (
                                    <div key={group.id}>
                                        <button
                                            type="button"
                                            onClick={() => setOpenGroup(isOpen ? null : group.id)}
                                            aria-expanded={isOpen}
                                            className="w-full flex items-center justify-between py-4 text-left"
                                        >
                                            <span className="text-[16px] font-semibold text-[#FAF5EE]">
                                                {group.heading === 'Vedika' ? (
                                                    <VedikaWordmark tone="light" className="text-[20px]" />
                                                ) : (
                                                    group.heading
                                                )}
                                            </span>
                                            <span className="text-[#E8C574]">
                                                {isOpen ? (
                                                    <Minus className="h-4 w-4" />
                                                ) : (
                                                    <Plus className="h-4 w-4" />
                                                )}
                                            </span>
                                        </button>

                                        <AnimatePresence initial={false}>
                                            {isOpen && (
                                                <motion.ul
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                                    className="overflow-hidden pb-4 space-y-2.5"
                                                >
                                                    {group.links.map((item) => (
                                                        <li key={item.label}>
                                                            <Link
                                                                to={item.to}
                                                                className="block py-0.5 text-sm text-[#FAF5EE]/70 hover:text-[#E8C574] transition-colors font-light"
                                                            >
                                                                {item.label}
                                                            </Link>
                                                        </li>
                                                    ))}
                                                </motion.ul>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Mobile Follow Section */}
                        <div className="mt-6 border-t border-white/12 pt-7">
                            <h4 className="text-[15px] font-semibold text-[#FAF5EE] mb-2">
                                Follow
                            </h4>
                            <p className="text-sm text-[#FAF5EE]/65 font-light mb-4">
                                Connect with us on our social channels
                            </p>
                            <div className="flex items-center gap-3">
                                {socialLinks.map((social) => (
                                    <a
                                        key={social.label}
                                        href={social.href}
                                        target={social.external ? '_blank' : undefined}
                                        rel={social.external ? 'noopener noreferrer' : undefined}
                                        aria-label={social.label}
                                        className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF5EE] text-[#110F0D] active:scale-95 transition-transform"
                                    >
                                        <social.icon className="h-4 w-4 stroke-[2]" />
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── 3. Copyright + Payment Method Badges ── */}
            <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-7 pb-4">
                <div className="flex flex-col md:flex-row items-center md:items-center gap-4 md:gap-6 text-center md:text-left">
                    <p className="text-xs text-[#FAF5EE]/65 tracking-wide">
                        © Vedika Ayurveda {new Date().getFullYear()}
                    </p>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                        {paymentBadges.map((b) => (
                            <span
                                key={b.label}
                                className={`inline-flex h-6 items-center justify-center rounded-[5px] px-2.5 text-[10px] font-bold tracking-[0.04em] shadow-sm ${b.style}`}
                            >
                                {b.label}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── 4. Monumental Edge-to-Edge Brushed Metallic Wordmark ── */}
            <div
                className="relative w-full pt-2 sm:pt-4 pb-0 select-none pointer-events-none flex justify-center overflow-hidden leading-none"
                aria-hidden="true"
            >
                <span
                    className="inline-flex items-baseline font-medium tracking-[-0.02em] leading-[0.82] -mb-[0.04em] bg-clip-text text-transparent"
                    style={{
                        fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
                        fontSize: 'clamp(108px, 27vw, 390px)',
                        backgroundImage:
                            'linear-gradient(125deg, #3C342D 0%, #1C1814 26%, #4A4036 50%, #1D1815 74%, #3D342C 100%)',
                    }}
                >
                    <span>Ved</span>
                    <span className="relative inline-block bg-clip-text text-transparent" style={{
                        backgroundImage:
                            'linear-gradient(125deg, #3C342D 0%, #1C1814 26%, #4A4036 50%, #1D1815 74%, #3D342C 100%)',
                    }}>
                        <span>ı</span>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            className="pointer-events-none absolute left-[52%] top-[0.02em] -translate-x-1/2 w-[0.42em] h-[0.42em]"
                        >
                            <defs>
                                <linearGradient id="vedikaFooterLeaf" x1="0%" y1="100%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#4F3C1D" />
                                    <stop offset="55%" stopColor="#9C7737" />
                                    <stop offset="100%" stopColor="#4A381B" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M5 19.5C5.2 12.2 10.6 5.4 19.8 3.6C18.7 12.4 12.7 18.6 5 19.5Z"
                                fill="url(#vedikaFooterLeaf)"
                                opacity="0.82"
                            />
                        </svg>
                    </span>
                    <span>ka</span>
                </span>
            </div>
        </footer>
    )
}
