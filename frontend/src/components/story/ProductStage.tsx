import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { StoryBackground } from './StoryBackground'
import { BotanicalLayer } from './BotanicalLayer'
import { vedikaProducts } from '@/data/products'
import { API_URL } from '@/config/api'
import { useCart } from '@/context/CartContext'
import { VedikaWordmark } from '@/components/ui/VedikaWordmark'
import { ShoppingBag, ArrowUpRight, Check } from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

type StageProduct = (typeof vedikaProducts)[0] & { _id?: string; stock?: number; inStock?: boolean }

export const ProductStage: React.FC = () => {
    const containerRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const { addToCart } = useCart()
    const [activeProductIndex, setActiveProductIndex] = useState(0)
    const [addedId, setAddedId] = useState<number | string | null>(null)
    const [stageProducts, setStageProducts] = useState<StageProduct[]>(vedikaProducts)

    // Keep Home showcase synced with live PostgreSQL catalog (name, price, image, stock)
    useEffect(() => {
        let active = true
        fetch(`${API_URL}/products`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!active || !data) return
                const list = Array.isArray(data) ? data : data.products
                if (!Array.isArray(list) || list.length === 0) return
                const merged = vedikaProducts.map((fallback) => {
                    const live = list.find(
                        (item: Record<string, unknown>) =>
                            item.legacyId === fallback.id ||
                            (fallback.theme && item.theme === fallback.theme) ||
                            String(item.name || '').toLowerCase() === fallback.name.toLowerCase()
                    )
                    if (!live) return fallback
                    return {
                        ...fallback,
                        _id: live._id || live.id,
                        name: live.name || fallback.name,
                        price: Number(live.price ?? fallback.price),
                        image: live.image || fallback.image,
                        badge: live.badge || fallback.badge,
                        headline: live.headline || fallback.headline,
                        subheadline: live.subheadline || fallback.subheadline,
                        volumeText: live.volumeText || fallback.volumeText,
                        stock: live.stock,
                        inStock: live.inStock,
                        scrollyFeatures:
                            Array.isArray(live.scrollyFeatures) && live.scrollyFeatures.length > 0
                                ? live.scrollyFeatures
                                : fallback.scrollyFeatures,
                    }
                })
                setStageProducts(merged)
            })
            .catch(() => {
                // Keep static fallback if API is unreachable
            })
        return () => {
            active = false
        }
    }, [])

    const handleAddToCart = (product: StageProduct) => {
        addToCart(product, 1)
        setAddedId(product.id)
        setTimeout(() => setAddedId(null), 2000)
    }

    useEffect(() => {
        const container = containerRef.current
        const stage = stageRef.current
        if (!container || !stage) return

        // Check prefers-reduced-motion
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (prefersReducedMotion) {
            return
        }

        ScrollTrigger.config({ ignoreMobileResize: true })
        const mm = gsap.matchMedia()

        const setupTimeline = (isMobile: boolean) => {
            // Scrubbed timeline driven by the container height; CSS `sticky top-0` on `stage`
            // keeps the viewport locked inside `<section>` with zero pin-spacer overflow.
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: container,
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: isMobile ? 0.8 : 1.0,
                    invalidateOnRefresh: true,
                    onUpdate: (self) => {
                        const progress = self.progress
                        const idx = Math.min(4, Math.floor(progress * 5))
                        setActiveProductIndex(idx)
                    }
                }
            })

            // Select elements
            const p1 = '#prod-visual-0'
            const p2 = '#prod-visual-1'
            const p3 = '#prod-visual-2'
            const p4 = '#prod-visual-3'
            const p5 = '#prod-visual-4'

            const copy1 = '#prod-copy-0'
            const copy2 = '#prod-copy-1'
            const copy3 = '#prod-copy-2'
            const copy4 = '#prod-copy-3'
            const copy5 = '#prod-copy-4'

            const f1 = '#feat-list-0 > div'
            const f2 = '#feat-list-1 > div'
            const f3 = '#feat-list-2 > div'
            const f4 = '#feat-list-3 > div'
            const f5 = '#feat-list-4 > div'

            const bg1 = '#bg-hair-oil'
            const bg2 = '#bg-kumkumadi'
            const bg3 = '#bg-cleanser'
            const bg4 = '#bg-saffron'
            const bg5 = '#bg-aloe'

            const botBg = '#botanical-bg'
            const botMid = '#botanical-mid'
            const botFore = '#botanical-fore'

            const shift = isMobile ? 55 : 140
            const smallShift = isMobile ? 0 : 30
            const copyOffset = isMobile ? 24 : 40
            const copyExitY = isMobile ? -28 : -50
            const blurEnter = isMobile ? 'none' : 'blur(8px)'
            const blurExit = isMobile ? 'none' : 'blur(10px)'
            const targetScale = isMobile ? 1.0 : 1.04

            // Initial setup
            gsap.set([p2, p3, p4, p5], { opacity: 0, scale: 0.9, x: 0, y: 0, pointerEvents: 'none' })
            gsap.set([copy2, copy3, copy4, copy5], { opacity: 0, y: copyOffset, filter: blurEnter, pointerEvents: 'none' })
            gsap.set(p1, { opacity: 1, scale: isMobile ? 0.96 : 0.94, x: 0, y: 0, pointerEvents: 'auto' })
            gsap.set(copy1, { opacity: 1, y: 0, filter: 'blur(0px)', pointerEvents: 'auto' })

            // -------------------------------------------------------------
            // ACT 1: HAIR OIL (0.00 -> 0.20)
            // -------------------------------------------------------------
            tl.to(p1, {
                scale: targetScale,
                x: smallShift,
                duration: 2,
                ease: 'power1.inOut'
            }, 0)

            tl.from(f1, {
                y: isMobile ? 8 : 14,
                opacity: isMobile ? 0.65 : 0,
                stagger: isMobile ? 0.12 : 0.35,
                duration: isMobile ? 0.6 : 1.0,
                ease: 'power1.out'
            }, 0.2)

            tl.to(botBg, { y: isMobile ? -20 : -40, duration: 4, ease: 'none' }, 0)
            tl.to(botMid, { y: isMobile ? -40 : -80, rotation: 5, duration: 4, ease: 'none' }, 0)
            tl.to(botFore, { y: isMobile ? -65 : -130, rotation: -10, duration: 4, ease: 'none' }, 0)

            tl.to(p1, {
                x: -shift,
                scale: 0.88,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 2.5)

            tl.to(copy1, {
                y: copyExitY,
                opacity: 0,
                filter: blurExit,
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 2.5)

            // -------------------------------------------------------------
            // ACT 2: KUMKUMADI OIL (0.20 -> 0.40)
            // -------------------------------------------------------------
            tl.to(bg1, { opacity: 0, duration: 1.5 }, 2.5)
            tl.to(bg2, { opacity: 1, duration: 1.5 }, 2.5)

            tl.fromTo(p2,
                { x: shift, scale: 0.88, opacity: 0 },
                { x: 0, scale: isMobile ? 1.0 : 1.05, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
                2.6
            )

            tl.to(copy2, {
                y: 0,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 1.8,
                ease: 'power2.out',
                pointerEvents: 'auto'
            }, 2.8)

            tl.from(f2, {
                y: isMobile ? 8 : 14,
                opacity: isMobile ? 0.65 : 0,
                stagger: isMobile ? 0.12 : 0.35,
                duration: isMobile ? 0.6 : 1.0,
                ease: 'power1.out'
            }, 3.0)

            tl.to(botMid, { y: isMobile ? -80 : -160, rotation: -8, duration: 4, ease: 'none' }, 2.5)
            tl.to(botFore, { y: isMobile ? -120 : -240, rotation: 12, duration: 4, ease: 'none' }, 2.5)

            tl.to(p2, {
                y: isMobile ? -40 : -100,
                scale: 0.9,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 5.5)

            tl.to(copy2, {
                y: copyExitY,
                opacity: 0,
                filter: blurExit,
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 5.5)

            // -------------------------------------------------------------
            // ACT 3: HAIR CLEANSER (0.40 -> 0.60)
            // -------------------------------------------------------------
            tl.to(bg2, { opacity: 0, duration: 1.5 }, 5.5)
            tl.to(bg3, { opacity: 1, duration: 1.5 }, 5.5)

            tl.fromTo(p3,
                { y: isMobile ? 50 : 120, x: isMobile ? 20 : 50, rotation: -2, scale: 0.9, opacity: 0 },
                { y: 0, x: isMobile ? 0 : 20, rotation: 0, scale: isMobile ? 1.0 : 1.02, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
                5.6
            )

            tl.to(copy3, {
                y: 0,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 1.8,
                ease: 'power2.out',
                pointerEvents: 'auto'
            }, 5.8)

            tl.from(f3, {
                y: isMobile ? 8 : 14,
                opacity: isMobile ? 0.65 : 0,
                stagger: isMobile ? 0.12 : 0.35,
                duration: isMobile ? 0.6 : 1.0,
                ease: 'power1.out'
            }, 6.0)

            tl.to(botBg, { y: isMobile ? -60 : -120, duration: 4, ease: 'none' }, 5.5)
            tl.to(botMid, { y: isMobile ? -130 : -260, rotation: 10, duration: 4, ease: 'none' }, 5.5)
            tl.to(botFore, { y: isMobile ? -190 : -380, rotation: -15, duration: 4, ease: 'none' }, 5.5)

            tl.to(p3, {
                x: shift,
                scale: 0.88,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 8.5)

            tl.to(copy3, {
                y: copyExitY,
                opacity: 0,
                filter: blurExit,
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 8.5)

            // -------------------------------------------------------------
            // ACT 4: SAFFRON FACE PACK (0.60 -> 0.80)
            // -------------------------------------------------------------
            tl.to(bg3, { opacity: 0, duration: 1.5 }, 8.5)
            tl.to(bg4, { opacity: 1, duration: 1.5 }, 8.5)

            tl.fromTo(p4,
                { y: isMobile ? 55 : 130, scale: 0.9, opacity: 0 },
                { y: 0, scale: targetScale, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
                8.6
            )

            tl.to(copy4, {
                y: 0,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 1.8,
                ease: 'power2.out',
                pointerEvents: 'auto'
            }, 8.8)

            tl.from(f4, {
                y: isMobile ? 8 : 14,
                opacity: isMobile ? 0.65 : 0,
                stagger: isMobile ? 0.12 : 0.35,
                duration: isMobile ? 0.6 : 1.0,
                ease: 'power1.out'
            }, 9.0)

            tl.to(botMid, { y: isMobile ? -180 : -360, rotation: -12, duration: 4, ease: 'none' }, 8.5)
            tl.to(botFore, { y: isMobile ? -250 : -500, rotation: 18, duration: 4, ease: 'none' }, 8.5)

            tl.to(p4, {
                x: -shift,
                scale: 0.9,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 11.5)

            tl.to(copy4, {
                y: copyExitY,
                opacity: 0,
                filter: blurExit,
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 11.5)

            // -------------------------------------------------------------
            // ACT 5: ALOE VERA SAFFRON GEL (0.80 -> 1.00)
            // -------------------------------------------------------------
            tl.to(bg4, { opacity: 0, duration: 1.5 }, 11.5)
            tl.to(bg5, { opacity: 1, duration: 1.5 }, 11.5)

            tl.fromTo(p5,
                { y: isMobile ? 45 : 100, scale: 0.92, opacity: 0 },
                { y: 0, scale: isMobile ? 1.0 : 1.06, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
                11.6
            )

            tl.to(copy5, {
                y: 0,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 1.8,
                ease: 'power2.out',
                pointerEvents: 'auto'
            }, 11.8)

            tl.from(f5, {
                y: isMobile ? 8 : 14,
                opacity: isMobile ? 0.65 : 0,
                stagger: isMobile ? 0.12 : 0.35,
                duration: isMobile ? 0.6 : 1.0,
                ease: 'power1.out'
            }, 12.0)

            tl.to(botFore, { y: isMobile ? -300 : -620, duration: 3, ease: 'none' }, 11.5)
        }

        mm.add('(min-width: 768px)', () => {
            setupTimeline(false)
        })

        mm.add('(max-width: 767px)', () => {
            setupTimeline(true)
        })

        return () => {
            mm.revert()
        }
    }, [])

    return (
        <section
            ref={containerRef}
            className="product-story relative z-10 w-full h-[430vh] lg:h-[520vh] overflow-x-clip"
        >
            {/* STICKY VIEWPORT STAGE — never overflows into following sections */}
            <div
                ref={stageRef}
                className="product-stage sticky top-0 w-full h-[100svh] min-h-[540px] overflow-hidden flex flex-col justify-between"
            >
                {/* Dynamic Atmospheric Story Background */}
                <StoryBackground />

                {/* Multi-Plane 2.5D Botanical Parallax Layer */}
                <BotanicalLayer />

                {/* FLOATING RITUAL STEP INDICATOR */}
                <div className="relative z-40 pt-16 md:pt-[76px] px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto w-full flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <span className="w-2 h-2 rounded-full bg-[#C69745] animate-pulse" />
                        <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.25em] text-[#87322A] font-semibold">
                            The Ayurvedic Ritual
                        </p>
                    </div>

                    {/* Ritual progress pills (visible on both mobile and desktop) */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        {stageProducts.map((p, i) => (
                            <div
                                key={p.id}
                                className={`h-1 rounded-full transition-all duration-500 ${
                                    i === activeProductIndex
                                        ? 'w-7 sm:w-10 bg-[#C69745]'
                                        : i < activeProductIndex
                                        ? 'w-3 sm:w-4 bg-[#87322A]/40'
                                        : 'w-3 sm:w-4 bg-[#191614]/15'
                                }`}
                                title={p.name}
                            />
                        ))}
                    </div>
                </div>

                {/* CENTER STAGE: ORIGINAL SUNLIT PRODUCT PHOTOGRAPHY & RESPONSIVE CROSS-DEVICE COPY */}
                <div className="relative z-30 flex-1 min-h-0 max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-12 flex flex-col md:grid md:grid-cols-12 items-stretch md:items-center justify-start md:justify-center gap-2.5 sm:gap-5 md:gap-7 lg:gap-10 pt-2.5 pb-[calc(74px+env(safe-area-inset-bottom))] md:py-4 lg:py-5">
                    {/* PRODUCT VISUAL STAGE — Fluidly scaled for phone, tablet, laptop & desktop */}
                    <div className="order-1 md:order-2 relative md:col-span-5 lg:col-span-5 h-[clamp(148px,27svh,245px)] sm:h-[30svh] md:h-[clamp(280px,52svh,440px)] lg:h-[clamp(320px,58svh,510px)] w-full flex items-center justify-center shrink-0">
                        {stageProducts.map((product, idx) => {
                            const webpSrc = product.image.replace(/\.(jpe?g|png)$/i, '.webp')
                            return (
                                <div
                                    key={product.id}
                                    id={`prod-visual-${idx}`}
                                    className="absolute inset-0 flex items-center justify-center will-change-transform"
                                >
                                    <div className="h-full max-w-full max-h-full aspect-[3/4] rounded-2xl lg:rounded-[24px] overflow-hidden shadow-lg lg:shadow-[0_24px_56px_-18px_rgba(70,40,18,0.28)] border border-[#C69745]/28 bg-[#F4EAD9]">
                                        <picture className="block w-full h-full">
                                            <source srcSet={webpSrc} type="image/webp" />
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="w-full h-full object-cover object-center select-none pointer-events-none"
                                                loading={idx === 0 ? 'eager' : 'lazy'}
                                            />
                                        </picture>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* EDITORIAL STORY COLUMN — Balanced across phone, tablet, laptop & desktop (zero clipping!) */}
                    <div className="order-2 md:order-1 relative md:col-span-7 lg:col-span-7 flex-1 min-h-0 md:flex-none md:h-full flex items-center">
                        {stageProducts.map((product, idx) => {
                            const keyBotanicals = String(product.specifications?.keyIngredients || '')
                                .replace(/\([^)]*\)/g, '')
                                .split(',')
                                .slice(0, 3)
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .join('  •  ')

                            return (
                            <div
                                key={product.id}
                                id={`prod-copy-${idx}`}
                                className="absolute inset-0 flex flex-col justify-start pt-0.5 md:pt-0 md:justify-center will-change-transform md:pr-2 lg:pr-4"
                            >
                                <div className="flex items-center justify-between gap-2 mb-1 sm:mb-2 shrink-0">
                                    <span className="inline-flex items-center gap-2 text-[#87322A] text-[9.5px] sm:text-[10.5px] tracking-[0.2em] sm:tracking-[0.22em] uppercase font-semibold whitespace-nowrap">
                                        <span>{String(idx + 1).padStart(2, '0')} / {String(stageProducts.length).padStart(2, '0')}</span>
                                        <span className="w-4 sm:w-6 h-px bg-[#C69745]/70" />
                                        <span className="text-[#8A6118]">{product.category}</span>
                                    </span>
                                    <span className="lg:hidden text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A6118] shrink-0">
                                        {product.volumeText}
                                    </span>
                                </div>

                                <h2
                                    className="text-[clamp(22px,6.2vw,30px)] md:text-[clamp(28px,3.6vw,42px)] lg:text-[clamp(34px,3.8vw,54px)] font-normal text-[#191614] tracking-tight leading-[1.08] mb-1 sm:mb-2 max-w-xl shrink-0"
                                    style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
                                >
                                    {product.name}
                                </h2>

                                <p className="text-[9.5px] sm:text-[11px] lg:text-xs font-semibold tracking-[0.14em] sm:tracking-[0.18em] uppercase text-[#A87528] mb-1 sm:mb-2 shrink-0">
                                    {product.headline}
                                </p>

                                <p className="hidden sm:block text-[13px] lg:text-[15px] text-[#29221D]/82 font-light leading-relaxed max-w-xl mb-2.5 lg:mb-3 shrink-0">
                                    {product.subheadline}
                                </p>

                                {keyBotanicals && (
                                    <p className="text-[10px] lg:text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#6B5744] truncate mb-2.5 sm:mb-3.5 max-w-xl shrink-0">
                                        {keyBotanicals}
                                    </p>
                                )}

                                {/* Clean 2x2 Grid on ALL viewports (balanced, zero clipping!) */}
                                <div id={`feat-list-${idx}`} className="grid grid-cols-2 gap-1.5 sm:gap-2 lg:gap-2.5 mb-3 sm:mb-4 lg:mb-5 max-w-xl shrink-0">
                                    {product.scrollyFeatures.map((feat, fIdx) => (
                                        <div
                                            key={fIdx}
                                            className="flex items-center lg:items-start gap-2 sm:gap-2.5 px-2.5 py-2 lg:p-3 rounded-xl bg-white/85 lg:bg-white/70 backdrop-blur-sm border border-[#C69745]/25 shadow-[0_2px_10px_rgba(92,54,18,0.05)]"
                                        >
                                            <div className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-[#C69745]/25 flex items-center justify-center shrink-0 lg:mt-0.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-[#87322A]" />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-[9.5px] sm:text-[10.5px] lg:text-[11px] font-semibold text-[#191614] tracking-wide leading-tight">
                                                    {feat.title}
                                                </h4>
                                                <p className="hidden lg:block text-[11px] text-[#29221D]/74 leading-snug mt-0.5">
                                                    {feat.desc}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Action Buttons — Balanced across mobile, tablet & desktop */}
                                <div className="flex items-center gap-2.5 sm:gap-3.5 w-full max-w-xl md:w-auto mt-auto md:mt-0 shrink-0">
                                    <button
                                        onClick={() => handleAddToCart(product)}
                                        className="flex-1 md:flex-none min-h-[44px] sm:min-h-[46px] lg:min-h-[48px] px-4 sm:px-6 lg:px-7 rounded-full bg-[#191614] text-[#FAF5EE] text-[10.5px] sm:text-[11px] lg:text-xs uppercase tracking-[0.14em] lg:tracking-[0.15em] font-semibold flex items-center justify-center gap-2 lg:gap-2.5 hover:bg-[#87322A] transition-all duration-300 shadow-md hover:shadow-lg active:scale-[0.98]"
                                    >
                                        {addedId === product.id ? (
                                            <>
                                                <Check className="w-4 h-4 text-emerald-400" />
                                                Added to Bag
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                                <span className="truncate">Acquire Ritual • ₹{Math.round(Number(product.price))}</span>
                                            </>
                                        )}
                                    </button>

                                    <Link
                                        to={`/product/${product._id || product.id}`}
                                        className="flex h-11 w-11 sm:h-[46px] sm:w-[46px] lg:h-12 lg:w-12 shrink-0 items-center justify-center rounded-full border border-[#191614]/25 bg-white/60 backdrop-blur-sm text-[#191614] hover:border-[#87322A] hover:text-[#87322A] transition-colors active:scale-95"
                                        title="View product details"
                                    >
                                        <ArrowUpRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>
                            )
                        })}
                    </div>
                </div>

                {/* STAGE FOOTER / SCROLL HINT (Tablet & Desktop — zero overlap with mobile dock) */}
                <div className="hidden md:flex relative z-40 pb-4 lg:pb-5 px-8 lg:px-12 max-w-7xl mx-auto w-full items-center justify-between text-xs text-[#29221D]/65 shrink-0">
                    <div className="flex items-center gap-2">
                        <VedikaWordmark className="text-[16px]" />
                        <span className="opacity-40">—</span>
                        <span className="tracking-wider uppercase text-[10px] font-medium">
                            {stageProducts[activeProductIndex]?.volumeText}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 uppercase tracking-[0.2em] text-[10px] font-semibold text-[#8A6118]">
                        <span>Scroll to unveil next</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8A6118] animate-bounce" />
                    </div>
                </div>
            </div>
        </section>
    )
}
