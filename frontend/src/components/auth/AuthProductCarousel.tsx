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
    founderWelcome?: boolean;
    mode: 'desktop' | 'mobile';
}

const SLIDE_DURATION_MS = 2800;

const SHORT_LABELS: Record<VedikaStoryProduct['theme'], string> = {
    kumkumadi: 'Kumkumadi Oil',
    'hair-oil': 'Hair Oil',
    'saffron-pack': 'Saffron Pack',
    'hair-cleanser': 'Hair Cleanser',
    'aloe-gel': 'Aloe Gel',
};

const FOUNDER_PORTRAITS = [
    {
        id: 'saree',
        label: 'Founder',
        src: '/images/bhanu-saree.jpg',
        webp: '/images/bhanu-saree.webp',
        alt: 'Dr. Bhanupriya — Founder of Vedika',
    },
    {
        id: 'clinical',
        label: 'Clinical',
        src: '/images/bhanu.jpg',
        webp: '/images/bhanu.webp',
        alt: 'Dr. Bhanupriya, BAMS MPH — Founder of Vedika',
    },
];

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
    founderWelcome = false,
    mode,
}: AuthProductCarouselProps) {
    const prefersReducedMotion = useReducedMotion();
    const isObsidian = variant === 'obsidian';

    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts);
    const [activeIndex, setActiveIndex] = useState(0);
    const [portraitIndex, setPortraitIndex] = useState(0);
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

        if (includeLeadShowcase && !founderWelcome) {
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
    }, [catalog, includeLeadShowcase, founderWelcome, isObsidian, leadHeadline, leadCaption, leadImageSrc, leadImageWebp]);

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

    useEffect(() => {
        if (!founderWelcome || paused || prefersReducedMotion) return;
        const timer = window.setInterval(() => {
            setPortraitIndex((prev) => (prev + 1) % FOUNDER_PORTRAITS.length);
        }, 4200);
        return () => window.clearInterval(timer);
    }, [founderWelcome, paused, prefersReducedMotion]);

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
    const activePortrait = FOUNDER_PORTRAITS[portraitIndex];

    // ─── MOBILE FOUNDER WELCOME (/login) ─────────────────────────────────────────
    if (mode === 'mobile' && founderWelcome && !isObsidian) {
        return (
            <div className="lg:hidden px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-2">
                <div className="grid grid-cols-3 items-center mb-4">
                    <Link
                        to={backTo}
                        className="justify-self-start inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#C69745]/35 bg-white/70 px-3 text-[10px] font-medium tracking-[0.16em] uppercase text-[#5B4D41] active:scale-95 transition-transform"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {backLabel}
                    </Link>

                    <Link
                        to="/"
                        className="justify-self-center inline-flex items-center justify-center rounded-full active:scale-95 transition-transform"
                        aria-label="Vedika Pure Ayurveda Home"
                    >
                        <picture>
                            <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                            <img
                                src="/images/vedika-logo-dark.jpg"
                                alt="VEDIKA"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-[0_6px_18px_rgba(25,22,20,0.18)]"
                            />
                        </picture>
                    </Link>

                    <span className="justify-self-end text-[9px] font-semibold uppercase tracking-[0.22em] text-[#9A6E26]">
                        Welcome
                    </span>
                </div>

                {/* Warm Welcoming Founder Card with Dr. Bhanupriya's Saree Portrait & Quote */}
                <Link
                    to="/#philosophy"
                    className="group flex items-center gap-3.5 rounded-2xl border border-[#C69745]/32 bg-[#F4EADD] p-2.5 shadow-[0_8px_24px_-12px_rgba(92,50,20,0.16)] active:scale-[0.99] transition-transform"
                >
                    <div className="relative h-[128px] w-[100px] shrink-0 overflow-hidden rounded-xl border border-[#C69745]/35 bg-[#EAE0D0]">
                        <AnimatePresence mode="sync" initial={false}>
                            <motion.div
                                key={activePortrait.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.6 }}
                                className="absolute inset-0"
                            >
                                <picture className="block h-full w-full">
                                    <source srcSet={activePortrait.webp} type="image/webp" />
                                    <img
                                        src={activePortrait.src}
                                        alt={activePortrait.alt}
                                        className="h-full w-full object-cover object-top"
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    <div className="min-w-0 flex-1 pr-1">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#87322A]">
                            A Note From Our Founder
                        </p>
                        <p
                            className="mt-1.5 text-[16px] italic leading-[1.32] text-[#191614]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            &ldquo;Pure Ayurveda brought into everyday life — simply, thoughtfully, and beautifully.&rdquo;
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                            <p className="text-[9px] uppercase tracking-[0.18em] text-[#8A6118] font-semibold truncate">
                                Dr. Bhanupriya • BAMS, MPH
                            </p>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#87322A] transition-transform group-hover:translate-x-0.5" />
                        </div>
                    </div>
                </Link>
            </div>
        );
    }

    // ─── DESKTOP FOUNDER WELCOME (/login) ────────────────────────────────────────
    if (mode === 'desktop' && founderWelcome && !isObsidian) {
        return (
            <div
                className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden outline-none p-10 xl:p-14 text-[#191614]"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 38%, #FAF5EE 0%, #F4EBDD 55%, #EADBC6 100%)',
                }}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
            >
                <div className="pointer-events-none absolute inset-6 border border-[#C69745]/28" />

                {/* Top Row: New Matte-Obsidian Gold Lotus Brand Mark */}
                <div className="relative z-10 flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-3.5 w-fit group">
                        <picture>
                            <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                            <img
                                src="/images/vedika-logo-dark.jpg"
                                alt="VEDIKA Pure Ayurveda"
                                className="h-12 w-12 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-sm transition-transform duration-500 group-hover:scale-105"
                            />
                        </picture>
                        <div className="leading-none">
                            <p
                                className="text-lg font-medium tracking-[0.26em] text-[#191614]"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </p>
                            <p className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#8A6118]">
                                Pure Ayurveda
                            </p>
                        </div>
                    </Link>

                    <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#87322A]">
                        Welcome Home
                    </span>
                </div>

                {/* Center: Dr. Bhanupriya's Welcoming Portrait + Quote */}
                <div className="relative z-10 my-auto py-4 flex flex-col items-center text-center max-w-[460px] mx-auto">
                    <div className="relative aspect-[4/5] w-full max-w-[330px] xl:max-w-[360px] rounded-[28px] overflow-hidden border border-[#C69745]/40 bg-[#EAE0D0] shadow-[0_26px_64px_-20px_rgba(70,40,18,0.3)]">
                        <AnimatePresence mode="sync" initial={false}>
                            <motion.div
                                key={activePortrait.id}
                                initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.03 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute inset-0"
                            >
                                <picture className="block h-full w-full">
                                    <source srcSet={activePortrait.webp} type="image/webp" />
                                    <img
                                        src={activePortrait.src}
                                        alt={activePortrait.alt}
                                        className="h-full w-full object-cover object-top"
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>

                        {/* Subtle Portrait Switch Toggle */}
                        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-[#191614]/60 backdrop-blur-md p-1 border border-[#E2BE74]/35">
                            {FOUNDER_PORTRAITS.map((p, idx) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setPortraitIndex(idx)}
                                    className={`px-3 py-1 rounded-full text-[9px] font-semibold uppercase tracking-[0.16em] transition-all ${
                                        idx === portraitIndex
                                            ? 'bg-[#E2BE74] text-[#191614]'
                                            : 'text-[#FAF5EE]/80 hover:text-white'
                                    }`}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 h-px w-12 bg-[#C69745]/75" />

                    <blockquote
                        className="mt-4 text-[22px] xl:text-[24px] italic leading-[1.35] text-[#191614]"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        &ldquo;Welcome to Vedika — my way of bringing the goodness of Ayurveda into everyday life, simply, thoughtfully, and beautifully.&rdquo;
                    </blockquote>

                    <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#87322A]">
                        Dr. Bhanupriya &nbsp;•&nbsp; <span className="text-[#8A6118]">Founder, BAMS &amp; MPH</span>
                    </p>
                </div>

                {/* Bottom Compact Auto-Cycling Collection Strip */}
                <Link
                    to={active.to || '/collections'}
                    className="group relative z-10 flex items-center gap-3.5 border-t border-[#C69745]/28 pt-4"
                >
                    <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-[#C69745]/30 bg-[#EAE0D0]">
                        <AnimatePresence mode="sync" initial={false}>
                            <motion.img
                                key={active.id}
                                src={active.imageWebp || active.imageSrc}
                                alt={active.title}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.45 }}
                                className="absolute inset-0 h-full w-full object-cover"
                            />
                        </AnimatePresence>
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#8A6118]">
                            Now Exploring • {padNum(safeIndex)}/{padNum(total - 1)}
                        </p>
                        <p
                            className="text-[18px] leading-tight text-[#191614] truncate group-hover:text-[#87322A] transition-colors"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {active.title}
                            {active.price ? (
                                <span className="ml-2 text-xs font-sans font-semibold text-[#87322A]">
                                    {fmtPrice(active.price)}
                                </span>
                            ) : null}
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1 shrink-0 text-[10px] font-medium uppercase tracking-[0.2em] text-[#87322A]">
                        Explore
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                </Link>
            </div>
        );
    }

    // ─── MOBILE PRODUCT CAROUSEL (Signup, Forgot, Reset, Admin) ──────────────────
    if (mode === 'mobile') {
        return (
            <div className="lg:hidden px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-2">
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
                            <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                            <img
                                src="/images/vedika-logo-dark.jpg"
                                alt="VEDIKA"
                                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/75 shadow-[0_6px_18px_rgba(25,22,20,0.18)]"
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
                                transition={{ duration: 0.4 }}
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

                    <div className="min-w-0 flex-1 flex flex-col justify-between self-stretch py-1 pr-1">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.25 }}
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
                                            className={`block h-[2.5px] rounded-full transition-all duration-300 ${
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

    // ─── DESKTOP PRODUCT CAROUSEL (Signup, Forgot, Reset, Admin) ─────────────────
    return (
        <div
            className={`relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden outline-none p-10 xl:p-14 ${
                isObsidian ? 'bg-[#0E0C0A] text-[#FAF5EE]' : 'text-[#191614]'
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
            <div
                className={`pointer-events-none absolute inset-6 border ${
                    isObsidian ? 'border-[#C69745]/22' : 'border-[#C69745]/28'
                }`}
            />

            <div className="relative z-10 flex items-center justify-between">
                <Link to="/" className="inline-flex items-center gap-3.5 w-fit group">
                    <picture>
                        <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                        <img
                            src="/images/vedika-logo-dark.jpg"
                            alt="VEDIKA Pure Ayurveda"
                            className="h-12 w-12 rounded-full object-cover ring-1 ring-[#C69745]/75 transition-transform duration-500 group-hover:scale-105"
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
                            {isObsidian ? 'Store Studio' : 'Pure Ayurveda'}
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
                                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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

                    <div className="mt-5 flex items-center justify-between gap-4">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.25 }}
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

            <div className="relative z-10">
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
            </div>
        </div>
    );
}
