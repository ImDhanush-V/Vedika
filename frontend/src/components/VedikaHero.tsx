/**
 * VedikaHero — Saffron-Lit Editorial Hero + Animated Conscious Formulations
 *
 * - Restores the signature floating saffron strand & golden dust ambient background.
 * - Mobile: Crisp full-bleed auto-cycling collection gallery (native 3:4/2:3 portrait match!).
 * - Desktop: Asymmetric open editorial split with an UNCROPPED 3:4 studio gallery pedestal
 *   frame (zero zoomed labels, zero text overlapping product labels!) + clean short selector.
 * - Conscious Formulations: Animated gold hairline + staggered reveal + gentle auto-cycling
 *   spotlight across the 5 founding pillars over the warm saffron canvas.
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
import type { Product } from '@/types/product'

const SLIDE_MS = 2800

const HERO_ORDER: VedikaStoryProduct['theme'][] = [
    'kumkumadi',
    'hair-oil',
    'saffron-pack',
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
    const [activeIndex, setActiveIndex] = useState(0)
    const [activePillar, setActivePillar] = useState(0)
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
                volume: story.volumeText,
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

    // Auto-cycle hero products smoothly on BOTH mobile and desktop
    useEffect(() => {
        if (paused || prefersReducedMotion || total <= 1) return
        const id = window.setInterval(goNext, SLIDE_MS)
        return () => window.clearInterval(id)
    }, [paused, prefersReducedMotion, total, goNext])

    // Gently cycle spotlight highlight across the 5 Conscious Formulations pillars
    useEffect(() => {
        if (prefersReducedMotion) return
        const id = window.setInterval(() => {
            setActivePillar((prev) => (prev + 1) % CONSCIOUS_PILLARS.length)
        }, 2800)
        return () => window.clearInterval(id)
    }, [prefersReducedMotion])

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

    const pad = (n: number) => String(n + 1).padStart(2, '0')

    return (
        <section
            aria-label="Vedika Ayurveda Collection"
            className="relative bg-[#FAF5EE] text-[#191614] overflow-x-clip pt-[calc(56px+env(safe-area-inset-top))] lg:pt-[64px]"
        >
            {/* ════════════════════════════════════════════════════════════════
                MOBILE HERO (Full-Bleed Portrait Gallery — Loved by Founder!)
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="lg:hidden relative w-full h-[calc(100svh-114px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[500px] max-h-[720px] overflow-hidden bg-[#191614] select-none"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
            >
                <AnimatePresence mode="sync" initial={false}>
                    <motion.div
                        key={active.id}
                        initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                            opacity: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
                            scale: { duration: 4.5, ease: 'easeOut' },
                        }}
                        className="absolute inset-0"
                    >
                        <picture className="block h-full w-full">
                            {active.webp && <source srcSet={active.webp} type="image/webp" />}
                            <img
                                src={active.image}
                                alt={active.name}
                                fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                                className="h-full w-full object-cover object-center"
                            />
                        </picture>
                    </motion.div>
                </AnimatePresence>

                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(20,17,15,0.28) 0%, rgba(20,17,15,0.02) 38%, rgba(20,17,15,0.68) 72%, rgba(20,17,15,0.92) 100%)',
                    }}
                />

                {/* Top Floating Chips */}
                <div className="relative z-10 flex items-center justify-between px-4 pt-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/32 backdrop-blur-md border border-[#E2BE74]/35 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#FAF5EE]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E2BE74]" />
                        {active.category}
                    </span>

                    <Link
                        to={active.to}
                        className="inline-flex items-center gap-1.5 rounded-full bg-black/32 backdrop-blur-md border border-white/20 px-3 py-1.5 text-[10px] font-medium tracking-[0.06em] text-[#FAF5EE] active:scale-95 transition-transform"
                    >
                        <span>{active.short}</span>
                        <span className="opacity-50">•</span>
                        <span className="text-[#E2BE74] font-semibold">{fmtPrice(active.price)}</span>
                    </Link>
                </div>

                {/* Bottom Lockup */}
                <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-5 text-[#FAF5EE]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E2BE74] mb-1.5">
                        Ancient Ayurvedic Beauty Rituals
                    </p>
                    <h1
                        className="text-[46px] leading-[0.95] font-light tracking-[0.14em] uppercase"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        VEDIKA
                    </h1>
                    <p className="mt-2 max-w-[300px] text-[13px] leading-relaxed text-[#FAF5EE]/85 font-light">
                        Pure botanical oils, saffron elixirs &amp; herbal care crafted for calm skin and luminous hair.
                    </p>

                    <div className="mt-4 flex items-center gap-2.5">
                        <Link
                            to="/collections"
                            className="group inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF5EE] shadow-[0_10px_28px_rgba(135,50,42,0.38)] active:scale-[0.98] transition-all"
                        >
                            Shop Collection
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        <a
                            href="#rituals"
                            onClick={scrollToRituals}
                            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#FAF5EE]/35 bg-white/10 backdrop-blur-md px-5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF5EE] active:scale-[0.98] transition-all"
                        >
                            Rituals
                        </a>
                    </div>

                    {/* Auto-Advancing Segmented Progress Bars */}
                    <div className="mt-4 flex items-center gap-1.5" role="tablist" aria-label="Featured rituals">
                        {slides.map((s, idx) => {
                            const current = idx === activeIndex
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={current}
                                    aria-label={`View ${s.name}`}
                                    onClick={() => setActiveIndex(idx)}
                                    className="flex-1 py-2 -my-2 focus:outline-none"
                                >
                                    <span className="block h-[2px] w-full overflow-hidden rounded-full bg-white/25">
                                        {current ? (
                                            <motion.span
                                                key={active.id}
                                                initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                                                animate={{ scaleX: 1 }}
                                                transition={{
                                                    duration: prefersReducedMotion ? 0.1 : SLIDE_MS / 1000,
                                                    ease: 'linear',
                                                }}
                                                className="block h-full w-full origin-left bg-[#E2BE74]"
                                            />
                                        ) : (
                                            <span
                                                className={`block h-full w-full ${
                                                    idx < activeIndex ? 'bg-[#E2BE74]/70' : 'bg-transparent'
                                                }`}
                                            />
                                        )}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                DESKTOP HERO (Saffron-Lit Editorial Canvas + Uncropped 3:4 Gallery)
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="hidden lg:block relative overflow-hidden"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 42%, #FAF5EE 0%, #F5ECE0 52%, #EBDBC7 100%)',
                }}
            >
                {/* Signature Saffron Strands & Golden Dust Ambient Layer */}
                <SaffronBotanicalAmbient density="normal" />

                {/* Soft Ambient Golden Glow + Ethereal Watermark */}
                <div
                    className="pointer-events-none absolute top-1/2 left-[60%] -translate-x-1/2 -translate-y-1/2 h-[640px] w-[640px] rounded-full z-[1]"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(198,151,69,0.18) 0%, rgba(245,236,224,0.08) 52%, transparent 72%)',
                        filter: 'blur(48px)',
                    }}
                    aria-hidden="true"
                />
                <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center z-[1] overflow-hidden"
                    aria-hidden="true"
                >
                    <span
                        className="font-serif tracking-[0.14em] whitespace-nowrap text-[#C69745]/[0.055] leading-none select-none"
                        style={{ fontSize: 'clamp(140px, 18vw, 290px)', fontWeight: 300 }}
                    >
                        VEDIKA
                    </span>
                </div>

                <div className="relative z-10 max-w-7xl mx-auto px-10 xl:px-14 py-10 xl:py-14 min-h-[calc(88svh-64px)] max-h-[780px] grid lg:grid-cols-12 gap-10 xl:gap-14 items-center">
                    {/* Left Editorial Typography & Crisp Short Product Index */}
                    <div className="lg:col-span-6 flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="h-px w-10 bg-[#C69745]" />
                            <span className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#87322A]">
                                Ayurvedic Skin &amp; Hair Care
                            </span>
                        </div>

                        <h1
                            className="text-[68px] xl:text-[84px] font-light leading-[0.94] tracking-[0.14em] uppercase text-[#191614]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            VEDIKA
                        </h1>

                        <p
                            className="mt-3 text-2xl italic font-light text-[#6A5B4E]"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            Ancient Ayurvedic beauty rituals
                        </p>

                        <p className="mt-5 max-w-[440px] text-[15px] leading-relaxed text-[#3F352D]/85 font-light">
                            Small-batch botanical oils, Kashmiri saffron elixirs, and gentle herbal cleansers crafted to calm your skin and restore lasting natural radiance.
                        </p>

                        <div className="mt-8 flex items-center gap-4">
                            <Link
                                to="/collections"
                                className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#87322A] hover:bg-[#72251F] px-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF5EE] shadow-[0_12px_30px_rgba(135,50,42,0.24)] hover:shadow-[0_16px_36px_rgba(135,50,42,0.32)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
                            >
                                Shop Collection
                                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                            </Link>
                            <a
                                href="#rituals"
                                onClick={scrollToRituals}
                                className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-[#C69745]/55 bg-[#FAF5EE]/60 backdrop-blur-sm hover:border-[#87322A] px-7 text-xs font-medium uppercase tracking-[0.16em] text-[#191614] hover:text-[#87322A] transition-colors"
                            >
                                Explore Rituals
                            </a>
                        </div>

                        {/* Crisp Single-Line Product Switcher */}
                        <div
                            className="mt-10 pt-6 border-t border-[#C69745]/28"
                            onMouseEnter={() => setPaused(true)}
                            onMouseLeave={() => setPaused(false)}
                        >
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
                                {slides.map((s, idx) => {
                                    const isCurrent = idx === activeIndex
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => setActiveIndex(idx)}
                                            className={`group inline-flex items-center gap-1.5 text-[11px] tracking-[0.12em] uppercase whitespace-nowrap transition-colors ${
                                                isCurrent
                                                    ? 'text-[#87322A] font-semibold'
                                                    : 'text-[#8C7B6B] hover:text-[#191614]'
                                            }`}
                                        >
                                            <span
                                                className={`font-serif text-[13px] ${
                                                    isCurrent ? 'text-[#C69745]' : 'opacity-55'
                                                }`}
                                            >
                                                {pad(idx)}
                                            </span>
                                            <span className="relative">
                                                {s.short}
                                                <span
                                                    className={`absolute -bottom-0.5 left-0 h-px bg-[#C69745] transition-all duration-300 ${
                                                        isCurrent ? 'w-full' : 'w-0 group-hover:w-full'
                                                    }`}
                                                />
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Right Uncropped 3:4 Studio Gallery Pedestal (ZERO text over bottle!) */}
                    <div className="lg:col-span-6 flex flex-col items-center justify-center">
                        <div className="w-full max-w-[400px] xl:max-w-[430px]">
                            <Link
                                to={active.to}
                                className="group relative block aspect-[3/4] w-full rounded-[28px] overflow-hidden border border-[#C69745]/35 bg-[#EFE4D3] shadow-[0_28px_70px_-20px_rgba(92,50,20,0.32)]"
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
                                            {active.webp && <source srcSet={active.webp} type="image/webp" />}
                                            <img
                                                src={active.image}
                                                alt={active.name}
                                                fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                                                className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                                            />
                                        </picture>
                                    </motion.div>
                                </AnimatePresence>

                                {/* Delicate inner hairline accent — NO heavy overlay, NO text on bottle! */}
                                <div className="pointer-events-none absolute inset-3 rounded-[20px] border border-[#FAF5EE]/30" />
                            </Link>

                            {/* Clean Caption, Live Price & Controls BELOW the photo frame */}
                            <div
                                className="mt-4 flex items-center justify-between gap-4"
                                onMouseEnter={() => setPaused(true)}
                                onMouseLeave={() => setPaused(false)}
                            >
                                <AnimatePresence mode="wait" initial={false}>
                                    <motion.div
                                        key={active.id}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        transition={{ duration: 0.3 }}
                                        className="min-w-0"
                                    >
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A6E26]">
                                            {pad(activeIndex)} / {pad(total - 1)} • {active.category}
                                        </p>
                                        <div className="mt-0.5 flex items-baseline gap-2.5">
                                            <Link
                                                to={active.to}
                                                className="text-[22px] font-medium text-[#191614] hover:text-[#87322A] transition-colors truncate"
                                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                            >
                                                {active.short}
                                            </Link>
                                            <span className="text-sm font-semibold text-[#87322A]">
                                                {fmtPrice(active.price)}
                                            </span>
                                        </div>
                                    </motion.div>
                                </AnimatePresence>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={goPrev}
                                        aria-label="Previous product"
                                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C69745]/45 bg-[#FAF5EE]/80 text-[#191614] hover:border-[#87322A] hover:text-[#87322A] transition-all active:scale-95"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={goNext}
                                        aria-label="Next product"
                                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C69745]/45 bg-[#FAF5EE]/80 text-[#191614] hover:border-[#87322A] hover:text-[#87322A] transition-all active:scale-95"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Animated Gold Progress Bar */}
                            <div className="mt-3 flex items-center gap-1.5">
                                {slides.map((s, idx) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        aria-label={`Jump to ${s.name}`}
                                        className="flex-1 py-1.5 -my-1.5 focus:outline-none"
                                    >
                                        <span className="block h-[2px] w-full overflow-hidden rounded-full bg-[#C69745]/25">
                                            {idx === activeIndex ? (
                                                <motion.span
                                                    key={`${active.id}-${paused ? 'p' : 'r'}`}
                                                    initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                                                    animate={{ scaleX: 1 }}
                                                    transition={{
                                                        duration: paused || prefersReducedMotion ? 0.15 : SLIDE_MS / 1000,
                                                        ease: 'linear',
                                                    }}
                                                    className="block h-full w-full origin-left bg-[#87322A]"
                                                />
                                            ) : (
                                                <span
                                                    className={`block h-full w-full ${
                                                        idx < activeIndex ? 'bg-[#C69745]/75' : 'bg-transparent'
                                                    }`}
                                                />
                                            )}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                CONSCIOUS FORMULATIONS — Saffron-Lit & Gently Animated
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="relative border-y border-[#C69745]/28 py-14 sm:py-18 lg:py-22 overflow-hidden"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 0%, #FAF2E4 0%, #F5ECE0 52%, #EFE2CE 100%)',
                }}
            >
                {/* Signature Floating Saffron Strands & Golden Dust */}
                <SaffronBotanicalAmbient density="subtle" />

                {/* Warm Saffron Glow */}
                <div
                    className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[260px] z-[1]"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 0%, rgba(198,151,69,0.24) 0%, rgba(212,160,23,0.10) 50%, transparent 76%)',
                        filter: 'blur(36px)',
                    }}
                    aria-hidden="true"
                />

                <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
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
                        <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            className="mx-auto mt-3.5 h-px w-16 origin-center bg-gradient-to-r from-transparent via-[#C69745] to-transparent"
                        />
                    </motion.div>

                    {/* Desktop Animated Gold Connecting Rail */}
                    <div className="relative">
                        <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
                            className="hidden lg:block pointer-events-none absolute top-[46px] left-[10%] right-[10%] h-px origin-left bg-gradient-to-r from-[#C69745]/20 via-[#C69745]/55 to-[#C69745]/20"
                            aria-hidden="true"
                        />

                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
                            {CONSCIOUS_PILLARS.map((pillar, idx) => {
                                const Icon = pillar.icon
                                const isLastOdd = idx === CONSCIOUS_PILLARS.length - 1
                                const isSpotlit = idx === activePillar
                                return (
                                    <motion.div
                                        key={pillar.id}
                                        initial={{ opacity: 0, y: 18 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{
                                            duration: 0.55,
                                            delay: prefersReducedMotion ? 0 : idx * 0.08,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                        onMouseEnter={() => setActivePillar(idx)}
                                        className={`group relative flex flex-col items-center text-center px-4 py-5 sm:py-6 rounded-2xl border backdrop-blur-sm transition-all duration-500 ${
                                            isSpotlit
                                                ? 'border-[#C69745]/70 bg-[#FAF5EE]/95 shadow-[0_14px_34px_-12px_rgba(135,50,42,0.18)] -translate-y-1'
                                                : 'border-[#C69745]/24 bg-[#FAF5EE]/68 hover:border-[#C69745]/55 hover:-translate-y-0.5'
                                        } ${
                                            isLastOdd
                                                ? 'col-span-2 lg:col-span-1 max-w-[260px] mx-auto w-full lg:max-w-none'
                                                : ''
                                        }`}
                                    >
                                        {/* Medallion with gentle breathing ring when spotlit */}
                                        <motion.div
                                            animate={
                                                prefersReducedMotion
                                                    ? undefined
                                                    : isSpotlit
                                                    ? { y: [0, -3, 0], scale: 1.07 }
                                                    : { y: 0, scale: 1 }
                                            }
                                            transition={
                                                isSpotlit
                                                    ? { y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.35 } }
                                                    : { duration: 0.35 }
                                            }
                                            className={`relative z-10 mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-500 ${
                                                isSpotlit
                                                    ? 'border-[#C69745] bg-[#87322A] text-[#FAF5EE] shadow-[0_8px_22px_rgba(135,50,42,0.28)]'
                                                    : 'border-[#C69745]/50 bg-[#FAF5EE] text-[#87322A] shadow-sm'
                                            }`}
                                        >
                                            <Icon className="h-[19px] w-[19px] stroke-[1.6]" />
                                        </motion.div>

                                        <h3
                                            className="text-[19px] sm:text-[21px] font-medium leading-snug text-[#191614]"
                                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                        >
                                            {pillar.title}
                                        </h3>
                                        <p className="mt-1.5 text-[12px] leading-relaxed text-[#6A5B4E] font-light max-w-[190px]">
                                            {pillar.note}
                                        </p>

                                        {/* Subtle gold accent underline on active pillar */}
                                        <span
                                            className={`mt-3 h-px rounded-full bg-[#C69745] transition-all duration-500 ${
                                                isSpotlit ? 'w-10 opacity-100' : 'w-0 opacity-0'
                                            }`}
                                        />
                                    </motion.div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
