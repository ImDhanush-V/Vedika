import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, ShieldCheck } from 'lucide-react';

interface CustomerAuthShellProps {
    eyebrow: string;
    title: string;
    subtitle: string;
    backTo?: string;
    backLabel?: string;
    imageSrc?: string;
    imageWebp?: string;
    imageAlt?: string;
    panelHeadline?: string;
    panelCaption?: string;
    footer?: ReactNode;
    children: ReactNode;
}

export function CustomerAuthShell({
    eyebrow,
    title,
    subtitle,
    backTo = '/login',
    backLabel = 'Back to Login',
    imageSrc = '/images/hero.jpg',
    imageWebp = '/images/hero.webp',
    imageAlt = 'VEDIKA Luxury Ayurvedic Formulations',
    panelHeadline = 'Pure Ayurvedic care crafted for modern rituals.',
    panelCaption = 'Create your account for saved addresses, faster checkout, wishlist sync, and live order tracking.',
    footer,
    children,
}: CustomerAuthShellProps) {
    return (
        <div className="min-h-screen grid lg:grid-cols-12 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            {/* Left Editorial Photography Panel */}
            <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#191614]">
                <picture className="absolute inset-0 h-full w-full">
                    <source srcSet={imageWebp} type="image/webp" />
                    <img
                        src={imageSrc}
                        alt={imageAlt}
                        className="h-full w-full object-cover object-center scale-[1.02]"
                    />
                </picture>
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(25,22,20,0.45) 0%, rgba(25,22,20,0.28) 45%, rgba(25,22,20,0.88) 100%)',
                    }}
                />

                <div className="relative z-10 flex w-full flex-col justify-between p-12 text-[#FAF5EE]">
                    <Link to="/" className="inline-flex items-center gap-3 w-fit group">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Ayurveda"
                                className="h-12 w-12 rounded-full object-cover ring-2 ring-[#C69745]/70 shadow-lg transition-transform duration-300 group-hover:scale-105"
                            />
                        </picture>
                        <div>
                            <p
                                className="text-xl font-semibold tracking-[0.18em]"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </p>
                            <p className="text-[11px] uppercase tracking-[0.26em] text-[#E2BE74]">
                                Ayurveda
                            </p>
                        </div>
                    </Link>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="max-w-lg"
                    >
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E2BE74]/40 bg-black/25 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2BE74] backdrop-blur-sm">
                            <Sparkles className="h-3.5 w-3.5" />
                            Ancient Wisdom • Modern Rituals
                        </div>
                        <h2
                            className="text-4xl xl:text-5xl font-medium leading-tight tracking-tight"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {panelHeadline}
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-[#FAF5EE]/80">
                            {panelCaption}
                        </p>
                        <div className="mt-8 flex items-center gap-6 border-t border-white/15 pt-6 text-xs text-[#FAF5EE]/75">
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="h-4 w-4 text-[#E2BE74]" />
                                100% Pure Botanicals
                            </span>
                            <span>•</span>
                            <span>Handcrafted in India</span>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Right Form Panel */}
            <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-6 xl:col-span-5 lg:px-14 lg:py-10">
                <div className="flex items-center justify-between">
                    <Link
                        to={backTo}
                        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C4E42] dark:text-[#FAF5EE]/70 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        {backLabel}
                    </Link>
                    <Link to="/" className="lg:hidden">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-10 w-10 rounded-full object-cover ring-1 ring-[#C69745]/60"
                            />
                        </picture>
                    </Link>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="mx-auto w-full max-w-md py-8"
                >
                    {/* Mobile Banner Image */}
                    <div className="relative mb-6 h-28 w-full overflow-hidden rounded-2xl border border-[#C69745]/25 lg:hidden">
                        <picture>
                            <source srcSet={imageWebp} type="image/webp" />
                            <img
                                src={imageSrc}
                                alt={imageAlt}
                                className="h-full w-full object-cover"
                            />
                        </picture>
                        <div className="absolute inset-0 bg-gradient-to-r from-[#191614]/75 via-[#191614]/35 to-transparent flex items-center px-5">
                            <div className="text-[#FAF5EE]">
                                <p
                                    className="text-lg font-semibold tracking-[0.14em]"
                                    style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                                >
                                    VEDIKA
                                </p>
                                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2BE74]">
                                    Pure Ayurveda
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mb-7">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A6118] dark:text-[#E2BE74]">
                            {eyebrow}
                        </p>
                        <h1
                            className="mt-2 text-4xl font-semibold tracking-tight text-[#191614] dark:text-[#FAF5EE]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {title}
                        </h1>
                        <p className="mt-2 text-sm text-[#5C4E42] dark:text-white/65">
                            {subtitle}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D8C3] dark:border-white/10 bg-white dark:bg-[#1A1715] p-6 sm:p-8 shadow-[0_18px_50px_rgba(25,22,20,0.06)]">
                        {children}
                    </div>

                    {footer && <div className="mt-5 text-center">{footer}</div>}
                </motion.div>

                <div className="text-center text-[11px] text-[#8C7B6B]">
                    © {new Date().getFullYear()} VEDIKA Ayurveda. All rights reserved.
                </div>
            </div>
        </div>
    );
}
