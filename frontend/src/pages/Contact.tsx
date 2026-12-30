import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Phone, Send, CheckCircle, Clock, MessageCircle, MessageSquare, AlertCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { API_URL } from '@/config/api'

const Contact = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
    })
    const [submitted, setSubmitted] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await fetch(`${API_URL}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Unable to send message. Please try again.')
            }

            setSubmitted(true)
            setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
            setTimeout(() => setSubmitted(false), 6000)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to send message. Please email pureayurvedicvedika@gmail.com directly.'
            )
        } finally {
            setLoading(false)
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    return (
        <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] pt-20 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 transition-colors duration-300 overflow-x-clip">
            <div className="max-w-6xl mx-auto">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-xs sm:text-sm text-[#5C4E42] dark:text-white/60 mb-5 sm:mb-6">
                    <Link to="/" className="hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors">Home</Link>
                    <span>/</span>
                    <span className="text-[#191614] dark:text-white font-medium">Contact</span>
                </div>

                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="text-center mb-10 sm:mb-14"
                >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74] mb-2">
                        Customer Care
                    </p>
                    <h1
                        className="text-4xl sm:text-5xl md:text-6xl font-semibold text-[#191614] dark:text-white mb-3"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        We&rsquo;re Here to <span className="text-[#87322A] dark:text-[#E2BE74]">Help</span>
                    </h1>
                    <p className="text-sm sm:text-base text-[#5C4E42] dark:text-white/65 max-w-xl mx-auto">
                        Questions about orders, ingredients, or picking the right routine? Reach out anytime.
                    </p>
                </motion.div>

                {/* Direct Contact Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-10 sm:mb-12">
                    <Card className="border-[#E8DCC8] dark:border-gray-800 rounded-2xl bg-white dark:bg-[#1A1715] shadow-sm">
                        <CardContent className="p-5 sm:p-6">
                            <div className="w-11 h-11 rounded-xl bg-[#87322A]/10 text-[#87322A] dark:text-[#E2BE74] flex items-center justify-center mb-4">
                                <Mail className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-semibold text-[#191614] dark:text-white mb-1" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Email Us</h3>
                            <p className="text-xs text-[#5C4E42] dark:text-white/60 mb-3">Replies within 24 hours</p>
                            <a
                                href="mailto:pureayurvedicvedika@gmail.com"
                                className="text-sm font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline break-all"
                            >
                                pureayurvedicvedika@gmail.com
                            </a>
                        </CardContent>
                    </Card>

                    <Card className="border-[#E8DCC8] dark:border-gray-800 rounded-2xl bg-white dark:bg-[#1A1715] shadow-sm">
                        <CardContent className="p-5 sm:p-6">
                            <div className="w-11 h-11 rounded-xl bg-[#C69745]/15 text-[#9A6E26] dark:text-[#E2BE74] flex items-center justify-center mb-4">
                                <Phone className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-semibold text-[#191614] dark:text-white mb-1" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Call Us</h3>
                            <p className="text-xs text-[#5C4E42] dark:text-white/60 mb-3">Mon–Sat, 9am to 7pm IST</p>
                            <a
                                href="tel:+919380164882"
                                className="text-sm font-semibold text-[#87322A] dark:text-[#E2BE74] hover:underline"
                            >
                                +91 93801 64882
                            </a>
                        </CardContent>
                    </Card>

                    <Card className="border-[#E8DCC8] dark:border-gray-800 rounded-2xl bg-white dark:bg-[#1A1715] shadow-sm">
                        <CardContent className="p-5 sm:p-6">
                            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-4">
                                <MessageCircle className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-semibold text-[#191614] dark:text-white mb-1" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>WhatsApp</h3>
                            <p className="text-xs text-[#5C4E42] dark:text-white/60 mb-3">Fastest for order help</p>
                            <a
                                href="https://wa.me/919380164882?text=Hi%20Vedika%2C%20I%20need%20help%20with%20an%20order."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                                Chat on WhatsApp &rarr;
                            </a>
                        </CardContent>
                    </Card>
                </div>

                {/* Form + FAQs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 items-start">
                    <Card className="border-[#E8DCC8] dark:border-gray-800 rounded-2xl shadow-md overflow-hidden bg-white dark:bg-[#1A1715]">
                        <div className="h-1 bg-gradient-to-r from-[#87322A] via-[#C69745] to-[#87322A]" />
                        <div className="p-5 sm:p-7 border-b border-[#EFE3D0] dark:border-gray-800 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#87322A]/10 text-[#87322A] dark:text-[#E2BE74] flex items-center justify-center shrink-0">
                                <MessageSquare className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-semibold text-[#191614] dark:text-white" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                                    Send us a message
                                </h2>
                                <p className="text-xs text-[#5C4E42] dark:text-white/60">We&rsquo;ll reply within 24 hours</p>
                            </div>
                        </div>

                        <CardContent className="p-5 sm:p-7">
                            {submitted ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="text-center py-10"
                                >
                                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/50 rounded-full flex items-center justify-center mx-auto mb-5">
                                        <CheckCircle className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <h3 className="text-2xl font-semibold text-[#191614] dark:text-white mb-2" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Message Sent</h3>
                                    <p className="text-sm text-[#5C4E42] dark:text-white/65">
                                        Thank you for writing to us. We&rsquo;ll get back to you soon.
                                    </p>
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {error && (
                                        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm flex items-start gap-2">
                                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                            <span>{error}</span>
                                        </div>
                                    )}
                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/70 mb-1.5">
                                            Your Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            autoComplete="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 text-base sm:text-sm border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/50 dark:bg-[#12100E] rounded-xl focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/25 outline-none transition-all dark:text-white"
                                            placeholder="Your full name"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/70 mb-1.5">
                                                Email Address *
                                            </label>
                                            <input
                                                type="email"
                                                name="email"
                                                autoComplete="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                                className="w-full px-4 py-3 text-base sm:text-sm border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/50 dark:bg-[#12100E] rounded-xl focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/25 outline-none transition-all dark:text-white"
                                                placeholder="you@example.com"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/70 mb-1.5">
                                                Phone Number
                                            </label>
                                            <input
                                                type="tel"
                                                inputMode="tel"
                                                autoComplete="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 text-base sm:text-sm border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/50 dark:bg-[#12100E] rounded-xl focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/25 outline-none transition-all dark:text-white"
                                                placeholder="10-digit mobile number"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/70 mb-1.5">
                                            Subject *
                                        </label>
                                        <select
                                            name="subject"
                                            value={formData.subject}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 text-base sm:text-sm border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/50 dark:bg-[#12100E] rounded-xl focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/25 outline-none transition-all dark:text-white"
                                        >
                                            <option value="">Select a topic</option>
                                            <option value="order">Order &amp; Delivery Status</option>
                                            <option value="product">Product Question</option>
                                            <option value="returns">Returns &amp; Refunds</option>
                                            <option value="feedback">Feedback</option>
                                            <option value="general">General Inquiry</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/70 mb-1.5">
                                            Message *
                                        </label>
                                        <textarea
                                            name="message"
                                            value={formData.message}
                                            onChange={handleChange}
                                            required
                                            rows={4}
                                            className="w-full px-4 py-3 text-base sm:text-sm border border-[#E8DCC8] dark:border-gray-700 bg-[#FAF5EE]/50 dark:bg-[#12100E] rounded-xl focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/25 outline-none transition-all resize-none dark:text-white"
                                            placeholder="How can we help you?"
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full min-h-[48px] bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl font-semibold text-sm shadow-md transition-all disabled:opacity-50"
                                    >
                                        {loading ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                Sending...
                                            </span>
                                        ) : (
                                            <span className="flex items-center justify-center gap-2">
                                                <Send className="w-4 h-4" />
                                                Send Message
                                            </span>
                                        )}
                                    </Button>
                                </form>
                            )}
                        </CardContent>
                    </Card>

                    {/* FAQs */}
                    <div className="space-y-4">
                        <h3 className="text-2xl sm:text-3xl font-semibold text-[#191614] dark:text-white mb-2" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                            Quick Answers
                        </h3>
                        {[
                            {
                                q: 'When are orders dispatched?',
                                a: 'All orders are carefully packed and dispatched within 24–48 business hours. Delivery typically takes 3–7 business days across India.',
                            },
                            {
                                q: 'Do you offer Cash on Delivery?',
                                a: 'Yes, Cash on Delivery is available on serviceable pincodes up to ₹5,000, alongside UPI, Cards, and NetBanking.',
                            },
                            {
                                q: 'Can I get help choosing the right product?',
                                a: 'Of course — take the 30-second match quiz on our home page, or message us on WhatsApp for personal skin and hair care guidance.',
                            },
                        ].map((faq) => (
                            <Card key={faq.q} className="border-[#E8DCC8] dark:border-gray-800 rounded-2xl bg-white dark:bg-[#1A1715]">
                                <CardContent className="p-5">
                                    <h4 className="font-semibold text-[#191614] dark:text-white mb-1.5 text-sm sm:text-base">{faq.q}</h4>
                                    <p className="text-xs sm:text-sm text-[#5C4E42] dark:text-white/65 leading-relaxed">{faq.a}</p>
                                </CardContent>
                            </Card>
                        ))}

                        <Card className="border-[#C69745]/35 rounded-2xl bg-[#FAF5EE] dark:bg-[#1A1715]">
                            <CardContent className="p-5 flex items-start gap-3.5">
                                <div className="w-10 h-10 rounded-xl bg-[#C69745]/15 text-[#9A6E26] dark:text-[#E2BE74] flex items-center justify-center shrink-0">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-[#191614] dark:text-white text-sm sm:text-base mb-1">Support Hours</h4>
                                    <p className="text-xs sm:text-sm text-[#5C4E42] dark:text-white/65">
                                        Monday to Saturday, 9:00 AM – 7:00 PM IST. Emails are answered within 24 hours; WhatsApp is quickest for active orders.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Contact
