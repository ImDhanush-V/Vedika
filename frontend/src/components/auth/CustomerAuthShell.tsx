import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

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
    backTo = '/',
    backLabel = 'Back to Store',
    imageSrc = '/images/hero.jpg',
    imageWebp = '/images/hero.webp',
    imageAlt = 'VEDIKA Ayurveda',
    panelHeadline = 'Quiet rituals crafted from pure botanicals.',
    panelCaption = 'Timeless Ayurvedic care for calm skin and luminous hair.',
    footer,
    children,
}: CustomerAuthShellProps) {
    return (
        <div className="min-h-screen grid lg:grid-cols-12 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            {/* Left Full-Bleed Editorial Visual (Desktop) */}
            <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#191614]">
                <picture className="absolute inset-0 h-full w-full">
                    <source srcSet={imageWebp} type="image/webp" />
                    <img
                        src={imageSrc}
                        alt={imageAlt}
                        className="h-full w-full object-cover object-center scale-[1.03]"
                    />
                </picture>
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(20,17,15,0.42) 0%, rgba(20,17,15,0.16) 42%, rgba(20,17,15,0.82) 100%)',
                    }}
                />

                {/* Subtle inner hairline frame */}
                <div className="pointer-events-none absolute inset-6 border border-[#E2BE74]/20" />

                <div className="relative z-10 flex w-full flex-col justify-between p-14 text-[#FAF5EE]">
                    <Link to="/" className="inline-flex items-center gap-3.5 w-fit group">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Ayurveda"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#E2BE74]/70 transition-transform duration-500 group-hover:scale-105"
                            />
                        </picture>
                        <div className="leading-none">
                            <p
                                className="text-lg font-medium tracking-[0.26em]"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </p>
                            <p className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#E2BE74]">
                                Ayurveda
                            </p>
                        </div>
                    </Link>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="max-w-md"
                    >
                        <div className="mb-5 h-px w-10 bg-[#E2BE74]" />
                        <h2
                            className="text-4xl xl:text-[46px] font-medium leading-[1.12] tracking-tight"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {panelHeadline}
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-[#FAF5EE]/75 font-light">
                            {panelCaption}
                        </p>
                    </motion.div>
                </div>
            </div>

            {/* Right Open Ivory Form Canvas */}
            <div className="relative flex min-h-screen flex-col lg:col-span-6 xl:col-span-5">
                {/* Mobile Seamless Edge-to-Edge Banner (fades into ivory) */}
                <div className="relative h-44 w-full overflow-hidden lg:hidden shrink-0">
                    <picture className="absolute inset-0 h-full w-full">
                        <source srcSet={imageWebp} type="image/webp" />
                        <img
                            src={imageSrc}
                            alt={imageAlt}
                            className="h-full w-full object-cover object-center"
                        />
                    </picture>
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(20,17,15,0.48) 0%, rgba(20,17,15,0.18) 55%, rgba(250,245,238,1) 100%)',
                        }}
                    />
                    <div className="relative z-10 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]">
                        <Link
                            to={backTo}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#191614]/40 backdrop-blur-sm px-3.5 py-1.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#FAF5EE]"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            {backLabel}
                        </Link>
                    </div>
                </div>

                {/* Mobile Floating Logo Seal */}
                <div className="relative z-10 -mt-8 flex justify-center lg:hidden">
                    <Link to="/">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C69745]/75 shadow-[0_8px_24px_rgba(25,22,20,0.14)]"
                            />
                        </picture>
                    </Link>
                </div>

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex items-center justify-between px-12 pt-10 xl:px-16">
                    <Link
                        to={backTo}
                        className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#6A5B4E] dark:text-[#FAF5EE]/65 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {backLabel}
                    </Link>
                </div>

                {/* Open Form Area — Zero White SaaS Box */}
                <div className="flex flex-1 items-center justify-center px-6 pt-5 pb-10 sm:px-10 lg:px-12 xl:px-16">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[390px]"
                    >
                        <div className="mb-8 text-center lg:text-left">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A6E26] dark:text-[#E2BE74]">
                                {eyebrow}
                            </p>
                            <h1
                                className="mt-2 text-[38px] sm:text-[44px] font-medium leading-[1.08] tracking-tight text-[#191614] dark:text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {title}
                            </h1>
                            <p className="mt-2.5 text-sm text-[#6A5B4E] dark:text-white/60 leading-relaxed">
                                {subtitle}
                            </p>
                        </div>

                        {children}

                        {footer && (
                            <div className="mt-8 text-center lg:text-left">
                                {footer}
                            </div>
                        )}
                    </motion.div>
                </div>

                <div className="pb-6 text-center text-[11px] tracking-wide text-[#9C8C7C]">
                    © {new Date().getFullYear()} VEDIKA Ayurveda
                </div>
            </div>
        </div>
    );
}

export const authUnderlineInput =
    'w-full bg-transparent border-b border-[#D5C3A6] dark:border-white/20 px-0 py-3 text-base sm:text-sm text-[#191614] dark:text-[#FAF5EE] placeholder:text-[#A99988] rounded-none transition-colors focus:border-[#87322A] dark:focus:border-[#E2BE74] focus:outline-none';

export const authPrimaryButton =
    'w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] text-sm font-medium tracking-[0.06em] text-[#FAF5EE] shadow-[0_10px_28px_rgba(135,50,42,0.22)] transition-all duration-200 active:scale-[0.98] disabled:opacity-55';
