import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { AuthProductCarousel } from '@/components/auth/AuthProductCarousel';

interface AdminAuthShellProps {
    eyebrow: string;
    title: string;
    subtitle: string;
    backTo?: string;
    backLabel?: string;
    panelHeadline?: string;
    panelCaption?: string;
    children: ReactNode;
}

export function AdminAuthShell({
    eyebrow,
    title,
    subtitle,
    backTo = '/',
    backLabel = 'Back to Store',
    panelHeadline = 'Manage orders, collection & customer care from one calm space.',
    panelCaption = 'Your live catalog, inventory, and client orders — effortlessly together.',
    children,
}: AdminAuthShellProps) {
    return (
        <div className="admin-layout min-h-screen grid lg:grid-cols-12 bg-[#14110F] text-[#FAF5EE]">
            {/* Left Moody Obsidian Live Product Carousel (Desktop) */}
            <AuthProductCarousel
                variant="obsidian"
                mode="desktop"
                backTo={backTo}
                backLabel={backLabel}
                includeLeadShowcase={true}
                leadHeadline={panelHeadline}
                leadCaption={panelCaption}
                leadImageSrc="/images/1000078477.jpg"
                leadImageWebp="/images/1000078477.webp"
            />

            {/* Right Deep Obsidian Form Canvas */}
            <div className="relative flex min-h-screen flex-col lg:col-span-6 xl:col-span-5 bg-[#14110F]">
                {/* Mobile Seamless Dark Product Carousel Banner */}
                <AuthProductCarousel
                    variant="obsidian"
                    mode="mobile"
                    backTo={backTo}
                    backLabel={backLabel}
                    includeLeadShowcase={true}
                    leadHeadline={panelHeadline}
                    leadCaption={panelCaption}
                    leadImageSrc="/images/1000078477.jpg"
                    leadImageWebp="/images/1000078477.webp"
                />

                {/* Mobile Floating Centered Seal */}
                <div className="relative z-20 -mt-8 flex justify-center lg:hidden">
                    <Link
                        to="/"
                        className="group rounded-full transition-transform duration-300 active:scale-95"
                        aria-label="Vedika Ayurveda Home"
                    >
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C69745]/80 shadow-[0_12px_30px_rgba(0,0,0,0.5)] transition-transform duration-500 group-hover:scale-105"
                            />
                        </picture>
                    </Link>
                </div>

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex items-center justify-between px-12 pt-10 xl:px-16">
                    <Link
                        to={backTo}
                        className="group inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#FAF5EE]/55 hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                        {backLabel}
                    </Link>
                    <Link
                        to="/collections"
                        className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#C69745]/85 hover:text-[#E2BE74] transition-colors"
                    >
                        Live Store
                    </Link>
                </div>

                {/* Open Obsidian Form Area — Zero White Box */}
                <div className="flex flex-1 items-center justify-center px-6 pt-5 pb-10 sm:px-10 lg:px-12 xl:px-16">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[396px]"
                    >
                        <div className="hidden lg:flex items-center mb-6">
                            <span className="h-px w-8 bg-[#C69745]" />
                            <span className="ml-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C69745]">
                                {eyebrow}
                            </span>
                        </div>

                        <div className="mb-9 text-center lg:text-left">
                            <p className="lg:hidden text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C69745]">
                                {eyebrow}
                            </p>
                            <h1
                                className="mt-1.5 lg:mt-0 text-[38px] sm:text-[46px] font-medium leading-[1.06] tracking-tight text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {title}
                            </h1>
                            <p className="mt-2.5 text-sm text-[#FAF5EE]/55 leading-relaxed">
                                {subtitle}
                            </p>
                        </div>

                        {children}
                    </motion.div>
                </div>

                <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[11px] tracking-[0.12em] uppercase text-[#FAF5EE]/35">
                    © {new Date().getFullYear()} VEDIKA Ayurveda
                </div>
            </div>
        </div>
    );
}

export const adminUnderlineInput =
    'w-full bg-transparent border-b border-white/20 px-0 py-3 text-base sm:text-sm text-[#FAF5EE] placeholder:text-white/35 rounded-none transition-all duration-300 hover:border-white/35 focus:border-[#C69745] focus:outline-none';

export const adminPrimaryButton =
    'group w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#C69745] hover:bg-[#D5A956] text-sm font-semibold tracking-[0.08em] text-[#14110F] shadow-[0_12px_32px_rgba(198,151,69,0.22)] hover:shadow-[0_16px_38px_rgba(198,151,69,0.32)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2BE74] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14110F] disabled:opacity-55 disabled:hover:translate-y-0';
