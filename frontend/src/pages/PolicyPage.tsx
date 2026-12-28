import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, Phone, MapPin } from 'lucide-react'

export type PolicyType = 'privacy' | 'terms' | 'shipping' | 'refund'

interface PolicySection {
    heading: string
    paragraphs: string[]
    bullets?: string[]
}

interface PolicyDoc {
    eyebrow: string
    title: string
    subtitle: string
    updatedAt: string
    sections: PolicySection[]
}

const POLICIES: Record<PolicyType, PolicyDoc> = {
    privacy: {
        eyebrow: 'Your Privacy',
        title: 'Privacy Policy',
        subtitle: 'How Vedika Ayurveda collects, uses, and protects your personal information when you visit or shop at vedikaayurveda.in.',
        updatedAt: 'December 2026',
        sections: [
            {
                heading: '1. Information We Collect',
                paragraphs: [
                    'When you place an order, create an account, or reach out to our care team, we may collect your name, email address, phone number, delivery and billing address, and order history.',
                    'Payment details such as card numbers or UPI PINs are processed directly by our authorised payment partners and are never stored on Vedika Ayurveda systems.',
                ],
            },
            {
                heading: '2. How We Use Your Information',
                paragraphs: ['We use your details solely to deliver a smooth, reliable shopping experience:'],
                bullets: [
                    'Confirming, packing, shipping, and updating you on your orders.',
                    'Providing customer care via email or WhatsApp when you contact us.',
                    'Remembering saved addresses, wishlist items, and your account preferences.',
                    'Complying with applicable Indian tax, accounting, and legal requirements.',
                ],
            },
            {
                heading: '3. Sharing with Trusted Partners',
                paragraphs: [
                    'We never sell, rent, or trade your personal information. We only share the minimum details necessary with authorised delivery partners (to dispatch and deliver your parcel), payment partners (to complete transactions), and email delivery services (to send receipts and order updates).',
                ],
            },
            {
                heading: '4. Cookies & Preferences',
                paragraphs: [
                    'Our website uses essential browser storage and cookies to keep your cart, saved pincode, sign-in session, and theme preferences working smoothly across visits.',
                ],
            },
            {
                heading: '5. Your Choices & Grievance Contact',
                paragraphs: [
                    'You may request access to, correction of, or deletion of your account information at any time by writing to pureayurvedicvedika@gmail.com or calling +91 93801 64882. We respond to all requests within 3–5 business days.',
                ],
            },
        ],
    },
    terms: {
        eyebrow: 'Store Terms',
        title: 'Terms & Conditions',
        subtitle: 'Please read these terms carefully before browsing or placing an order on vedikaayurveda.in.',
        updatedAt: 'December 2026',
        sections: [
            {
                heading: '1. General',
                paragraphs: [
                    'This website is operated by Vedika Ayurveda, Bengaluru, Karnataka, India. By accessing vedikaayurveda.in or purchasing from us, you agree to these terms along with our Privacy, Shipping, and Refund policies.',
                ],
            },
            {
                heading: '2. Products & Usage',
                paragraphs: [
                    'Our formulations are handcrafted using traditional Ayurvedic botanicals for external cosmetic and personal-care use only. Because natural ingredients can vary subtly in colour or aroma between seasonal batches, minor visual variations are normal.',
                    'We always recommend performing a small patch test before first use, especially if you have sensitive skin or known botanical allergies. Results vary from person to person.',
                ],
            },
            {
                heading: '3. Pricing, Orders & Payments',
                paragraphs: [
                    'All prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes. We reserve the right to update product pricing, offers, or availability at any time without prior notice.',
                    'Orders are confirmed only after payment verification (for prepaid orders) or order acceptance (for Cash on Delivery orders). Cash on Delivery is available up to ₹5,000 per order.',
                ],
            },
            {
                heading: '4. Intellectual Property',
                paragraphs: [
                    'All brand names, logos, product photography, text, and designs displayed on vedikaayurveda.in belong to Vedika Ayurveda and may not be copied, reproduced, or reused without written permission.',
                ],
            },
            {
                heading: '5. Limitation of Liability & Governing Law',
                paragraphs: [
                    'To the extent permitted by law, Vedika Ayurveda shall not be liable for indirect or incidental damages arising from misuse of products or delayed deliveries caused by external factors beyond our reasonable control.',
                    'These terms are governed by the laws of India, with exclusive jurisdiction in the courts of Bengaluru, Karnataka.',
                ],
            },
        ],
    },
    shipping: {
        eyebrow: 'Delivery Info',
        title: 'Shipping & Delivery Policy',
        subtitle: 'Everything you need to know about order dispatch, delivery timelines, and tracking across India.',
        updatedAt: 'December 2026',
        sections: [
            {
                heading: '1. Shipping Charges',
                paragraphs: [
                    'We currently offer FREE standard express delivery across India on all orders — no minimum cart value required.',
                ],
            },
            {
                heading: '2. Dispatch & Processing Time',
                paragraphs: [
                    'Orders placed before 2:00 PM IST on working days (Monday–Saturday) are typically packed and dispatched within 24–48 business hours from our Bengaluru studio. Orders placed on Sundays or public holidays ship the next working day.',
                ],
            },
            {
                heading: '3. Estimated Delivery Timelines',
                paragraphs: ['Delivery timelines begin once your parcel leaves our studio:'],
                bullets: [
                    'Bengaluru: 1–2 business days',
                    'Karnataka & South India: 2–3 business days',
                    'Major Indian Metros: 3–4 business days',
                    'Rest of India: 4–6 business days',
                ],
            },
            {
                heading: '4. Cash on Delivery & Tracking',
                paragraphs: [
                    'Cash on Delivery (COD) is available on eligible pincodes for orders up to ₹5,000.',
                    'Once dispatched, you will receive tracking details via email, and you can check live status anytime on our Orders page or by tapping WhatsApp Updates.',
                ],
            },
            {
                heading: '5. Incorrect Address or Undelivered Parcels',
                paragraphs: [
                    'Please double-check your delivery address and phone number before placing an order. If you notice a mistake, contact us immediately at pureayurvedicvedika@gmail.com or +91 93801 64882 before dispatch so we can update it.',
                ],
            },
        ],
    },
    refund: {
        eyebrow: 'Returns & Care',
        title: 'Cancellation, Return & Refund Policy',
        subtitle: 'Clear, fair guidelines if you need to cancel an order, report a damaged item, or request a refund.',
        updatedAt: 'December 2026',
        sections: [
            {
                heading: '1. Order Cancellation',
                paragraphs: [
                    'You may cancel your order free of charge before it has been dispatched from our studio — either directly from your Orders page or by contacting us at pureayurvedicvedika@gmail.com or +91 93801 64882.',
                    'Once a parcel has been shipped, cancellations are no longer possible.',
                ],
            },
            {
                heading: '2. Damaged, Leaked, or Wrong Items',
                paragraphs: [
                    'Every Vedika parcel is carefully packed, but if an item arrives damaged, leaking, missing, or incorrect, please contact us within 48 hours of delivery with your Order Number and clear photos/unboxing video of the package.',
                    'After a quick review, we will arrange a free replacement or issue a full refund — whichever you prefer.',
                ],
            },
            {
                heading: '3. Returns on Opened Skincare & Haircare',
                paragraphs: [
                    'For hygiene and safety reasons, opened or used personal-care products cannot be returned once delivered. Unopened, sealed products in original packaging are eligible for return review within 7 days of delivery.',
                ],
            },
            {
                heading: '4. Refund Timeline',
                paragraphs: [
                    'Approved refunds are credited back to your original payment method (UPI, card, or bank account) within 5–7 business days after approval. Bank processing times may vary slightly.',
                    'For Cash on Delivery orders, we will request your preferred UPI ID or bank details via email/WhatsApp to complete the refund smoothly.',
                ],
            },
            {
                heading: '5. Need Help With an Order?',
                paragraphs: [
                    'Reach out directly to our care team at pureayurvedicvedika@gmail.com or WhatsApp/call +91 93801 64882 (Monday–Saturday, 10:00 AM – 7:00 PM IST).',
                ],
            },
        ],
    },
}

const POLICY_NAV: { type: PolicyType; path: string; label: string }[] = [
    { type: 'privacy', path: '/privacy-policy', label: 'Privacy Policy' },
    { type: 'terms', path: '/terms', label: 'Terms & Conditions' },
    { type: 'shipping', path: '/shipping-policy', label: 'Shipping Policy' },
    { type: 'refund', path: '/refund-policy', label: 'Returns & Refunds' },
]

export function PolicyPage({ type }: { type: PolicyType }) {
    const doc = POLICIES[type]

    return (
        <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] pt-24 sm:pt-28 pb-20">
            <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C4E42] dark:text-white/70 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors mb-8"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Home
                </Link>

                {/* Header */}
                <div className="mb-10">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6118] dark:text-[#E2BE74]">
                        {doc.eyebrow}
                    </p>
                    <h1
                        className="mt-2 text-4xl sm:text-5xl font-semibold tracking-tight text-[#191614] dark:text-white"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        {doc.title}
                    </h1>
                    <p className="mt-3 text-sm sm:text-base text-[#5C4E42] dark:text-white/70 leading-relaxed max-w-2xl">
                        {doc.subtitle}
                    </p>
                    <p className="mt-3 text-xs text-[#8C7B6B]">
                        Last updated: {doc.updatedAt}
                    </p>
                </div>

                {/* Quick Switcher Between All 4 Policies */}
                <div className="mb-10 flex flex-wrap gap-2">
                    {POLICY_NAV.map((item) => {
                        const active = item.type === type
                        return (
                            <Link
                                key={item.type}
                                to={item.path}
                                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                                    active
                                        ? 'bg-[#87322A] text-[#FAF5EE] shadow-sm'
                                        : 'border border-[#E5D8C3] dark:border-white/15 bg-white dark:bg-[#1A1715] text-[#5C4E42] dark:text-white/75 hover:border-[#C69745]'
                                }`}
                            >
                                {item.label}
                            </Link>
                        )
                    })}
                </div>

                {/* Policy Content Card */}
                <div className="rounded-3xl border border-[#E5D8C3] dark:border-white/10 bg-white dark:bg-[#1A1715] p-6 sm:p-10 shadow-[0_18px_50px_rgba(25,22,20,0.05)] space-y-8">
                    {doc.sections.map((section) => (
                        <section key={section.heading}>
                            <h2
                                className="text-2xl font-semibold text-[#191614] dark:text-white mb-3"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {section.heading}
                            </h2>
                            <div className="space-y-3 text-sm leading-relaxed text-[#5C4E42] dark:text-white/75">
                                {section.paragraphs.map((para, i) => (
                                    <p key={i}>{para}</p>
                                ))}
                                {section.bullets && (
                                    <ul className="list-disc pl-5 space-y-1.5 pt-1">
                                        {section.bullets.map((bullet, i) => (
                                            <li key={i}>{bullet}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </section>
                    ))}

                    {/* Contact Box */}
                    <div className="mt-8 rounded-2xl border border-[#C69745]/30 bg-[#FAF5EE] dark:bg-[#12100E] p-5 sm:p-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6118] dark:text-[#E2BE74] mb-3">
                            Vedika Ayurveda — Client Care
                        </p>
                        <div className="grid gap-2.5 text-sm text-[#191614] dark:text-white/85 sm:grid-cols-3">
                            <a href="mailto:pureayurvedicvedika@gmail.com" className="flex items-center gap-2 hover:text-[#87322A] break-all">
                                <Mail className="h-4 w-4 text-[#8A6118] shrink-0" />
                                pureayurvedicvedika@gmail.com
                            </a>
                            <a href="tel:+919380164882" className="flex items-center gap-2 hover:text-[#87322A]">
                                <Phone className="h-4 w-4 text-[#8A6118] shrink-0" />
                                +91 93801 64882
                            </a>
                            <span className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-[#8A6118] shrink-0" />
                                Bengaluru, Karnataka, India
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default PolicyPage
