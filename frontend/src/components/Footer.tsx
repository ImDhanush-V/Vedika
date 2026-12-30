import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Instagram, Youtube, Mail, Phone, Sparkles } from 'lucide-react'

const socialLinks = [
    { icon: Instagram, href: 'https://www.instagram.com/vedika_pure_ayur?stkn=emRzOTlkMHpudnVv', label: 'Instagram' },
    { icon: Youtube, href: '#', label: 'YouTube' },
]

const footerLinks = {
    rituals: [
        { label: 'Hair Oil Ritual', href: '/product/1' },
        { label: 'Kumkumadi Brightening', href: '/product/2' },
        { label: 'Hair Cleanser Care', href: '/product/3' },
        { label: 'Saffron Face Pack', href: '/product/4' },
        { label: 'Aloe Saffron Gel', href: '/product/5' },
    ],
    philosophy: [
        { label: 'Vedic Lineage', href: '/#philosophy' },
        { label: 'Copper Paka Vidhi', href: '/#philosophy' },
        { label: 'Certified Clean', href: '/#philosophy' },
        { label: 'Our Botanicals', href: '/collections' },
    ],
    clientCare: [
        { label: 'Client Inquiries', href: '/contact' },
        { label: 'Track Order', href: '/orders' },
        { label: 'Shipping Policy', href: '/shipping-policy' },
        { label: 'Returns & Refunds', href: '/refund-policy' },
        { label: 'Privacy Policy', href: '/privacy-policy' },
        { label: 'Terms & Conditions', href: '/terms' },
    ],
}

export const Footer = () => {
    const [email, setEmail] = useState('')
    const [subscribed, setSubscribed] = useState(false)

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault()
        if (email.trim()) {
            setSubscribed(true)
            setEmail('')
            setTimeout(() => setSubscribed(false), 3000)
        }
    }

    return (
        <footer className="bg-[#12100E] text-[#FAF5EE] border-t border-[#C69745]/20">
            {/* Newsletter Strip */}
            <div className="border-b border-white/10">
                <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                        <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-[#C69745] font-medium mb-2">
                                <Sparkles className="w-3 h-3 text-[#C69745]" />
                                The Vedika Journal
                            </span>
                            <h3 className="text-2xl sm:text-3xl font-light font-serif tracking-tight mb-2 text-[#FAF5EE]">
                                Enter the circle of timeless beauty.
                            </h3>
                            <p className="text-[#FAF5EE]/60 text-sm max-w-lg">
                                Subscribe to receive seasonal Ayurvedic beauty recommendations, lunar ritual guides, and exclusive apothecary releases.
                            </p>
                        </div>

                        {subscribed ? (
                            <motion.p
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-sm text-[#C69745] font-serif"
                            >
                                Welcome to the Vedika circle. Your ritual guide is on its way.
                            </motion.p>
                        ) : (
                            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row w-full lg:w-auto gap-2.5 sm:gap-0">
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email address"
                                    className="flex-1 lg:w-[320px] px-4 sm:px-5 py-3.5 bg-white/5 border border-[#C69745]/30 text-white placeholder:text-white/40 text-base sm:text-sm outline-none focus:border-[#C69745] transition-colors rounded-xl sm:rounded-l-xl sm:rounded-r-none"
                                    required
                                />
                                <button
                                    type="submit"
                                    className="px-6 py-3.5 bg-[#C69745] text-[#191614] text-[12px] font-semibold tracking-[0.15em] uppercase hover:bg-[#FAF5EE] transition-colors shrink-0 rounded-xl sm:rounded-r-xl sm:rounded-l-none"
                                >
                                    Subscribe
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Footer Content */}
            <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-10 lg:gap-16">
                    {/* Brand */}
                    <div className="col-span-2">
                        <Link to="/" className="inline-flex items-center gap-3.5 mb-4 group">
                            <picture>
                                <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                                <img
                                    src="/images/vedika-logo-dark.jpg"
                                    alt="Vedika Pure Ayurveda"
                                    className="h-12 w-12 rounded-full object-cover ring-1 ring-[#C69745]/55 transition-transform duration-500 group-hover:scale-105"
                                />
                            </picture>
                            <span className="font-serif text-3xl tracking-[0.2em] font-medium text-[#FAF5EE]">
                                VEDIKA
                            </span>
                        </Link>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-[#C69745] mb-4 font-medium">
                            Ancient Ayurvedic wisdom. Modern beauty rituals.
                        </p>
                        <p className="text-[#FAF5EE]/60 text-xs mb-6 leading-relaxed max-w-xs font-light">
                            Crafted in reverence of 5,000-year-old Vedic principles. Handpicked botanicals, slow-simmered herbal extracts, and sacred formulations.
                        </p>
                        <div className="flex items-center gap-3">
                            {socialLinks.map((social) => (
                                <a
                                    key={social.label}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-9 h-9 rounded-full border border-[#C69745]/30 flex items-center justify-center text-[#C69745] hover:text-[#FAF5EE] hover:border-[#FAF5EE] transition-all duration-300"
                                    aria-label={social.label}
                                >
                                    <social.icon className="h-4 w-4" />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Rituals */}
                    <div>
                        <h4 className="text-[11px] tracking-[0.2em] uppercase text-[#C69745] mb-5 font-semibold">
                            Sacred Rituals
                        </h4>
                        <ul className="space-y-3">
                            {footerLinks.rituals.map((link) => (
                                <li key={link.label}>
                                    <Link
                                        to={link.href}
                                        className="text-xs text-[#FAF5EE]/70 hover:text-[#C69745] transition-colors duration-300 font-light"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Philosophy */}
                    <div>
                        <h4 className="text-[11px] tracking-[0.2em] uppercase text-[#C69745] mb-5 font-semibold">
                            Philosophy
                        </h4>
                        <ul className="space-y-3">
                            {footerLinks.philosophy.map((link) => (
                                <li key={link.label}>
                                    <Link
                                        to={link.href}
                                        className="text-xs text-[#FAF5EE]/70 hover:text-[#C69745] transition-colors duration-300 font-light"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Client Care */}
                    <div>
                        <h4 className="text-[11px] tracking-[0.2em] uppercase text-[#C69745] mb-5 font-semibold">
                            Client Care
                        </h4>
                        <ul className="space-y-3">
                            {footerLinks.clientCare.map((link) => (
                                <li key={link.label}>
                                    <Link
                                        to={link.href}
                                        className="text-xs text-[#FAF5EE]/70 hover:text-[#C69745] transition-colors duration-300 font-light"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-white/10">
                <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-6">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
                        <p className="text-xs text-[#FAF5EE]/40 font-light">
                            © 2026 VEDIKA Ayurveda. Ancient Ayurvedic wisdom. Modern beauty rituals. All rights reserved.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#FAF5EE]/40">
                            <Link to="/privacy-policy" className="hover:text-[#C69745] transition-colors">Privacy</Link>
                            <Link to="/terms" className="hover:text-[#C69745] transition-colors">Terms</Link>
                            <Link to="/shipping-policy" className="hover:text-[#C69745] transition-colors">Shipping</Link>
                            <Link to="/refund-policy" className="hover:text-[#C69745] transition-colors">Refunds</Link>
                            <a href="tel:+919380164882" className="flex items-center gap-1.5 hover:text-[#C69745] transition-colors">
                                <Phone className="h-3 w-3 shrink-0" />
                                <span>+91 93801 64882</span>
                            </a>
                            <a href="mailto:pureayurvedicvedika@gmail.com" className="flex items-center gap-1.5 hover:text-[#C69745] transition-colors break-all">
                                <Mail className="h-3 w-3 shrink-0" />
                                <span>pureayurvedicvedika@gmail.com</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    )
}
