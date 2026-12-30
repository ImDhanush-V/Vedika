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

const SLIDE_DURATION_MS = 4600;

const SHORT_LABELS: Record<VedikaStoryProduct['theme'], string> = {
    kumkumadi: 'Kumkumadi Oil',
    'hair-oil': 'Hair Oil',
    'saffron-pack': 'Saffron Pack',
    'hair-cleanser': 'Hair Cleanser',
    'aloe-gel': 'Aloe Gel',
};

const toLocalWebp = (src?: string): string | undefined => {
    if (!src || !src.startsWith('/images/')) return undefined;
    return src.replace(/\.(jpe?g|png)$/i, '.webp');
};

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

    useEffect(() => {
        let mounted = true;
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 30_000)
            .then((data) => {
                if (!mounted) return;
                const list = Array.isArray(data) ? data : data.products || [];
                if (list.length > 0) setCatalog(list);
            })
            .catch(() => {});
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
                to: '/collections',
                ctaLabel: isObsidian ? 'Open Storefront' : 'Explore Collection',
            });
        }

        catalog.slice(0, 5).forEach((p) => {
            const story = vedikaProducts.find(
                (v) =>
                    v.theme === (p as Partial<VedikaStoryProduct>).theme ||
                    v.id === (p as Partial<{ legacyId?: number }>).legacyId ||
                    v.name.toLowerCase() === p.name.toLowerCase()
            );
            const productId = p._id || p.id;
            const imgSrc = p.image || story?.image || '/images/1000078467.jpg';
            items.push({
                id: String(productId),
                eyebrow: p.category || story?.category || 'Ayurvedic Ritual',
                title: story ? SHORT_LABELS[story.theme] : p.name.replace(/^Vedika\s+/i, ''),
                caption:
                    story?.subheadline ||
                    p.description ||
                    'Handcrafted Ayurvedic botanical care.',
                imageSrc: imgSrc,
                imageWebp: toLocalWebp(imgSrc),
                price: Number(p.price),
                stock: typeof p.stock === 'number' ? p.stock : undefined,
                to: `/product/${productId}`,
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

    // ─── MOBILE: Crisp Uncropped 3:4 Editorial Mini-Card + Centered Top Seal ────
    if (mode === 'mobile') {
        return (
            <div className="lg:hidden px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-2">
                {/* Clean Top Row: Back · Dead-Center Seal · Counter */}
                <div className="grid grid-cols-3 items-center mb-4">
                    <Link
                        to={backTo}
                        className={`justify-self-start inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[10px] font-medium tracking-[0.16em] uppercase transition-all active:scale-95 ${
                            isObsidian
                                ? 'border border-[#C69745]/30 bg-white/5 text-[#FAF5EE]/85'
                                : 'border border-[#C69745]/35 bg-white/60 text-[#5B4D41]'
                        }`}
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {backLabel}
                    </Link>

                    <Link
                        to="/"
                        className="justify-self-center inline-flex items-center justify-center rounded-full active:scale-95 transition-transform"
                        aria-label="Vedika Ayurveda Home"
                    >
                        <picture>
                            <source srcSet="/images/logo.webp" type="image/webp" />
                            <img
                                src="/images/logo.jpg"
                                alt="VEDIKA"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-[0_6px_18px_rgba(25,22,20,0.12)]"
                            />
                        </picture>
                    </Link>

                    <span
                        className={`justify-self-end text-[10px] font-medium tracking-[0.2em] ${
                            isObsidian ? 'text-[#E2BE74]/80' : 'text-[#8C7B6B]'
                        }`}
                    >
                        {padNum(safeIndex)} / {padNum(total - 1)}
                    </span>
                </div>

                {/* Crisp Horizontal Gallery Card — Native 3:4 Portrait Photo (ZERO BLUR / ZERO CROP!) */}
                <div
                    className={`relative flex items-center gap-3.5 rounded-2xl border p-2.5 select-none ${
                        isObsidian
                            ? 'border-[#C69745]/28 bg-[#1C1815]'
                            : 'border-[#C69745]/28 bg-[#F4EADD]/90 shadow-[0_8px_24px_-12px_rgba(92,50,20,0.14)]'
                    }`}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    aria-roledescription="carousel"
                    aria-label="Vedika product showcase"
                >
                    {/* Left: Razor-Sharp Native 3:4 Product Image */}
                    <Link
                        to={active.to || '/collections'}
                        className="relative h-[126px] w-[96px] shrink-0 overflow-hidden rounded-xl border border-[#C69745]/25 bg-[#EAE0D0]"
                    >
                        <AnimatePresence mode="sync" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.45 }}
                                className="absolute inset-0"
                            >
                                <picture className="block h-full w-full">
                                    {active.imageWebp && (
                                        <source srcSet={active.imageWebp} type="image/webp" />
                                    )}
                                    <img
                                        src={active.imageSrc}
                                        alt={active.title}
                                        className="h-full w-full object-cover object-center"
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>
                    </Link>

                    {/* Right: Clean Editorial Details & Tactile Controls */}
                    <div className="min-w-0 flex-1 flex flex-col justify-between self-stretch py-1 pr-1">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.3 }}
                            >
                                <p
                                    className={`text-[9px] font-semibold uppercase tracking-[0.22em] ${
                                        isObsidian ? 'text-[#C69745]' : 'text-[#87322A]'
                                    }`}
                                >
                                    {active.eyebrow}
                                </p>
                                <p
                                    className={`mt-0.5 text-[20px] leading-tight font-medium truncate ${
                                        isObsidian ? 'text-[#FAF5EE]' : 'text-[#191614]'
                                    }`}
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    {active.title}
                                </p>
                                {active.price ? (
                                    <p
                                        className={`mt-1 text-xs font-semibold ${
                                            isObsidian ? 'text-[#E2BE74]' : 'text-[#87322A]'
                                        }`}
                                    >
                                        {fmtPrice(active.price)}
                                    </p>
                                ) : (
                                    <p
                                        className={`mt-1 text-[11px] line-clamp-1 font-light ${
                                            isObsidian ? 'text-[#FAF5EE]/60' : 'text-[#6A5B4E]'
                                        }`}
                                    >
                                        Pure botanical care
                                    </p>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex items-center justify-between gap-2 pt-2">
                            <div className="flex items-center gap-1" role="tablist" aria-label="Choose slide">
                                {slides.map((s, idx) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={idx === safeIndex}
                                        aria-label={`View ${s.title}`}
                                        onClick={() => setActiveIndex(idx)}
                                        className="py-1.5 -my-1.5 focus:outline-none"
                                    >
                                        <span
                                            className={`block h-[2.5px] rounded-full transition-all duration-400 ${
                                                idx === safeIndex
                                                    ? isObsidian
                                                        ? 'w-5 bg-[#C69745]'
                                                        : 'w-5 bg-[#87322A]'
                                                    : isObsidian
                                                    ? 'w-1.5 bg-white/25'
                                                    : 'w-1.5 bg-[#C69745]/40'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={goPrev}
                                    aria-label="Previous product"
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                                        isObsidian
                                            ? 'border-white/15 bg-white/5 text-[#FAF5EE]'
                                            : 'border-[#C69745]/35 bg-[#FAF5EE] text-[#191614]'
                                    }`}
                                >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={goNext}
                                    aria-label="Next product"
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                                        isObsidian
                                            ? 'border-white/15 bg-white/5 text-[#FAF5EE]'
                                            : 'border-[#C69745]/35 bg-[#FAF5EE] text-[#191614]'
                                    }`}
                                >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ─── DESKTOP: Crisp Framed 3:4 Gallery Pedestal (ZERO Zoom / ZERO Blur) ─────
    return (
        <div
            className={`relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden outline-none p-10 xl:p-14 ${
                isObsidian
                    ? 'bg-[#0E0C0A] text-[#FAF5EE]'
                    : 'text-[#191614]'
            }`}
            style={
                isObsidian
                    ? {
                          background:
                              'radial-gradient(ellipse at 50% 42%, #1D1814 0%, #120F0C 58%, #0B0908 100%)',
                      }
                    : {
                          background:
                              'radial-gradient(ellipse at 50% 40%, #FAF5EE 0%, #F4EBDD 55%, #EADBC6 100%)',
                      }
            }
            tabIndex={0}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onKeyDown={handleKeyDown}
            aria-roledescription="carousel"
            aria-label="Vedika product showcase"
        >
            {/* Subtle Gold Hairline Outer Border */}
            <div
                className={`pointer-events-none absolute inset-6 border ${
                    isObsidian ? 'border-[#C69745]/22' : 'border-[#C69745]/28'
                }`}
            />

            {/* Top Row: Brand Lockup + Counter */}
            <div className="relative z-10 flex items-center justify-between">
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
                            className={`text-lg font-medium tracking-[0.26em] ${
                                isObsidian ? 'text-[#FAF5EE]' : 'text-[#191614]'
                            }`}
                            style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                        >
                            VEDIKA
                        </p>
                        <p className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#9A6E26]">
                            {isObsidian ? 'Store Studio' : 'Ayurveda'}
                        </p>
                    </div>
                </Link>

                <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-medium tracking-[0.22em] ${
                        isObsidian
                            ? 'border-[#C69745]/30 bg-white/5 text-[#FAF5EE]/85'
                            : 'border-[#C69745]/35 bg-[#FAF5EE]/75 text-[#5B4D41]'
                    }`}
                >
                    <span className={isObsidian ? 'text-[#E2BE74]' : 'text-[#87322A]'}>
                        {padNum(safeIndex)}
                    </span>
                    <span className="opacity-35">/</span>
                    <span className="opacity-65">{padNum(total - 1)}</span>
                </div>
            </div>

            {/* Center: Uncropped Native 3:4 Gallery Card + Clean Editorial Caption */}
            <div className="relative z-10 my-auto py-6 flex flex-col items-center">
                <div className="w-full max-w-[360px] xl:max-w-[390px]">
                    <Link
                        to={active.to || '/collections'}
                        className={`group relative block aspect-[3/4] w-full rounded-[26px] overflow-hidden border shadow-[0_26px_64px_-20px_rgba(70,40,18,0.28)] ${
                            isObsidian
                                ? 'border-[#C69745]/35 bg-[#1B1714]'
                                : 'border-[#C69745]/35 bg-[#EFE4D3]'
                        }`}
                    >
                        <AnimatePresence mode="sync" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.03 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute inset-0"
                            >
                                <picture className="block h-full w-full">
                                    {active.imageWebp && (
                                        <source srcSet={active.imageWebp} type="image/webp" />
                                    )}
                                    <img
                                        src={active.imageSrc}
                                        alt={active.title}
                                        className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>
                    </Link>

                    {/* Clean Caption & Controls BELOW the Crisp Photo */}
                    <div className="mt-5 flex items-center justify-between gap-4">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.3 }}
                                className="min-w-0"
                            >
                                <p
                                    className={`text-[10px] font-semibold uppercase tracking-[0.26em] ${
                                        isObsidian ? 'text-[#C69745]' : 'text-[#87322A]'
                                    }`}
                                >
                                    {active.eyebrow}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                                    <h2
                                        className={`text-[26px] leading-tight font-medium ${
                                            isObsidian ? 'text-[#FAF5EE]' : 'text-[#191614]'
                                        }`}
                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                    >
                                        {active.title}
                                    </h2>
                                    {active.price ? (
                                        <span
                                            className={`text-sm font-semibold ${
                                                isObsidian ? 'text-[#E2BE74]' : 'text-[#87322A]'
                                            }`}
                                        >
                                            {fmtPrice(active.price)}
                                        </span>
                                    ) : null}
                                </div>
                                {isObsidian && typeof active.stock === 'number' && (
                                    <p
                                        className={`mt-0.5 text-[11px] ${
                                            active.stock === 0
                                                ? 'text-[#F6B4AD]'
                                                : active.stock <= 10
                                                ? 'text-[#E2BE74]'
                                                : 'text-[#B9DEC2]'
                                        }`}
                                    >
                                        {active.stock === 0
                                            ? 'Out of stock'
                                            : `${active.stock} in stock`}
                                    </p>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={goPrev}
                                aria-label="Previous slide"
                                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-95 ${
                                    isObsidian
                                        ? 'border-white/20 bg-white/5 text-[#FAF5EE] hover:border-[#C69745] hover:text-[#E2BE74]'
                                        : 'border-[#C69745]/45 bg-[#FAF5EE]/85 text-[#191614] hover:border-[#87322A] hover:text-[#87322A]'
                                }`}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={goNext}
                                aria-label="Next slide"
                                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-95 ${
                                    isObsidian
                                        ? 'border-white/20 bg-white/5 text-[#FAF5EE] hover:border-[#C69745] hover:text-[#E2BE74]'
                                        : 'border-[#C69745]/45 bg-[#FAF5EE]/85 text-[#191614] hover:border-[#87322A] hover:text-[#87322A]'
                                }`}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Progress Bars */}
                    <div className="mt-3.5 flex items-center gap-1.5" role="tablist" aria-label="Choose product slide">
                        {slides.map((s, idx) => (
                            <button
                                key={s.id}
                                type="button"
                                role="tab"
                                aria-selected={idx === safeIndex}
                                aria-label={`View ${s.title}`}
                                onClick={() => setActiveIndex(idx)}
                                className="flex-1 py-2 -my-2 focus:outline-none"
                            >
                                <span
                                    className={`block h-[2px] w-full overflow-hidden rounded-full ${
                                        isObsidian ? 'bg-white/20' : 'bg-[#C69745]/25'
                                    }`}
                                >
                                    {idx === safeIndex ? (
                                        <motion.span
                                            key={`${active.id}-${paused ? 'p' : 'r'}`}
                                            initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration: paused || prefersReducedMotion
                                                    ? 0.15
                                                    : SLIDE_DURATION_MS / 1000,
                                                ease: 'linear',
                                            }}
                                            className={`block h-full w-full origin-left ${
                                                isObsidian ? 'bg-[#C69745]' : 'bg-[#87322A]'
                                            }`}
                                        />
                                    ) : (
                                        <span
                                            className={`block h-full w-full ${
                                                idx < safeIndex
                                                    ? isObsidian
                                                        ? 'bg-[#C69745]/60'
                                                        : 'bg-[#C69745]/75'
                                                    : 'bg-transparent'
                                            }`}
                                        />
                                    )}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom: Founder's Glow Note (Desktop /login) or Subtle Explore Link */}
            <div className="relative z-10">
                {showFounderNote && !isObsidian ? (
                    <Link
                        to="/#philosophy"
                        className="group flex items-center gap-3.5 border-t border-[#C69745]/25 pt-4 transition-opacity hover:opacity-90"
                    >
                        <picture className="shrink-0">
                            <source srcSet="/images/vedika-founder-glow.webp" type="image/webp" />
                            <img
                                src="/images/vedika-founder-glow.jpg"
                                alt="Dr. Bhanupriya, Founder of Vedika"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-sm transition-transform duration-500 group-hover:scale-105"
                            />
                        </picture>
                        <div className="min-w-0 flex-1">
                            <p
                                className="text-[16px] italic leading-snug text-[#191614]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                &ldquo;Real Ayurveda for calm, naturally luminous skin.&rdquo;
                            </p>
                            <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-[#9A6E26]">
                                Dr. Bhanupriya • Founder
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1 shrink-0 text-[10px] uppercase tracking-[0.2em] text-[#87322A] transition-transform duration-300 group-hover:translate-x-0.5">
                            Our Story
                            <ArrowRight className="h-3 w-3" />
                        </span>
                    </Link>
                ) : (
                    <div
                        className={`flex items-center justify-between border-t pt-4 text-[10px] uppercase tracking-[0.24em] ${
                            isObsidian
                                ? 'border-[#C69745]/20 text-[#FAF5EE]/50'
                                : 'border-[#C69745]/25 text-[#8C7B6B]'
                        }`}
                    >
                        <span>Small-Batch Ayurvedic Care</span>
                        <Link
                            to={active.to || '/collections'}
                            className={`inline-flex items-center gap-1 transition-colors ${
                                isObsidian
                                    ? 'text-[#E2BE74] hover:text-[#FAF5EE]'
                                    : 'text-[#87322A] hover:text-[#191614]'
                            }`}
                        >
                            {active.ctaLabel || 'Explore'}
                            <ArrowRight className="h-3 w-3" />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
