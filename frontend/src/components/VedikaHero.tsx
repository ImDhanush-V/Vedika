/**
 * VedikaHero — Interactive Atmospheric Flagship Product Stage & Ritual Builder
 *
 * Inspired by luxury interactive product stages:
 * - Rich product-matched moody atmospheric backdrop that crossfades per formulation.
 * - Giant ethereal watermark word + parallax saffron strands behind the center bottle.
 * - 3-column desktop stage: editorial story (left), draggable 3:4 bottle (center),
 *   and real "Build Your Ritual" customizer with live DB pairings & Add-to-Bag (right).
 * - Bottom circular 5-product thumbnail dock with arrow buttons & hairline counter.
 * - Extraordinary mobile-first stacked layout with swipeable stage & thumb controls.
 * - All prices, names, stock & pairings pull live from `${API_URL}/products`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
    Award,
    Check,
    ChevronLeft,
    ChevronRight,
    Leaf,
    MapPin,
    Minus,
    Plus,
    ShoppingBag,
    Sparkles,
    Sprout,
} from 'lucide-react'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import { useCart } from '@/context/CartContext'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { VedikaWordmark } from '@/components/ui/VedikaWordmark'
import type { Product } from '@/types/product'

const HERO_ORDER: VedikaStoryProduct['theme'][] = [
    'hair-oil',
    'saffron-pack',
    'kumkumadi',
    'hair-cleanser',
    'aloe-gel',
]

interface ThemeMeta {
    short: string
    watermark: string
    tagline: string
    description: string
    notes: string[]
    pairThemes: VedikaStoryProduct['theme'][]
    bg: string
    glow: string
    accent: string
}

const THEME_META: Record<VedikaStoryProduct['theme'], ThemeMeta> = {
    'hair-oil': {
        short: 'Hair Oil',
        watermark: 'ROOTS',
        tagline: 'WARM. POTENT. TIMELESS.',
        description:
            'Cold-pressed sesame and coconut oils slow-infused with Bhringraj & Amla to strengthen roots and restore natural shine.',
        notes: ['BHRINGRAJ', 'AMLA', 'SESAME OIL'],
        pairThemes: ['hair-cleanser', 'aloe-gel'],
        bg: 'radial-gradient(ellipse at 50% 42%, #3D2E1D 0%, #241A10 52%, #140F0A 100%)',
        glow: 'rgba(218, 174, 88, 0.24)',
        accent: '#E8C574',
    },
    'saffron-pack': {
        short: 'Saffron Pack',
        watermark: 'UBTAN',
        tagline: 'EARTHY. PURE. LUMINOUS.',
        description:
            'Wild saffron threads, sandalwood, and cooling clays blended into a traditional ubtan that refines texture and brightens skin.',
        notes: ['SAFFRON', 'SANDALWOOD', 'MULTANI MITTI'],
        pairThemes: ['aloe-gel', 'kumkumadi'],
        bg: 'radial-gradient(ellipse at 50% 42%, #44281D 0%, #28160F 52%, #150C08 100%)',
        glow: 'rgba(224, 152, 92, 0.22)',
        accent: '#F0C78B',
    },
    kumkumadi: {
        short: 'Kumkumadi Oil',
        watermark: 'GLOW',
        tagline: 'GOLDEN. RICH. RADIANT.',
        description:
            'Handpicked Kashmiri saffron, red sandalwood, and 26 classical botanicals distilled into our signature evening brightening elixir.',
        notes: ['KASHMIRI SAFFRON', 'SANDALWOOD', 'BLUE LOTUS'],
        pairThemes: ['aloe-gel', 'saffron-pack'],
        bg: 'radial-gradient(ellipse at 50% 42%, #3E211E 0%, #241311 52%, #130B0A 100%)',
        glow: 'rgba(228, 172, 96, 0.25)',
        accent: '#E8C574',
    },
    'hair-cleanser': {
        short: 'Hair Cleanser',
        watermark: 'PURE',
        tagline: 'HERBAL. GENTLE. SILKY.',
        description:
            'Naturally saponifying Reetha and Shikakai balanced with fresh Amla to cleanse gently while leaving hair soft and full.',
        notes: ['REETHA', 'SHIKAKAI', 'AMLA'],
        pairThemes: ['hair-oil', 'aloe-gel'],
        bg: 'radial-gradient(ellipse at 50% 42%, #223123 0%, #141E15 52%, #0C120D 100%)',
        glow: 'rgba(176, 206, 146, 0.18)',
        accent: '#E2BE74',
    },
    'aloe-gel': {
        short: 'Aloe Gel',
        watermark: 'CALM',
        tagline: 'COOLING. DEWY. SERENE.',
        description:
            'Fresh inner-fillet aloe vera infused with golden saffron strands for weightless hydration that calms and refreshes skin.',
        notes: ['ALOE VERA', 'SAFFRON', 'VITAMIN E'],
        pairThemes: ['kumkumadi', 'saffron-pack'],
        bg: 'radial-gradient(ellipse at 50% 42%, #243326 0%, #151F17 52%, #0C120D 100%)',
        glow: 'rgba(182, 212, 152, 0.19)',
        accent: '#E2BE74',
    },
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

/* ─── Subtle Saffron Strands & Warm Golden Dust (Light & Dark Modes) ─── */
function SaffronBotanicalAmbient({
    tone = 'light',
    density = 'subtle',
}: {
    tone?: 'light' | 'dark'
    density?: 'normal' | 'subtle'
}) {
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
        const count = density === 'subtle' ? (isPhone ? 12 : 22) : isPhone ? 18 : 30

        const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
            type: i % 3 === 0 ? 'strand' : 'glow',
            x: Math.random() * (W || 1200),
            y: Math.random() * (H || 800),
            len: Math.random() * 18 + 10,
            curve: (Math.random() - 0.5) * 12,
            angle: Math.random() * Math.PI * 2,
            speedY: -(Math.random() * 0.28 + 0.08),
            speedX: (Math.random() - 0.5) * 0.18,
            rotSpeed: (Math.random() - 0.5) * 0.01,
            opacity: tone === 'dark' ? Math.random() * 0.34 + 0.14 : Math.random() * 0.32 + 0.12,
            radius: Math.random() * 1.8 + 0.7,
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
                    ctx.strokeStyle =
                        tone === 'dark'
                            ? `rgba(226, 178, 96, ${p.opacity})`
                            : `rgba(180, 50, 30, ${p.opacity})`
                    ctx.lineWidth = 1.3
                    ctx.lineCap = 'round'
                    ctx.stroke()
                    ctx.restore()
                } else {
                    ctx.beginPath()
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
                    ctx.fillStyle =
                        tone === 'dark'
                            ? `rgba(244, 214, 148, ${p.opacity * 0.85})`
                            : `rgba(198, 151, 69, ${p.opacity * 0.65})`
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
    }, [tone, density])

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
            style={{ mixBlendMode: tone === 'dark' ? 'screen' : 'multiply' }}
            aria-hidden="true"
        />
    )
}

interface HeroItem {
    id: string
    theme: VedikaStoryProduct['theme']
    product: Product
    category: string
    name: string
    short: string
    price: number
    volume: string
    stock: number
    image: string
    webp?: string
    cutout: string
    to: string
    meta: ThemeMeta
}

export const VedikaHero: React.FC = () => {
    const prefersReducedMotion = useReducedMotion()
    const { addToCart } = useCart()

    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts)
    const [activeIndex, setActiveIndex] = useState(2) // Start on Kumkumadi Oil
    const [qty, setQty] = useState(1)
    const [selectedPairs, setSelectedPairs] = useState<string[]>([])
    const [addedFeedback, setAddedFeedback] = useState(false)
    const [userInteracted, setUserInteracted] = useState(false)
    const [dragging, setDragging] = useState(false)
    const dragStartX = useRef<number | null>(null)
    const [dragOffsetX, setDragOffsetX] = useState(0)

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

    const items = useMemo<HeroItem[]>(() => {
        return HERO_ORDER.map((theme) => {
            const story = vedikaProducts.find((v) => v.theme === theme)!
            const live = catalog.find(
                (p) =>
                    (p as Partial<VedikaStoryProduct>).theme === theme ||
                    (p as Partial<{ legacyId?: number }>).legacyId === story.id
            )
            const mergedProduct: Product = live || story
            const id = String(mergedProduct._id || mergedProduct.id)
            const image = mergedProduct.image || story.image
            return {
                id,
                theme,
                product: mergedProduct,
                category: mergedProduct.category || story.category,
                name: mergedProduct.name || story.name,
                short: THEME_META[theme].short,
                price: Number(mergedProduct.price ?? story.price),
                volume: story.volumeText,
                stock: typeof mergedProduct.stock === 'number' ? mergedProduct.stock : 10,
                image,
                webp: toLocalWebp(image),
                cutout: `/images/cutouts/${theme}.webp`,
                to: `/product/${id}`,
                meta: THEME_META[theme],
            }
        })
    }, [catalog])

    const total = items.length
    const active = items[activeIndex % total]

    // Real live DB complementary products for the right-hand Ritual Builder
    const pairOptions = useMemo(() => {
        return active.meta.pairThemes
            .map((t) => items.find((i) => i.theme === t))
            .filter((x): x is HeroItem => Boolean(x))
    }, [active, items])

    // Reset quantity & selected add-ons smoothly when switching active product
    const selectProduct = useCallback((idx: number, fromUser = true) => {
        const nextIdx = ((idx % total) + total) % total
        setActiveIndex(nextIdx)
        setQty(1)
        setSelectedPairs([])
        setAddedFeedback(false)
        if (fromUser) setUserInteracted(true)
    }, [total])

    const goNext = useCallback(
        (fromUser = true) => selectProduct(activeIndex + 1, fromUser),
        [activeIndex, selectProduct]
    )
    const goPrev = useCallback(
        (fromUser = true) => selectProduct(activeIndex - 1, fromUser),
        [activeIndex, selectProduct]
    )

    // Gentle auto-cycle until user starts interacting (so selections never jump mid-tap!)
    useEffect(() => {
        if (userInteracted || prefersReducedMotion || total <= 1) return
        const id = window.setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % total)
        }, 3400)
        return () => window.clearInterval(id)
    }, [userInteracted, prefersReducedMotion, total])

    const togglePair = (pairId: string) => {
        setUserInteracted(true)
        setSelectedPairs((prev) =>
            prev.includes(pairId) ? prev.filter((id) => id !== pairId) : [...prev, pairId]
        )
    }

    const totalOrderAmount = useMemo(() => {
        const base = active.price * qty
        const addOns = pairOptions
            .filter((p) => selectedPairs.includes(p.id))
            .reduce((sum, p) => sum + p.price, 0)
        return base + addOns
    }, [active.price, qty, pairOptions, selectedPairs])

    const handleAddToBag = () => {
        setUserInteracted(true)
        addToCart(active.product, qty)
        pairOptions
            .filter((p) => selectedPairs.includes(p.id))
            .forEach((p) => addToCart(p.product, 1))
        setAddedFeedback(true)
        window.setTimeout(() => setAddedFeedback(false), 2000)
    }

    // Unified Pointer Drag / Touch Swipe on Center Bottle Stage
    const onPointerDown = (e: React.PointerEvent) => {
        dragStartX.current = e.clientX
        setDragging(true)
        setUserInteracted(true)
    }

    const onPointerMove = (e: React.PointerEvent) => {
        if (dragStartX.current === null) return
        const dx = e.clientX - dragStartX.current
        setDragOffsetX(Math.max(-90, Math.min(90, dx)))
    }

    const onPointerUp = () => {
        if (dragStartX.current !== null) {
            if (dragOffsetX < -42) goNext(true)
            else if (dragOffsetX > 42) goPrev(true)
        }
        dragStartX.current = null
        setDragging(false)
        setDragOffsetX(0)
    }

    const pad = (n: number) => String(n + 1).padStart(2, '0')
    const outOfStock = active.stock === 0

    return (
        <section
            aria-label="Vedika Ayurveda Flagship Collection"
            className="relative overflow-x-clip pt-[calc(56px+env(safe-area-inset-top))] lg:pt-[64px]"
        >
            {/* ════════════════════════════════════════════════════════════════
                ATMOSPHERIC INTERACTIVE HERO STAGE (Moody Luxury — All Devices)
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="relative overflow-hidden text-[#FAF5EE] transition-[background] duration-700"
                style={{ background: active.meta.bg }}
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') goNext(true)
                    if (e.key === 'ArrowLeft') goPrev(true)
                }}
            >
                {/* Floating Warm Golden Dust & Saffron Strands */}
                <SaffronBotanicalAmbient tone="dark" density="normal" />

                {/* Active Product Atmospheric Bloom */}
                <div
                    className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] lg:h-[620px] lg:w-[620px] rounded-full transition-colors duration-700 z-[0]"
                    style={{
                        background: `radial-gradient(circle, ${active.meta.glow} 0%, transparent 70%)`,
                        filter: 'blur(48px)',
                    }}
                    aria-hidden="true"
                />

                {/* Giant Watermark Display Word Behind Product */}
                <div
                    className="pointer-events-none absolute inset-x-0 top-[24%] lg:top-1/2 lg:-translate-y-1/2 flex items-center justify-center z-[1] overflow-hidden select-none"
                    aria-hidden="true"
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                            key={active.meta.watermark}
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 0.085, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.05 }}
                            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                            className="font-semibold tracking-[0.06em] uppercase leading-none text-[#FAF5EE] whitespace-nowrap"
                            style={{
                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                fontSize: 'clamp(112px, 24vw, 280px)',
                            }}
                        >
                            {active.meta.watermark}
                        </motion.span>
                    </AnimatePresence>
                </div>

                {/* ══════════════ DESKTOP / LAPTOP 3-COLUMN INTERACTIVE STAGE ══════════════ */}
                <div className="hidden lg:block relative z-10 max-w-[1400px] mx-auto px-7 xl:px-14 pt-6 xl:pt-8 pb-7 xl:pb-9 min-h-[calc(92svh-64px)]">
                    {/* Top Subtle Brand Lockup Bar */}
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3 text-[11px] font-medium tracking-[0.26em] uppercase text-[#FAF5EE]/65">
                            <span className="text-[#E8C574] font-semibold">{pad(activeIndex)}</span>
                            <span className="h-px w-8 bg-[#E8C574]/45" />
                            <span>{active.category}</span>
                        </div>

                        <VedikaWordmark tone="light" className="text-[30px] opacity-95" />

                        <Link
                            to="/collections"
                            className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E8C574] hover:text-[#FAF5EE] transition-colors"
                        >
                            View All 5 Rituals →
                        </Link>
                    </div>

                    <div className="grid grid-cols-12 gap-5 xl:gap-10 items-center mt-2 xl:mt-4">
                        {/* LEFT: Editorial Story, Tags & Live Price */}
                        <div className="col-span-4 min-w-0">
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.div
                                    key={active.id}
                                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
                                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    <h1
                                        className="text-[52px] xl:text-[64px] italic font-medium leading-[1.0] tracking-tight text-[#FAF5EE]"
                                        style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
                                    >
                                        {active.short}
                                    </h1>

                                    <p className="mt-3 text-[13px] font-bold uppercase tracking-[0.16em] text-[#E8C574]">
                                        {active.meta.tagline}
                                    </p>

                                    <p className="mt-4 max-w-[340px] text-[14px] leading-relaxed text-[#FAF5EE]/75 font-light">
                                        {active.meta.description}
                                    </p>

                                    {/* Botanical Note Pills */}
                                    <div className="mt-5 flex flex-wrap gap-2">
                                        {active.meta.notes.map((note) => (
                                            <span
                                                key={note}
                                                className="inline-flex items-center rounded-full border border-[#FAF5EE]/28 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF5EE]/90"
                                            >
                                                {note}
                                            </span>
                                        ))}
                                    </div>

                                    {/* Monumental Live Price */}
                                    <div className="mt-7 flex items-baseline gap-3">
                                        <span className="text-[11px] uppercase tracking-[0.2em] text-[#FAF5EE]/55">
                                            {active.volume}
                                        </span>
                                        <span
                                            className="text-[48px] xl:text-[54px] font-semibold leading-none tracking-tight text-[#FAF5EE]"
                                            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                                        >
                                            {fmtPrice(active.price)}
                                        </span>
                                    </div>

                                    <Link
                                        to={active.to}
                                        className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E8C574] hover:underline underline-offset-4"
                                    >
                                        View Full Details →
                                    </Link>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* CENTER: Floating Transparent Bottle Cutout (NO Rectangle Box!) */}
                        <div className="col-span-4 flex flex-col items-center justify-center">
                            <div
                                onPointerDown={onPointerDown}
                                onPointerMove={onPointerMove}
                                onPointerUp={onPointerUp}
                                onPointerCancel={onPointerUp}
                                onPointerLeave={onPointerUp}
                                className={`group relative w-full max-w-[340px] xl:max-w-[390px] h-[clamp(300px,50svh,470px)] flex items-center justify-center touch-pan-y select-none ${
                                    dragging ? 'cursor-grabbing' : 'cursor-grab'
                                }`}
                            >
                                {/* Soft grounded contact shadow beneath the floating bottle */}
                                <div
                                    className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[56%] h-10 rounded-full"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 55%, transparent 78%)',
                                        filter: 'blur(12px)',
                                    }}
                                    aria-hidden="true"
                                />

                                <motion.div
                                    animate={{
                                        x: dragOffsetX,
                                        rotate: dragOffsetX * 0.08,
                                        y: prefersReducedMotion ? 0 : [0, -7, 0],
                                    }}
                                    transition={{
                                        x: dragging ? { duration: 0.04 } : { type: 'spring', stiffness: 260, damping: 22 },
                                        rotate: dragging ? { duration: 0.04 } : { type: 'spring', stiffness: 260, damping: 22 },
                                        y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
                                    }}
                                    className="relative h-full w-full flex items-center justify-center"
                                >
                                    <AnimatePresence mode="wait" initial={false}>
                                        <motion.img
                                            key={active.id}
                                            src={active.cutout}
                                            alt={active.name}
                                            draggable={false}
                                            fetchPriority="high"
                                            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.88, y: 16 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92, y: -12 }}
                                            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                                            className={`w-auto object-contain pointer-events-none drop-shadow-[0_34px_48px_rgba(0,0,0,0.68)] ${
                                                active.theme === 'aloe-gel'
                                                    ? 'max-h-[76%] max-w-[92%]'
                                                    : active.theme === 'saffron-pack'
                                                    ? 'max-h-[88%] max-w-[90%]'
                                                    : 'max-h-[96%] max-w-[88%]'
                                            }`}
                                        />
                                    </AnimatePresence>

                                    {/* Tactile DRAG Badge (hides once user starts exploring) */}
                                    {!userInteracted && (
                                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity">
                                            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/50 bg-black/30 backdrop-blur-md text-[10px] font-semibold uppercase tracking-[0.22em] text-white shadow-xl">
                                                Drag
                                            </span>
                                        </div>
                                    )}
                                </motion.div>
                            </div>
                        </div>

                        {/* RIGHT: "BUILD YOUR RITUAL" Real Interactive Glass Panel */}
                        <div className="col-span-4">
                            <div className="rounded-[24px] xl:rounded-[26px] border border-[#FAF5EE]/16 bg-black/22 backdrop-blur-md p-5 xl:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
                                <h2
                                    className="text-[22px] font-semibold uppercase tracking-[0.06em] text-[#FAF5EE]"
                                    style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                                >
                                    Make It Yours
                                </h2>

                                {/* Active Formulation Selection Readout */}
                                <div className="mt-5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FAF5EE]/50 mb-2">
                                        Selected Ritual
                                    </p>
                                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-black/28 p-1.5 border border-white/10">
                                        <div className="rounded-xl bg-[#FAF5EE] px-3 py-2 text-center text-[#191614]">
                                            <p className="text-[11px] font-bold leading-tight truncate">
                                                {active.short}
                                            </p>
                                            <p className="text-[10px] opacity-70">{active.volume}</p>
                                        </div>
                                        <Link
                                            to={active.to}
                                            className="flex flex-col items-center justify-center rounded-xl px-3 py-2 text-center text-[#FAF5EE]/80 hover:text-[#E8C574] hover:bg-white/5 transition-colors"
                                        >
                                            <p className="text-[11px] font-semibold leading-tight">Details</p>
                                            <p className="text-[10px] opacity-60">Ingredients →</p>
                                        </Link>
                                    </div>
                                </div>

                                {/* Quick Switch Concerns */}
                                <div className="mt-5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FAF5EE]/50 mb-2">
                                        Quick Switch
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {items.map((it, idx) => (
                                            <button
                                                key={it.id}
                                                type="button"
                                                onClick={() => selectProduct(idx, true)}
                                                className={`rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.06em] transition-all ${
                                                    idx === activeIndex
                                                        ? 'bg-[#FAF5EE] text-[#191614]'
                                                        : 'bg-white/[0.06] text-[#FAF5EE]/75 border border-white/10 hover:border-[#E8C574]/50 hover:text-[#FAF5EE]'
                                                }`}
                                            >
                                                {it.short}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Real DB Complementary Pairings (Add-ons) */}
                                <div className="mt-5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FAF5EE]/50 mb-2.5">
                                        Pair With
                                    </p>
                                    <div className="space-y-2">
                                        {pairOptions.map((pair) => {
                                            const checked = selectedPairs.includes(pair.id)
                                            return (
                                                <button
                                                    key={pair.id}
                                                    type="button"
                                                    onClick={() => togglePair(pair.id)}
                                                    className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                                                        checked
                                                            ? 'border-[#E8C574] bg-[#E8C574]/14 text-[#FAF5EE]'
                                                            : 'border-white/12 bg-white/[0.03] text-[#FAF5EE]/85 hover:border-white/30'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5 min-w-0">
                                                        <span
                                                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                                                checked
                                                                    ? 'border-[#E8C574] bg-[#E8C574] text-[#14110F]'
                                                                    : 'border-white/35'
                                                            }`}
                                                        >
                                                            {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                                        </span>
                                                        <span className="text-xs font-medium truncate">
                                                            {pair.short}
                                                        </span>
                                                    </span>
                                                    <span className="text-xs font-semibold text-[#E8C574] shrink-0">
                                                        +{fmtPrice(pair.price)}
                                                    </span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>

                                {/* Stepper + Real Add-to-Bag Pill */}
                                <div className="mt-6 flex items-center gap-2.5">
                                    <div className="inline-flex h-12 items-center rounded-full border border-white/18 bg-black/35 px-1.5">
                                        <button
                                            type="button"
                                            aria-label="Decrease quantity"
                                            onClick={() => {
                                                setUserInteracted(true)
                                                setQty((q) => Math.max(1, q - 1))
                                            }}
                                            className="flex h-9 w-9 items-center justify-center rounded-full text-[#FAF5EE]/80 hover:bg-white/10 active:scale-90 transition-all"
                                        >
                                            <Minus className="h-3.5 w-3.5" />
                                        </button>
                                        <span className="w-7 text-center text-sm font-semibold tabular-nums">
                                            {qty}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Increase quantity"
                                            onClick={() => {
                                                setUserInteracted(true)
                                                setQty((q) => Math.min(10, q + 1))
                                            }}
                                            className="flex h-9 w-9 items-center justify-center rounded-full text-[#FAF5EE]/80 hover:bg-white/10 active:scale-90 transition-all"
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={outOfStock}
                                        onClick={handleAddToBag}
                                        className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF5EE] hover:bg-[#E8C574] text-[#14110F] text-xs font-bold uppercase tracking-[0.12em] shadow-[0_10px_28px_rgba(0,0,0,0.3)] transition-all active:scale-[0.98] disabled:opacity-50"
                                    >
                                        {addedFeedback ? (
                                            <>
                                                <Check className="h-4 w-4" />
                                                Added
                                            </>
                                        ) : outOfStock ? (
                                            'Out of Stock'
                                        ) : (
                                            <>
                                                <span>Add</span>
                                                <span className="opacity-45">•</span>
                                                <span>{fmtPrice(totalOrderAmount)}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Circular Thumbnail Selector Dock */}
                    <div className="mt-4 xl:mt-7 flex flex-col items-center gap-2">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => goPrev(true)}
                                aria-label="Previous product"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/20 text-[#FAF5EE] hover:border-[#E8C574] hover:text-[#E8C574] transition-all active:scale-90"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            <div className="flex items-center gap-2 rounded-full border border-white/14 bg-black/24 backdrop-blur-md p-1.5">
                                {items.map((it, idx) => {
                                    const isCurrent = idx === activeIndex
                                    return (
                                        <button
                                            key={it.id}
                                            type="button"
                                            onClick={() => selectProduct(idx, true)}
                                            aria-label={`Select ${it.name}`}
                                            className={`relative h-12 w-12 rounded-full overflow-hidden border-2 flex items-center justify-center p-1 transition-all duration-300 active:scale-95 ${
                                                isCurrent
                                                    ? 'border-[#FAF5EE] bg-white/15 scale-110 shadow-[0_0_20px_rgba(232,197,116,0.45)]'
                                                    : 'border-white/20 bg-white/[0.06] opacity-75 hover:opacity-100 hover:border-[#E8C574]/70'
                                            }`}
                                        >
                                            <img
                                                src={it.cutout}
                                                alt={it.short}
                                                className="h-full w-full object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                                            />
                                        </button>
                                    )
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => goNext(true)}
                                aria-label="Next product"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/20 text-[#FAF5EE] hover:border-[#E8C574] hover:text-[#E8C574] transition-all active:scale-90"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.26em] text-[#FAF5EE]/55">
                            <span className="text-[#E8C574]">{pad(activeIndex)}</span>
                            <span className="relative h-px w-16 overflow-hidden bg-white/20">
                                <span
                                    className="block h-full bg-[#E8C574] transition-all duration-300"
                                    style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
                                />
                            </span>
                            <span>{pad(total - 1)}</span>
                            <span className="ml-1">Drag to Explore</span>
                        </div>
                    </div>
                </div>

                {/* ══════════════ MOBILE & TABLET INTERACTIVE STAGE ══════════════ */}
                <div className="lg:hidden relative z-10 max-w-xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-6 sm:pb-8">
                    {/* Top Minimal Eyebrow + Wordmark */}
                    <div className="flex items-center justify-between px-1 mb-3">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C574]">
                            {pad(activeIndex)} — {active.category}
                        </span>
                        <VedikaWordmark tone="light" className="text-[22px]" />
                    </div>

                    {/* Swipeable Floating Transparent Bottle (NO Rectangle Box!) */}
                    <div
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerUp}
                        className="relative mx-auto w-full max-w-[280px] h-[290px] sm:h-[330px] flex items-center justify-center touch-pan-y select-none"
                    >
                        <div
                            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[54%] h-7 rounded-full"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.62) 0%, transparent 76%)',
                                filter: 'blur(9px)',
                            }}
                            aria-hidden="true"
                        />
                        <motion.div
                            animate={{
                                x: dragOffsetX * 0.85,
                                rotate: dragOffsetX * 0.06,
                                y: prefersReducedMotion ? 0 : [0, -5, 0],
                            }}
                            transition={{
                                x: dragging ? { duration: 0.04 } : { type: 'spring', stiffness: 260, damping: 22 },
                                rotate: dragging ? { duration: 0.04 } : { type: 'spring', stiffness: 260, damping: 22 },
                                y: { duration: 3.8, repeat: Infinity, ease: 'easeInOut' },
                            }}
                            className="relative h-full w-full flex items-center justify-center"
                        >
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.img
                                    key={active.id}
                                    src={active.cutout}
                                    alt={active.name}
                                    draggable={false}
                                    fetchPriority="high"
                                    initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.88 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
                                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                    className={`w-auto object-contain pointer-events-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.66)] ${
                                        active.theme === 'aloe-gel'
                                            ? 'max-h-[78%] max-w-[90%]'
                                            : active.theme === 'saffron-pack'
                                            ? 'max-h-[90%] max-w-[88%]'
                                            : 'max-h-[96%] max-w-[86%]'
                                    }`}
                                />
                            </AnimatePresence>
                        </motion.div>
                    </div>

                    {/* Circular 5-Thumbnail Selector Dock */}
                    <div className="mt-4 flex items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => goPrev(true)}
                            aria-label="Previous product"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/25 text-[#FAF5EE] active:scale-90 transition-transform"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>

                        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/25 backdrop-blur-md p-1">
                            {items.map((it, idx) => {
                                const isCurrent = idx === activeIndex
                                return (
                                    <button
                                        key={it.id}
                                        type="button"
                                        onClick={() => selectProduct(idx, true)}
                                        aria-label={`Select ${it.name}`}
                                        className={`h-10 w-10 rounded-full overflow-hidden border-2 flex items-center justify-center p-1 transition-all duration-300 ${
                                            isCurrent
                                                ? 'border-[#FAF5EE] bg-white/15 scale-108 shadow-[0_0_16px_rgba(232,197,116,0.45)]'
                                                : 'border-white/20 bg-white/[0.06] opacity-70'
                                        }`}
                                    >
                                        <img
                                            src={it.cutout}
                                            alt={it.short}
                                            className="h-full w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                                        />
                                    </button>
                                )
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => goNext(true)}
                            aria-label="Next product"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/25 text-[#FAF5EE] active:scale-90 transition-transform"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Product Title, Ingredient Pills & Price */}
                    <div className="mt-4 text-center px-1">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={active.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.25 }}
                            >
                                <h1
                                    className="text-[34px] italic font-medium leading-[1.02] text-[#FAF5EE]"
                                    style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
                                >
                                    {active.short}
                                </h1>
                                <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E8C574]">
                                    {active.meta.tagline}
                                </p>
                                <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
                                    {active.meta.notes.map((note) => (
                                        <span
                                            key={note}
                                            className="rounded-full border border-[#FAF5EE]/25 bg-white/[0.04] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#FAF5EE]/90"
                                        >
                                            {note}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Compact Mobile "Make It Yours" Ritual Bar */}
                    <div className="mt-4 rounded-2xl border border-[#FAF5EE]/15 bg-black/25 backdrop-blur-md p-3.5">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E8C574]">
                                Make It Yours
                            </span>
                            <Link
                                to={active.to}
                                className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#FAF5EE]/75 hover:text-[#E8C574]"
                            >
                                Details →
                            </Link>
                        </div>

                        {/* Compact Horizontal Pair-With Chips */}
                        <div className="grid grid-cols-2 gap-1.5 mb-3">
                            {pairOptions.map((pair) => {
                                const checked = selectedPairs.includes(pair.id)
                                return (
                                    <button
                                        key={pair.id}
                                        type="button"
                                        onClick={() => togglePair(pair.id)}
                                        className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all active:scale-[0.98] ${
                                            checked
                                                ? 'border-[#E8C574] bg-[#E8C574]/18 text-[#FAF5EE]'
                                                : 'border-white/14 bg-white/[0.03] text-[#FAF5EE]/85'
                                        }`}
                                    >
                                        <span className="text-[10px] font-medium truncate">
                                            {checked ? '✓ ' : '+ '}
                                            {pair.short}
                                        </span>
                                        <span className="text-[10px] font-semibold text-[#E8C574] shrink-0">
                                            {fmtPrice(pair.price)}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="inline-flex h-11 items-center rounded-full border border-white/18 bg-black/35 px-1">
                                <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    onClick={() => {
                                        setUserInteracted(true)
                                        setQty((q) => Math.max(1, q - 1))
                                    }}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAF5EE] active:scale-90"
                                >
                                    <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-6 text-center text-xs font-semibold tabular-nums">
                                    {qty}
                                </span>
                                <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    onClick={() => {
                                        setUserInteracted(true)
                                        setQty((q) => Math.min(10, q + 1))
                                    }}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAF5EE] active:scale-90"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            <button
                                type="button"
                                disabled={outOfStock}
                                onClick={handleAddToBag}
                                className="flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF5EE] text-[#14110F] text-xs font-bold uppercase tracking-[0.12em] active:scale-[0.98] disabled:opacity-50"
                            >
                                {addedFeedback ? (
                                    <>
                                        <Check className="h-4 w-4" />
                                        Added to Bag
                                    </>
                                ) : outOfStock ? (
                                    'Out of Stock'
                                ) : (
                                    <>
                                        <ShoppingBag className="h-3.5 w-3.5" />
                                        Add • {fmtPrice(totalOrderAmount)}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                CONSCIOUS FORMULATIONS — Calm at Rest, Illuminates on Hover!
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="relative border-y border-[#C69745]/28 py-14 sm:py-18 lg:py-20 overflow-hidden text-[#191614]"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 0%, #FAF2E4 0%, #F5ECE0 52%, #EFE2CE 100%)',
                }}
            >
                <SaffronBotanicalAmbient tone="light" density="subtle" />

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

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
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
                                            ? 'col-span-2 sm:col-span-1 lg:col-span-1 max-w-[260px] mx-auto w-full sm:max-w-none'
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
