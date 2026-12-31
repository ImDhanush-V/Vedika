import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { AuthProductCarousel } from '@/components/auth/AuthProductCarousel';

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
    showLeadShowcase?: boolean;
    founderWelcome?: boolean;
    belowFooter?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
}

export function CustomerAuthShell({
    eyebrow,
    title,
    subtitle,
    backTo = '/',
    backLabel = 'Back to Store',
    imageSrc = '/images/vedika-login-showcase.jpg',
    imageWebp = '/images/vedika-login-showcase.webp',
    panelHeadline = 'Pure care, naturally crafted.',
    panelCaption = 'Timeless Ayurvedic care for calm skin and luminous hair.',
    showLeadShowcase = false,
    founderWelcome = false,
    belowFooter,
    footer,
    children,
}: CustomerAuthShellProps) {
    return (
        <div className="min-h-screen grid lg:grid-cols-12 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            {/* Left Full-Bleed Live Product Carousel (Desktop) */}
            <AuthProductCarousel
                variant="ivory"
                mode="desktop"
                backTo={backTo}
                backLabel={backLabel}
                includeLeadShowcase={showLeadShowcase}
                leadHeadline={panelHeadline}
                leadCaption={panelCaption}
                leadImageSrc={imageSrc}
                leadImageWebp={imageWebp}
                founderWelcome={founderWelcome}
            />

            {/* Right Open Ivory Form Canvas */}
            <div className="relative flex min-h-screen flex-col lg:col-span-6 xl:col-span-5">
                {/* Mobile Crisp Uncropped Gallery Header (Includes Centered Seal) */}
                <AuthProductCarousel
                    variant="ivory"
                    mode="mobile"
                    backTo={backTo}
                    backLabel={backLabel}
                    includeLeadShowcase={showLeadShowcase}
                    leadHeadline={panelHeadline}
                    leadCaption={panelCaption}
                    leadImageSrc={imageSrc}
                    leadImageWebp={imageWebp}
                    founderWelcome={founderWelcome}
                />

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex items-center justify-between px-12 pt-10 xl:px-16">
                    <Link
                        to={backTo}
                        className="group inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#6A5B4E] dark:text-[#FAF5EE]/65 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                        {backLabel}
                    </Link>
                    <Link
                        to="/collections"
                        className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A6E26] dark:text-[#E2BE74] hover:text-[#87322A] transition-colors"
                    >
                        Shop Collection
                    </Link>
                </div>

                {/* Open Form Area — Zero White SaaS Box (Tight, Balanced Phone Rhythm) */}
                <div className="flex flex-1 items-start lg:items-center justify-center px-6 pt-3 pb-6 sm:pt-5 sm:pb-10 sm:px-10 lg:px-12 xl:px-16">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[396px]"
                    >
                        {/* Centered Desktop Subtle Emblem Accent on Mobile already present */}
                        <div className="hidden lg:flex justify-start mb-6">
                            <span className="h-px w-8 bg-[#C69745]/75 self-center" />
                            <span className="ml-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A6E26] dark:text-[#E2BE74]">
                                {eyebrow}
                            </span>
                        </div>

                        <div className="mb-5 sm:mb-8 text-center lg:text-left">
                            <p className="lg:hidden text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A6E26] dark:text-[#E2BE74]">
                                {eyebrow}
                            </p>
                            <h1
                                className="mt-1 lg:mt-0 text-[34px] sm:text-[46px] font-medium leading-[1.05] tracking-tight text-[#191614] dark:text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {title}
                            </h1>
                            <p className="mt-1.5 sm:mt-2.5 text-[13px] sm:text-sm text-[#6A5B4E] dark:text-white/60 leading-relaxed">
                                {subtitle}
                            </p>
                        </div>

                        {children}

                        {footer && (
                            <div className="mt-6 sm:mt-8 text-center lg:text-left">
                                {footer}
                            </div>
                        )}

                        {belowFooter && <div className="mt-5 sm:mt-7">{belowFooter}</div>}
                    </motion.div>
                </div>

                <div className="pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-[10px] tracking-[0.16em] uppercase text-[#9C8C7C]">
                    © {new Date().getFullYear()} VEDIKA Ayurveda
                </div>
            </div>
        </div>
    );
}

export const authUnderlineInput =
    'vedika-auth-input w-full bg-transparent border-b border-[#D5C3A6] dark:border-white/20 px-0 py-3 text-base sm:text-sm text-[#191614] dark:text-[#FAF5EE] placeholder:text-[#A99988] rounded-none transition-colors duration-300 hover:border-[#B69B73] focus:border-[#87322A] dark:focus:border-[#E2BE74] focus:outline-none';

export const authPrimaryButton =
    'group w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] text-sm font-medium tracking-[0.08em] text-[#FAF5EE] shadow-[0_12px_30px_rgba(135,50,42,0.22)] hover:shadow-[0_14px_34px_rgba(135,50,42,0.3)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69745]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF5EE] disabled:opacity-55 disabled:hover:translate-y-0';
