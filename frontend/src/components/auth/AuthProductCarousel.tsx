import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { API_URL } from '@/config/api';
import { fetchWithCache } from '@/lib/cache';
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products';
import type { Product } from '@/types/product';

export interface AuthCarouselSlide {
    id: string;
    eyebrow: string;
    title: string;
    caption: string;
    imageSrc: string;
    imageWebp?: string;
    price?: number;
    stock?: number;
    to?: string;
    ctaLabel?: string;
}

interface AuthProductCarouselProps {
    variant: 'ivory' | 'obsidian';
    backTo: string;
    backLabel: string;
    includeLeadShowcase?: boolean;
    leadHeadline?: string;
    leadCaption?: string;
    leadImageSrc?: string;
    leadImageWebp?: string;
    showFounderNote?: boolean;
    mode: 'desktop' | 'mobile';
}

const SLIDE_DURATION_MS = 5500;

const toLocalWebp = (src?: string): string | undefined => {
    if (!src || !src.startsWith('/images/')) return undefined;
    return src.replace(/\.(jpe?g|png)$/i, '.webp');
};

const shortName = (name: string) =>
    name.replace(/^Vedika\s+/i, '').trim() || name;

const fmtPrice = (val?: number) =>
    typeof val === 'number' && !Number.isNaN(val)
        ? `₹${Math.round(val).toLocaleString('en-IN')}`
        : '';

export function AuthProductCarousel({
    variant,
    backTo,
    backLabel,
    includeLeadShowcase = true,
    leadHeadline = 'Pure care, naturally crafted.',
    leadCaption = 'Small-batch Ayurvedic rituals for calm skin and luminous hair.',
    leadImageSrc = '/images/vedika-login-showcase.jpg',
    leadImageWebp = '/images/vedika-login-showcase.webp',
    showFounderNote = false,
    mode,
}: AuthProductCarouselProps) {
    const prefersReducedMotion = useReducedMotion();
    const isObsidian = variant === 'obsidian';

    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts);
    const [activeIndex, setActiveIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const touchStartX = useRef<number | null>(null);

    // Fetch live DB catalog so Admin name/price/stock changes appear immediately
    useEffect(() => {
        let mounted = true;
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 30_000)
            .then((data) => {
                if (!mounted) return;
                const list = Array.isArray(data) ? data : data.products || [];
                if (list.length > 0) setCatalog(list);
            })
            .catch(() => {
                // Keep curated fallback silently
            });
        return () => {
            mounted = false;
        };
    }, []);

    const slides = useMemo<AuthCarouselSlide[]>(() => {
        const items: AuthCarouselSlide[] = [];

        if (includeLeadShowcase) {
            items.push({
                id: 'collection-showcase',
                eyebrow: isObsidian ? 'Live Collection' : 'The Collection',
                title: leadHeadline,
                caption: leadCaption,
                imageSrc: leadImageSrc,
                imageWebp: leadImageWebp || toLocalWebp(leadImageSrc),
                to: isObsidian ? '/collections' : '/collections',
                ctaLabel: isObsidian ? 'Open Storefront' : 'Explore Collection',
            });
        }

        catalog.slice(0, 5).forEach((p) => {
            const story = vedikaProducts.find(
                (v) =>
                    v.theme === (p as Partial<VedikaStoryProduct>).theme ||
                    v.id === (p as Partial<VedikaStoryProduct>).legacyId ||
                    v.name.toLowerCase() === p.name.toLowerCase()
            );
            const productId = p._id || p.id;
            const imgSrc = p.image || story?.image || '/images/hero.jpg';
            items.push({
                id: String(productId),
                eyebrow: p.category || story?.category || 'Ayurvedic Ritual',
                title: shortName(p.name),
                caption:
                    story?.subheadline ||
                    p.description ||
                    'Handcrafted Ayurvedic botanical care.',
                imageSrc: imgSrc,
                imageWebp: toLocalWebp(imgSrc),
                price: Number(p.price),
                stock: typeof p.stock === 'number' ? p.stock : undefined,
                to: isObsidian ? `/product/${productId}` : `/product/${productId}`,
                ctaLabel: isObsidian ? 'Preview Listing' : 'Discover Ritual',
            });
        });

        return items;
    }, [catalog, includeLeadShowcase, isObsidian, leadHeadline, leadCaption, leadImageSrc, leadImageWebp]);

    const total = slides.length;
    const safeIndex = total > 0 ? activeIndex % total : 0;
    const active = slides[safeIndex];

    const goNext = useCallback(() => {
        setActiveIndex((prev) => (prev + 1) % total);
    }, [total]);

    const goPrev = useCallback(() => {
        setActiveIndex((prev) => (prev - 1 + total) % total);
    }, [total]);

    useEffect(() => {
        if (paused || total <= 1 || prefersReducedMotion) return;
        const timer = window.setInterval(goNext, SLIDE_DURATION_MS);
        return () => window.clearInterval(timer);
    }, [paused, total, prefersReducedMotion, goNext]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        if (Math.abs(delta) > 36) {
            if (delta < 0) goNext();
            else goPrev();
        }
        touchStartX.current = null;
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            goNext();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goPrev();
        }
    };

    if (!active) return null;

    const padNum = (n: number) => String(n + 1).padStart(2, '0');

    // ─── MOBILE SEAMLESS BANNER CAROUSEL ─────────────────────────────────────────
    if (mode === 'mobile') {
        return (
            <div
                className={`relative w-full overflow-hidden lg:hidden shrink-0 select-none ${
                    isObsidian ? 'h-48 bg-[#0E0C0A]' : 'h-56 bg-[#191614]'
                }`}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                aria-roledescription="carousel"
                aria-label="Vedika product showcase"
            >
                <AnimatePresence mode="sync" initial={false}>
                    <motion.div
                        key={active.id}
                        initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0"
                    >
                        <picture className="block h-full w-full">
                            {active.imageWebp && (
                                <source srcSet={active.imageWebp} type="image/webp" />
                            )}
                            <img
                                src={active.imageSrc}
                                alt={active.title}
                                className={`h-full w-full object-cover object-center ${
                                    isObsidian ? 'opacity-75' : ''
                                }`}
                            />
                        </picture>
                    </motion.div>
                </AnimatePresence>

                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background: isObsidian
                            ? 'linear-gradient(180deg, rgba(14,12,10,0.52) 0%, rgba(14,12,10,0.16) 45%, rgba(20,17,15,0.94) 88%, rgba(20,17,15,1) 100%)'
                            : 'linear-gradient(180deg, rgba(20,17,15,0.46) 0%, rgba(20,17,15,0.08) 46%, rgba(250,245,238,0.88) 88%, rgba(250,245,238,1) 100%)',
                    }}
                />

                {/* Top Bar: Back + Live Slide Chip */}
                <div className="relative z-10 flex items-center justify-between px-4 pt-[max(0.9rem,env(safe-area-inset-top))]">
                    <Link
                        to={backTo}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full backdrop-blur-md px-3.5 text-[11px] font-medium tracking-[0.12em] uppercase transition-all active:scale-95 ${
                            isObsidian
                                ? 'bg-black/35 border border-[#C69745]/30 text-[#FAF5EE]'
                                : 'bg-[#191614]/45 border border-white/15 text-[#FAF5EE]'
                        }`}
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {backLabel}
                    </Link>

                    <div
                        className={`inline-flex items-center gap-1.5 rounded-full backdrop-blur-md px-3 py-1.5 text-[10px] font-medium tracking-[0.14em] uppercase ${
                            isObsidian
                                ? 'bg-black/35 border border-[#C69745]/25 text-[#E2BE74]'
                                : 'bg-[#191614]/45 border border-white/15 text-[#FAF5EE]'
                        }`}
                    >
                        <span className="max-w-[110px] truncate">{active.title}</span>
                        {active.price ? (
                            <>
                                <span className="opacity-45">•</span>
                                <span>{fmtPrice(active.price)}</span>
                            </>
                        ) : null}
                    </div>
                </div>

                {/* Bottom Flanks (clear of centered floating Vedika seal) */}
                <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-between px-5">
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose slide">
                        {slides.map((s, idx) => (
                            <button
                                key={s.id}
                                type="button"
                                role="tab"
                                aria-selected={idx === safeIndex}
                                aria-label={`Show ${s.title}`}
                                onClick={() => setActiveIndex(idx)}
                                className="py-2 -my-2 focus:outline-none"
                            >
                                <span
                                    className={`block h-[3px] rounded-full transition-all duration-500 ${
                                        idx === safeIndex
                                            ? isObsidian
                                                ? 'w-5 bg-[#C69745]'
                                                : 'w-5 bg-[#87322A]'
                                            : isObsidian
                                            ? 'w-1.5 bg-white/30'
                                            : 'w-1.5 bg-[#191614]/25'
                                    }`}
                                />
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous product"
                            className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-sm transition-transform active:scale-90 ${
                                isObsidian
                                    ? 'bg-white/10 text-[#FAF5EE]/85 border border-white/15'
                                    : 'bg-[#191614]/10 text-[#191614]/80 border border-[#191614]/10'
                            }`}
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next product"
                            className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-sm transition-transform active:scale-90 ${
                                isObsidian
                                    ? 'bg-white/10 text-[#FAF5EE]/85 border border-white/15'
                                    : 'bg-[#191614]/10 text-[#191614]/80 border border-[#191614]/10'
                            }`}
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ─── DESKTOP FULL-BLEED EDITORIAL PRODUCT CAROUSEL ───────────────────────────
    return (
        <div
            className={`relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden outline-none ${
                isObsidian ? 'bg-[#0E0C0A]' : 'bg-[#191614]'
            }`}
            tabIndex={0}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onKeyDown={handleKeyDown}
            aria-roledescription="carousel"
            aria-label="Vedika product showcase"
        >
            {/* Crossfading Ken Burns Backdrop */}
            <AnimatePresence mode="sync" initial={false}>
                <motion.div
                    key={active.id}
                    initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.07 }}
                    animate={{ opacity: 1, scale: prefersReducedMotion ? 1 : 1.01 }}
                    exit={{ opacity: 0 }}
                    transition={{
                        opacity: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
                        scale: { duration: 6.2, ease: 'easeOut' },
                    }}
                    className="absolute inset-0"
                >
                    <picture className="block h-full w-full">
                        {active.imageWebp && (
                            <source srcSet={active.imageWebp} type="image/webp" />
                        )}
                        <img
                            src={active.imageSrc}
                            alt={active.title}
                            className={`h-full w-full object-cover object-center ${
                                isObsidian ? 'opacity-68' : ''
                            }`}
                        />
                    </picture>
                </motion.div>
            </AnimatePresence>

            {/* Editorial Vignette */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    background: isObsidian
                        ? 'linear-gradient(180deg, rgba(14,12,10,0.68) 0%, rgba(14,12,10,0.28) 42%, rgba(14,12,10,0.95) 100%)'
                        : 'linear-gradient(180deg, rgba(20,17,15,0.48) 0%, rgba(20,17,15,0.12) 40%, rgba(20,17,15,0.88) 100%)',
                }}
            />

            {/* Hairline Gold Frame */}
            <div
                className={`pointer-events-none absolute inset-6 border ${
                    isObsidian ? 'border-[#C69745]/25' : 'border-[#E2BE74]/22'
                }`}
            />

            <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-14 text-[#FAF5EE]">
                {/* Top Row: Brand Lockup + Minimal Slide Counter */}
                <div className="flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-3.5 w-fit group">
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA Ayurveda"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#E2BE74]/75 transition-transform duration-500 group-hover:scale-105"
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
                                {isObsidian ? 'Store Studio' : 'Ayurveda'}
                            </p>
                        </div>
                    </Link>

                    <div className="inline-flex items-center gap-2 rounded-full border border-[#E2BE74]/25 bg-black/25 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-medium tracking-[0.22em] text-[#FAF5EE]/90">
                        <span className="text-[#E2BE74]">{padNum(safeIndex)}</span>
                        <span className="opacity-35">/</span>
                        <span className="opacity-65">{padNum(total - 1)}</span>
                    </div>
                </div>

                {/* Bottom Content Stack */}
                <div className="space-y-6">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={active.id}
                            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -10 }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className="max-w-lg"
                        >
                            <div className="mb-3.5 flex items-center gap-3">
                                <span
                                    className={`h-px w-8 ${
                                        isObsidian ? 'bg-[#C69745]' : 'bg-[#E2BE74]'
                                    }`}
                                />
                                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#E2BE74]">
                                    {active.eyebrow}
                                </p>
                            </div>

                            <h2
                                className="text-4xl xl:text-[46px] font-medium leading-[1.08] tracking-tight text-[#FAF5EE]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {active.title}
                            </h2>

                            <p className="mt-3 text-sm leading-relaxed text-[#FAF5EE]/75 font-light line-clamp-2">
                                {active.caption}
                            </p>

                            {/* Interactive Price + Action Pill */}
                            <div className="mt-5 flex flex-wrap items-center gap-3">
                                {active.price ? (
                                    <span className="inline-flex items-center gap-2 rounded-full border border-[#E2BE74]/35 bg-black/30 backdrop-blur-md px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#FAF5EE]">
                                        <span>{fmtPrice(active.price)}</span>
                                        {isObsidian && typeof active.stock === 'number' && (
                                            <>
                                                <span className="h-3 w-px bg-white/25" />
                                                <span
                                                    className={
                                                        active.stock === 0
                                                            ? 'text-[#F6B4AD]'
                                                            : active.stock <= 10
                                                            ? 'text-[#E2BE74]'
                                                            : 'text-[#B9DEC2]'
                                                    }
                                                >
                                                    {active.stock === 0
                                                        ? 'Out of stock'
                                                        : `${active.stock} in stock`}
                                                </span>
                                            </>
                                        )}
                                    </span>
                                ) : null}

                                {active.to && (
                                    <Link
                                        to={active.to}
                                        className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-all duration-300 active:scale-[0.97] ${
                                            isObsidian
                                                ? 'border border-[#C69745]/50 bg-[#C69745]/15 text-[#E2BE74] hover:bg-[#C69745] hover:text-[#14110F]'
                                                : 'border border-white/25 bg-white/12 backdrop-blur-md text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#191614]'
                                        }`}
                                    >
                                        {active.ctaLabel || 'Explore'}
                                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                                    </Link>
                                )}
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {/* Progress Bars + Arrow Controls */}
                    <div className="flex items-center gap-6">
                        <div
                            className="flex flex-1 items-center gap-2"
                            role="tablist"
                            aria-label="Choose product slide"
                        >
                            {slides.map((s, idx) => {
                                const isCurrent = idx === safeIndex;
                                const isPast = idx < safeIndex;
                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isCurrent}
                                        aria-label={`View ${s.title}`}
                                        onClick={() => setActiveIndex(idx)}
                                        className="group relative flex-1 py-3 -my-3 focus:outline-none"
                                    >
                                        <span className="block h-[2px] w-full overflow-hidden rounded-full bg-white/20">
                                            {isCurrent ? (
                                                <motion.span
                                                    key={`${active.id}-${paused ? 'p' : 'r'}`}
                                                    initial={{
                                                        scaleX: prefersReducedMotion ? 1 : 0,
                                                    }}
                                                    animate={{ scaleX: 1 }}
                                                    transition={{
                                                        duration: paused || prefersReducedMotion
                                                            ? 0.2
                                                            : SLIDE_DURATION_MS / 1000,
                                                        ease: 'linear',
                                                    }}
                                                    className="block h-full w-full origin-left bg-[#E2BE74]"
                                                />
                                            ) : (
                                                <span
                                                    className={`block h-full w-full transition-colors ${
                                                        isPast
                                                            ? 'bg-[#E2BE74]/75'
                                                            : 'bg-transparent group-hover:bg-white/35'
                                                    }`}
                                                />
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={goPrev}
                                aria-label="Previous slide"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/25 backdrop-blur-md text-[#FAF5EE] transition-all duration-200 hover:border-[#E2BE74] hover:bg-[#E2BE74]/15 hover:text-[#E2BE74] active:scale-95"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={goNext}
                                aria-label="Next slide"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/25 backdrop-blur-md text-[#FAF5EE] transition-all duration-200 hover:border-[#E2BE74] hover:bg-[#E2BE74]/15 hover:text-[#E2BE74] active:scale-95"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Optional Refined Founder Note (Desktop /login only) */}
                    {showFounderNote && !isObsidian && (
                        <Link
                            to="/#philosophy"
                            className="group flex items-center gap-3.5 border-t border-white/15 pt-5 transition-opacity hover:opacity-100"
                        >
                            <picture className="shrink-0">
                                <source srcSet="/images/vedika-founder-glow.webp" type="image/webp" />
                                <img
                                    src="/images/vedika-founder-glow.jpg"
                                    alt="Dr. Bhanupriya, Founder of Vedika"
                                    className="h-11 w-11 rounded-full object-cover ring-1 ring-[#E2BE74]/75 shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:scale-105"
                                />
                            </picture>
                            <div className="min-w-0 flex-1">
                                <p
                                    className="text-[15px] italic leading-snug text-[#FAF5EE]/90"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    &ldquo;Real Ayurveda for calm, naturally luminous skin.&rdquo;
                                </p>
                                <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-[#E2BE74]/90">
                                    Dr. Bhanupriya • Founder
                                </p>
                            </div>
                            <span className="shrink-0 text-[10px] uppercase tracking-[0.2em] text-[#FAF5EE]/65 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-[#E2BE74]">
                                Our Story →
                            </span>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
