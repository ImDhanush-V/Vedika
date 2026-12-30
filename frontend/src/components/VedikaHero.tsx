/**
 * VedikaHero — Flagship Editorial Hero + Hover-Illuminated Conscious Formulations
 *
 * - Iconic bottle-label "Vedika" wordmark (Playfair Display + golden leaf on "i").
 * - Mobile: Crisp full-bleed auto-cycling portrait showcase (2.8s).
 * - Desktop: Centered 5-product panoramic gallery stage over floating saffron strands —
 *   all 5 rituals visible simultaneously, spotlighting each cleanly every 2.8s!
 * - Conscious Formulations: Calm at rest; illuminates warmly on hover/focus only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
    ArrowRight,
    Award,
    ChevronLeft,
    ChevronRight,
    Leaf,
    MapPin,
    Sparkles,
    Sprout,
} from 'lucide-react'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { VedikaWordmark } from '@/components/ui/VedikaWordmark'
import type { Product } from '@/types/product'

const SLIDE_MS = 2800

const HERO_ORDER: VedikaStoryProduct['theme'][] = [
    'hair-oil',
    'saffron-pack',
    'kumkumadi',
    'hair-cleanser',
    'aloe-gel',
]

const SHORT_LABELS: Record<VedikaStoryProduct['theme'], string> = {
    kumkumadi: 'Kumkumadi Oil',
    'hair-oil': 'Hair Oil',
    'saffron-pack': 'Saffron Pack',
    'hair-cleanser': 'Hair Cleanser',
    'aloe-gel': 'Aloe Gel',
}

const CONSCIOUS_PILLARS = [
    {
        id: 'ayurvedic',
        title: 'Ayurvedic Inspiration',
        note: 'Rooted in classical Vedic wisdom.',
        icon: Leaf,
    },
    {
        id: 'quality',
        title: 'Quality First',
        note: 'Small-batch, carefully curated actives.',
        icon: Award,
    },
    {
        id: 'simple',
        title: 'Simple Self-Care',
        note: 'Unhurried rituals made for daily life.',
        icon: Sparkles,
    },
    {
        id: 'nature',
        title: 'Nature Inspired',
        note: 'Pure botanical oils, herbs & saffron.',
        icon: Sprout,
    },
    {
        id: 'india',
        title: 'Made in India',
        note: 'Crafted with pride & honest sourcing.',
        icon: MapPin,
    },
]

const toLocalWebp = (src?: string) =>
    src && src.startsWith('/images/')
        ? src.replace(/\.(jpe?g|png)$/i, '.webp')
        : undefined

const fmtPrice = (price: number) =>
    `₹${Math.round(Number(price || 0)).toLocaleString('en-IN')}`

/* ─── Signature Floating Saffron Strands & Golden Dust Canvas ─── */
function SaffronBotanicalAmbient({ density = 'normal' }: { density?: 'normal' | 'subtle' }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const c = canvasRef.current
        if (!c) return
        const ctx = c.getContext('2d')
        if (!ctx) return

        let rafId = 0
        let W = 0
        let H = 0

        const resize = () => {
            W = c.width = c.offsetWidth
            H = c.height = c.offsetHeight
        }
        resize()
        window.addEventListener('resize', resize)

        interface Particle {
            type: 'strand' | 'glow'
            x: number
            y: number
            len: number
            curve: number
            angle: number
            speedY: number
            speedX: number
            rotSpeed: number
            opacity: number
            radius: number
        }

        const isPhone = window.innerWidth < 768
        const base = density === 'subtle' ? (isPhone ? 12 : 22) : (isPhone ? 18 : 34)

        const particles: Particle[] = Array.from({ length: base }, (_, i) => ({
            type: i % 3 === 0 ? 'strand' : 'glow',
            x: Math.random() * (W || 1200),
            y: Math.random() * (H || 800),
            len: Math.random() * 18 + 11,
            curve: (Math.random() - 0.5) * 12,
            angle: Math.random() * Math.PI * 2,
            speedY: -(Math.random() * 0.34 + 0.08),
            speedX: (Math.random() - 0.5) * 0.2,
            rotSpeed: (Math.random() - 0.5) * 0.011,
            opacity: density === 'subtle'
                ? Math.random() * 0.32 + 0.14
                : Math.random() * 0.44 + 0.16,
            radius: Math.random() * 1.6 + 0.7,
        }))

        const draw = () => {
            rafId = requestAnimationFrame(draw)
            ctx.clearRect(0, 0, W, H)

            for (const p of particles) {
                if (p.type === 'strand') {
                    ctx.save()
                    ctx.translate(p.x, p.y)
                    ctx.rotate(p.angle)
                    ctx.beginPath()
                    ctx.moveTo(0, 0)
                    ctx.quadraticCurveTo(p.curve, p.len * 0.5, p.curve * 0.4, p.len)
                    ctx.strokeStyle = `rgba(180, 50, 30, ${p.opacity})`
                    ctx.lineWidth = 1.4
                    ctx.lineCap = 'round'
                    ctx.stroke()
                    ctx.restore()
                } else {
                    ctx.beginPath()
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
                    ctx.fillStyle = `rgba(198, 151, 69, ${p.opacity * 0.65})`
                    ctx.fill()
                }

                p.y += p.speedY
                p.x += p.speedX
                p.angle += p.rotSpeed

                if (p.y < -30) {
                    p.y = H + 20
                    p.x = Math.random() * W
                }
                if (p.x < -20) p.x = W + 10
                if (p.x > W + 20) p.x = -10
            }
        }
        draw()

        return () => {
            cancelAnimationFrame(rafId)
            window.removeEventListener('resize', resize)
        }
    }, [density])

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
            style={{ mixBlendMode: 'multiply' }}
            aria-hidden="true"
        />
    )
}

export const VedikaHero: React.FC = () => {
    const prefersReducedMotion = useReducedMotion()
    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts)
    // Start centered on Kumkumadi Oil (index 2)
    const [activeIndex, setActiveIndex] = useState(2)
    const [paused, setPaused] = useState(false)
    const touchStartX = useRef<number | null>(null)

    useEffect(() => {
        let alive = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 30_000)
            .then((data) => {
                if (!alive) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setCatalog(list)
            })
            .catch(() => {})
        return () => {
            alive = false
        }
    }, [])

    const slides = useMemo(() => {
        return HERO_ORDER.map((theme) => {
            const story = vedikaProducts.find((v) => v.theme === theme)!
            const live = catalog.find(
                (p) =>
                    (p as Partial<VedikaStoryProduct>).theme === theme ||
                    (p as Partial<{ legacyId?: number }>).legacyId === story.id
            )
            const id = live?._id || live?.id || story.id
            const image = live?.image || story.image
            return {
                id: String(id),
                theme,
                category: live?.category || story.category,
                name: live?.name || story.name,
                short: SHORT_LABELS[theme],
                price: Number(live?.price ?? story.price),
                image,
                webp: toLocalWebp(image),
                to: `/product/${id}`,
            }
        })
    }, [catalog])

    const total = slides.length
    const active = slides[activeIndex % total]

    const goNext = useCallback(() => {
        setActiveIndex((prev) => (prev + 1) % total)
    }, [total])

    const goPrev = useCallback(() => {
        setActiveIndex((prev) => (prev - 1 + total) % total)
    }, [total])

    useEffect(() => {
        if (paused || prefersReducedMotion || total <= 1) return
        const id = window.setInterval(goNext, SLIDE_MS)
        return () => window.clearInterval(id)
    }, [paused, prefersReducedMotion, total, goNext])

    const scrollToRituals = (e: React.MouseEvent) => {
        const el = document.getElementById('rituals')
        if (el) {
            e.preventDefault()
            el.scrollIntoView({ behavior: 'smooth' })
        }
    }

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0]?.clientX ?? null
    }

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current === null) return
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
        if (Math.abs(dx) > 36) {
            if (dx < 0) goNext()
            else goPrev()
        }
        touchStartX.current = null
    }

    // Circular relative offset (-2, -1, 0, +1, +2) for the desktop panoramic fan
    const getOffset = (idx: number) => {
        let diff = idx - activeIndex
        if (diff > Math.floor(total / 2)) diff -= total
        if (diff < -Math.floor(total / 2)) diff += total
        return diff
    }

    return (
        <section
            aria-label="Vedika Ayurveda Collection"
            className="relative bg-[#FAF5EE] text-[#191614] overflow-x-clip pt-[calc(56px+env(safe-area-inset-top))] lg:pt-[64px]"
        >
            {/* ════════════════════════════════════════════════════════════════
                MOBILE HERO (Sunlit Peeking-Card Flagship Carousel — Zero Fog!)
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="lg:hidden relative overflow-hidden pt-5 pb-6 select-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 38%, #FAF5EE 0%, #F4EADB 55%, #E8D5BC 100%)',
                }}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
            >
                <SaffronBotanicalAmbient density="subtle" />

                {/* Airy Brand Header */}
                <div className="relative z-10 px-5 text-center">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.32em] text-[#87322A]">
                        Pure Ayurveda &nbsp;•&nbsp; Made in India
                    </p>
                    <div className="mt-1.5">
                        <VedikaWordmark as="h1" className="text-[48px]" />
                    </div>
                    <p
                        className="mt-1 text-[16px] italic font-light text-[#5F5043]"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Ancient Ayurvedic wisdom. Modern daily rituals.
                    </p>
                </div>

                {/* Peeking 3:4 Editorial Card Stage (Active Center + Neighbor Peeks) */}
                <div className="relative z-10 mt-4 flex items-center justify-center h-[320px] sm:h-[360px] w-full overflow-hidden">
                    {slides.map((s, idx) => {
                        const offset = getOffset(idx)
                        const abs = Math.abs(offset)
                        if (abs > 1) return null
                        const isCenter = offset === 0

                        const xShift = offset * 218
                        const scale = isCenter ? 1 : 0.84
                        const opacity = isCenter ? 1 : 0.65
                        const zIndex = isCenter ? 20 : 10
                        const yShift = isCenter ? 0 : 10

                        const card = (
                            <div
                                className={`relative aspect-[3/4] w-[224px] sm:w-[248px] rounded-[24px] overflow-hidden border bg-[#EFE4D3] transition-shadow duration-300 ${
                                    isCenter
                                        ? 'border-[#C69745]/75 shadow-[0_22px_50px_-16px_rgba(92,50,20,0.34)] ring-1 ring-[#E2BE74]/40'
                                        : 'border-[#C69745]/30 shadow-[0_12px_28px_-14px_rgba(70,40,18,0.2)]'
                                }`}
                            >
                                <picture className="block h-full w-full">
                                    {s.webp && <source srcSet={s.webp} type="image/webp" />}
                                    <img
                                        src={s.image}
                                        alt={s.name}
                                        fetchPriority={isCenter ? 'high' : 'auto'}
                                        className="h-full w-full object-cover object-center"
                                    />
                                </picture>
                            </div>
                        )

                        return (
                            <motion.div
                                key={s.id}
                                initial={false}
                                animate={{ x: xShift, y: yShift, scale, opacity }}
                                transition={{
                                    duration: prefersReducedMotion ? 0.1 : 0.5,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                style={{ zIndex }}
                                className="absolute"
                            >
                                {isCenter ? (
                                    <Link to={s.to} className="block active:scale-[0.98] transition-transform">
                                        {card}
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        aria-label={`View ${s.name}`}
                                        className="block focus:outline-none"
                                    >
                                        {card}
                                    </button>
                                )}
                            </motion.div>
                        )
                    })}
                </div>

                {/* Open Ivory Caption, Progress Dots & Crisp Actions */}
                <div className="relative z-10 mt-3.5 px-5 flex flex-col items-center text-center">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={active.id}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.22 }}
                            className="flex items-baseline gap-2"
                        >
                            <Link
                                to={active.to}
                                className="text-[22px] font-medium text-[#191614]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {active.short}
                            </Link>
                            <span className="h-3 w-px bg-[#C69745]/50 self-center" />
                            <span className="text-sm font-semibold text-[#87322A]">
                                {fmtPrice(active.price)}
                            </span>
                        </motion.div>
                    </AnimatePresence>

                    {/* Auto-Advancing Progress Dots */}
                    <div className="mt-2.5 flex items-center gap-1.5" role="tablist" aria-label="Featured rituals">
                        {slides.map((s, idx) => (
                            <button
                                key={s.id}
                                type="button"
                                role="tab"
                                aria-selected={idx === activeIndex}
                                aria-label={`View ${s.name}`}
                                onClick={() => setActiveIndex(idx)}
                                className="py-1.5 focus:outline-none"
                            >
                                <span
                                    className={`block h-[2.5px] rounded-full transition-all duration-300 ${
                                        idx === activeIndex
                                            ? 'w-6 bg-[#87322A]'
                                            : 'w-2 bg-[#C69745]/45'
                                    }`}
                                />
                            </button>
                        ))}
                    </div>

                    {/* Clean Thumb-First Actions */}
                    <div className="mt-3.5 flex w-full max-w-[340px] items-center gap-2.5">
                        <Link
                            to="/collections"
                            className="group inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] px-5 text-xs font-semibold uppercase tracking-[0.15em] text-[#FAF5EE] shadow-[0_10px_24px_rgba(135,50,42,0.26)] active:scale-[0.98] transition-all"
                        >
                            Shop Collection
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        <a
                            href="#rituals"
                            onClick={scrollToRituals}
                            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#C69745]/55 bg-[#FAF5EE]/80 px-5 text-xs font-medium uppercase tracking-[0.14em] text-[#191614] active:scale-[0.98] transition-all"
                        >
                            Rituals
                        </a>
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                DESKTOP HERO (Centered 5-Product Flagship Gallery + Saffron Canvas)
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="hidden lg:block relative overflow-hidden"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 35%, #FAF5EE 0%, #F4EADB 54%, #E8D5BC 100%)',
                }}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
            >
                <SaffronBotanicalAmbient density="normal" />

                {/* Subtle Golden Center Glow */}
                <div
                    className="pointer-events-none absolute top-[54%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-[540px] w-[780px] rounded-full z-[1]"
                    style={{
                        background:
                            'radial-gradient(ellipse, rgba(198,151,69,0.22) 0%, rgba(245,236,224,0.06) 58%, transparent 78%)',
                        filter: 'blur(42px)',
                    }}
                    aria-hidden="true"
                />

                <div className="relative z-10 max-w-[1380px] mx-auto px-10 pt-10 pb-12 xl:pt-12 xl:pb-14 flex flex-col items-center text-center">
                    {/* Centered Signature Wordmark Header */}
                    <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#87322A]">
                        Pure Ayurveda &nbsp;•&nbsp; Made in India
                    </p>
                    <div className="mt-2.5">
                        <VedikaWordmark as="h1" className="text-[70px] xl:text-[82px]" />
                    </div>
                    <p
                        className="mt-2 text-xl italic font-light text-[#5F5043]"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Ancient Ayurvedic wisdom. Modern daily rituals.
                    </p>

                    {/* 5-Product Panoramic Collection Arc — Every Product Uncropped & Crisp */}
                    <div className="relative mt-8 w-full flex items-center justify-center h-[360px] xl:h-[400px]">
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous ritual"
                            className="absolute left-2 xl:left-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[#C69745]/50 bg-[#FAF5EE]/90 backdrop-blur-sm text-[#191614] shadow-md hover:border-[#87322A] hover:text-[#87322A] transition-all active:scale-95"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>

                        <div className="relative w-full max-w-[1160px] h-full flex items-center justify-center">
                            {slides.map((s, idx) => {
                                const offset = getOffset(idx)
                                const abs = Math.abs(offset)
                                const isCenter = offset === 0

                                // Graceful horizontal spread & subtle depth
                                const translateX = offset * 205
                                const scale = isCenter ? 1.04 : abs === 1 ? 0.86 : 0.72
                                const opacity = isCenter ? 1 : abs === 1 ? 0.86 : 0.56
                                const zIndex = isCenter ? 20 : abs === 1 ? 10 : 5
                                const yShift = isCenter ? -6 : abs === 1 ? 12 : 28

                                const cardBody = (
                                    <div
                                        className={`relative aspect-[3/4] w-[240px] xl:w-[262px] rounded-[24px] overflow-hidden border bg-[#EFE4D3] transition-all duration-500 ${
                                            isCenter
                                                ? 'border-[#C69745]/75 shadow-[0_28px_64px_-18px_rgba(92,50,20,0.36)] ring-1 ring-[#E2BE74]/45'
                                                : 'border-[#C69745]/30 shadow-[0_14px_34px_-14px_rgba(70,40,18,0.22)] hover:border-[#C69745]/60'
                                        }`}
                                    >
                                        <picture className="block h-full w-full">
                                            {s.webp && <source srcSet={s.webp} type="image/webp" />}
                                            <img
                                                src={s.image}
                                                alt={s.name}
                                                fetchPriority={isCenter ? 'high' : 'auto'}
                                                className="h-full w-full object-cover object-center"
                                            />
                                        </picture>
                                    </div>
                                )

                                return (
                                    <motion.div
                                        key={s.id}
                                        animate={{
                                            x: translateX,
                                            y: yShift,
                                            scale,
                                            opacity,
                                        }}
                                        transition={{
                                            duration: prefersReducedMotion ? 0.1 : 0.65,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                        style={{ zIndex }}
                                        className="absolute"
                                    >
                                        {isCenter ? (
                                            <Link to={s.to} className="block group focus:outline-none">
                                                {cardBody}
                                            </Link>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setActiveIndex(idx)}
                                                aria-label={`Spotlight ${s.name}`}
                                                className="block cursor-pointer focus:outline-none"
                                            >
                                                {cardBody}
                                            </button>
                                        )}
                                    </motion.div>
                                )
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next ritual"
                            className="absolute right-2 xl:right-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[#C69745]/50 bg-[#FAF5EE]/90 backdrop-blur-sm text-[#191614] shadow-md hover:border-[#87322A] hover:text-[#87322A] transition-all active:scale-95"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Centered Active Product Info & Primary Actions */}
                    <div className="mt-7 flex flex-col items-center gap-4">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.25 }}
                                className="flex items-baseline gap-3"
                            >
                                <Link
                                    to={active.to}
                                    className="text-[26px] font-medium text-[#191614] hover:text-[#87322A] transition-colors"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    {active.short}
                                </Link>
                                <span className="h-3.5 w-px bg-[#C69745]/50 self-center" />
                                <span className="text-sm font-semibold text-[#87322A]">
                                    {fmtPrice(active.price)}
                                </span>
                                <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A6118]">
                                    {active.category}
                                </span>
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex items-center gap-3.5">
                            <Link
                                to="/collections"
                                className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] px-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF5EE] shadow-[0_12px_28px_rgba(135,50,42,0.24)] hover:shadow-[0_16px_34px_rgba(135,50,42,0.32)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
                            >
                                Shop Collection
                                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                            </Link>
                            <a
                                href="#rituals"
                                onClick={scrollToRituals}
                                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#C69745]/55 bg-[#FAF5EE]/75 backdrop-blur-sm hover:border-[#87322A] px-7 text-xs font-medium uppercase tracking-[0.16em] text-[#191614] hover:text-[#87322A] transition-colors"
                            >
                                Find Your Ritual
                            </a>
                        </div>

                        {/* Subtle Minimal Progress Dots */}
                        <div className="mt-1 flex items-center gap-2">
                            {slides.map((s, idx) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setActiveIndex(idx)}
                                    aria-label={`View ${s.name}`}
                                    className="py-1.5 focus:outline-none"
                                >
                                    <span
                                        className={`block h-[2.5px] rounded-full transition-all duration-300 ${
                                            idx === activeIndex
                                                ? 'w-7 bg-[#87322A]'
                                                : 'w-2 bg-[#C69745]/45 hover:bg-[#C69745]'
                                        }`}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                CONSCIOUS FORMULATIONS — Calm at Rest, Illuminates on Hover!
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="relative border-y border-[#C69745]/28 py-14 sm:py-18 lg:py-20 overflow-hidden"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 0%, #FAF2E4 0%, #F5ECE0 52%, #EFE2CE 100%)',
                }}
            >
                <SaffronBotanicalAmbient density="subtle" />

                <div
                    className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[240px] z-[1]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 0%, rgba(198,151,69,0.22) 0%, rgba(212,160,23,0.08) 50%, transparent 76%)',
                        filter: 'blur(36px)',
                    }}
                    aria-hidden="true"
                />

                <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
                    <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        className="text-center mb-9 sm:mb-12"
                    >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#87322A]">
                            Our Core Foundation
                        </p>
                        <h2
                            className="mt-2 text-3xl sm:text-4xl lg:text-[44px] font-light tracking-tight text-[#191614]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            Conscious Formulations
                        </h2>
                        <div className="mx-auto mt-3.5 h-px w-16 bg-gradient-to-r from-transparent via-[#C69745] to-transparent" />
                    </motion.div>

                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
                        {CONSCIOUS_PILLARS.map((pillar, idx) => {
                            const Icon = pillar.icon
                            const isLastOdd = idx === CONSCIOUS_PILLARS.length - 1
                            return (
                                <motion.div
                                    key={pillar.id}
                                    initial={{ opacity: 0, y: 16 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{
                                        duration: 0.5,
                                        delay: prefersReducedMotion ? 0 : idx * 0.06,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    tabIndex={0}
                                    className={`group relative flex flex-col items-center text-center px-4 py-5 sm:py-6 rounded-2xl border border-[#C69745]/24 bg-[#FAF5EE]/72 backdrop-blur-sm transition-all duration-300 cursor-default focus:outline-none hover:border-[#C69745]/80 hover:bg-[#FAF5EE] hover:-translate-y-1 hover:shadow-[0_14px_34px_-10px_rgba(198,151,69,0.34)] focus-visible:border-[#C69745]/80 focus-visible:bg-[#FAF5EE] focus-visible:shadow-[0_14px_34px_-10px_rgba(198,151,69,0.34)] ${
                                        isLastOdd
                                            ? 'col-span-2 lg:col-span-1 max-w-[260px] mx-auto w-full lg:max-w-none'
                                            : ''
                                    }`}
                                >
                                    <div className="relative z-10 mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border border-[#C69745]/45 bg-[#FAF5EE] text-[#87322A] shadow-sm transition-all duration-300 group-hover:border-[#C69745] group-hover:bg-[#87322A] group-hover:text-[#FAF5EE] group-hover:scale-105 group-hover:shadow-[0_8px_22px_rgba(135,50,42,0.28)] group-focus-visible:bg-[#87322A] group-focus-visible:text-[#FAF5EE]">
                                        <Icon className="h-[19px] w-[19px] stroke-[1.6]" />
                                    </div>

                                    <h3
                                        className="text-[19px] sm:text-[21px] font-medium leading-snug text-[#191614] transition-colors duration-300 group-hover:text-[#87322A]"
                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                    >
                                        {pillar.title}
                                    </h3>
                                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#6A5B4E] font-light max-w-[190px]">
                                        {pillar.note}
                                    </p>

                                    <span className="mt-3 h-px w-0 rounded-full bg-[#C69745] opacity-0 transition-all duration-300 group-hover:w-10 group-hover:opacity-100 group-focus-visible:w-10 group-focus-visible:opacity-100" />
                                </motion.div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </section>
    )
}
