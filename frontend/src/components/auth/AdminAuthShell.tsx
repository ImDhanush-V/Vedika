import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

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
    panelCaption = 'Orders, inventory, and client updates — together in one place.',
    children,
}: AdminAuthShellProps) {
    return (
        <div className="admin-layout min-h-screen grid lg:grid-cols-12 bg-[#14110F] text-[#FAF5EE]">
            {/* Left Moody Editorial Visual (Desktop) */}
            <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#0E0C0A]">
                <picture className="absolute inset-0 h-full w-full">
                    <source srcSet="/images/1000078477.webp" type="image/webp" />
                    <img
                        src="/images/1000078477.jpg"
                        alt="VEDIKA Ayurveda"
                        className="h-full w-full object-cover object-center opacity-70 scale-[1.03]"
                    />
                </picture>
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(14,12,10,0.62) 0%, rgba(14,12,10,0.34) 45%, rgba(14,12,10,0.94) 100%)',
                    }}
                />
                <div className="pointer-events-none absolute inset-6 border border-[#C69745]/20" />

                <div className="relative z-10 flex w-full flex-col justify-between p-14">
                    <Link to="/" className="inline-flex items-center gap-3.5 w-fit group">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Ayurveda"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/75 transition-transform duration-500 group-hover:scale-105"
                            />
                        </picture>
                        <div className="leading-none">
                            <p
                                className="text-lg font-medium tracking-[0.26em] text-[#FAF5EE]"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </p>
                            <p className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#E2BE74]">
                                Store Studio
                            </p>
                        </div>
                    </Link>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="max-w-md"
                    >
                        <div className="mb-5 h-px w-10 bg-[#C69745]" />
                        <h2
                            className="text-4xl xl:text-[44px] font-medium leading-[1.14] tracking-tight text-[#FAF5EE]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {panelHeadline}
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-[#FAF5EE]/65 font-light">
                            {panelCaption}
                        </p>
                    </motion.div>
                </div>
            </div>

            {/* Right Deep Obsidian Form Canvas */}
            <div className="relative flex min-h-screen flex-col lg:col-span-6 xl:col-span-5 bg-[#14110F]">
                {/* Mobile Seamless Dark Banner */}
                <div className="relative h-40 w-full overflow-hidden lg:hidden shrink-0">
                    <picture className="absolute inset-0 h-full w-full">
                        <source srcSet="/images/1000078477.webp" type="image/webp" />
                        <img
                            src="/images/1000078477.jpg"
                            alt="VEDIKA"
                            className="h-full w-full object-cover object-center opacity-70"
                        />
                    </picture>
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(20,17,15,0.45) 0%, rgba(20,17,15,0.3) 50%, rgba(20,17,15,1) 100%)',
                        }}
                    />
                    <div className="relative z-10 flex items-center px-5 pt-[max(1rem,env(safe-area-inset-top))]">
                        <Link
                            to={backTo}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-sm px-3.5 py-1.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#FAF5EE]"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            {backLabel}
                        </Link>
                    </div>
                </div>

                {/* Mobile Floating Seal */}
                <div className="relative z-10 -mt-8 flex justify-center lg:hidden">
                    <Link to="/">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C69745]/75 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
                            />
                        </picture>
                    </Link>
                </div>

                {/* Desktop Back Link */}
                <div className="hidden lg:flex items-center px-12 pt-10 xl:px-16">
                    <Link
                        to={backTo}
                        className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#FAF5EE]/55 hover:text-[#E2BE74] transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {backLabel}
                    </Link>
                </div>

                {/* Open Obsidian Form Area — Zero White Box */}
                <div className="flex flex-1 items-center justify-center px-6 pt-5 pb-10 sm:px-10 lg:px-12 xl:px-16">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[390px]"
                    >
                        <div className="mb-9 text-center lg:text-left">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C69745]">
                                {eyebrow}
                            </p>
                            <h1
                                className="mt-2 text-[38px] sm:text-[44px] font-medium leading-[1.08] tracking-tight text-[#FAF5EE]"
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

                <div className="pb-6 text-center text-[11px] tracking-wide text-[#FAF5EE]/35">
                    © {new Date().getFullYear()} VEDIKA Ayurveda
                </div>
            </div>
        </div>
    );
}

export const adminUnderlineInput =
    'w-full bg-transparent border-b border-white/20 px-0 py-3 text-base sm:text-sm text-[#FAF5EE] placeholder:text-white/35 rounded-none transition-colors focus:border-[#C69745] focus:outline-none';

export const adminPrimaryButton =
    'w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#C69745] hover:bg-[#D5A956] text-sm font-semibold tracking-[0.06em] text-[#14110F] shadow-[0_12px_32px_rgba(198,151,69,0.22)] transition-all duration-200 active:scale-[0.98] disabled:opacity-55';
