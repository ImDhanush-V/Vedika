import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { StoryBackground } from './StoryBackground'
import { BotanicalLayer } from './BotanicalLayer'
import { vedikaProducts } from '@/data/products'
import { useCart } from '@/context/CartContext'
import { ShoppingBag, ArrowUpRight, Sparkles, Check } from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

export const ProductStage: React.FC = () => {
    const containerRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const { addToCart } = useCart()
    const [activeProductIndex, setActiveProductIndex] = useState(0)
    const [addedId, setAddedId] = useState<number | null>(null)

    const handleAddToCart = (product: typeof vedikaProducts[0]) => {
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

        const ctx = gsap.context(() => {
            // Master Scrubbed Timeline pinned to the viewport
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: container,
                    start: 'top top',
                    end: '+=500%',
                    pin: stage,
                    scrub: 1.2,
                    anticipatePin: 1,
                    onUpdate: (self) => {
                        // Determine active product index for UI indicator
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

            // Initial setup
            gsap.set([p2, p3, p4, p5], { opacity: 0, scale: 0.88, pointerEvents: 'none' })
            gsap.set([copy2, copy3, copy4, copy5], { opacity: 0, y: 40, filter: 'blur(8px)', pointerEvents: 'none' })
            gsap.set(p1, { opacity: 1, scale: 0.94, x: 0, y: 0, pointerEvents: 'auto' })
            gsap.set(copy1, { opacity: 1, y: 0, filter: 'blur(0px)', pointerEvents: 'auto' })

            // -------------------------------------------------------------
            // ACT 1: HAIR OIL (0.00 -> 0.20)
            // -------------------------------------------------------------
            // Product scales up gently and shifts right to stage center-right
            tl.to(p1, {
                scale: 1.04,
                x: 30,
                duration: 2,
                ease: 'power1.inOut'
            }, 0)

            // Features reveal sequentially with scroll
            tl.from(f1, {
                opacity: 0,
                x: -30,
                stagger: 0.8,
                duration: 1.5,
                ease: 'power1.out'
            }, 0.4)

            // Multi-plane parallax
            tl.to(botBg, { y: -40, duration: 4, ease: 'none' }, 0)
            tl.to(botMid, { y: -80, rotation: 5, duration: 4, ease: 'none' }, 0)
            tl.to(botFore, { y: -130, rotation: -10, duration: 4, ease: 'none' }, 0)

            // ACT 1 EXIT & HANDOFF TO ACT 2 (Overlap!)
            tl.to(p1, {
                x: -140,
                scale: 0.88,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 2.5)

            tl.to(copy1, {
                y: -50,
                opacity: 0,
                filter: 'blur(10px)',
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 2.5)

            // -------------------------------------------------------------
            // ACT 2: KUMKUMADI OIL (0.20 -> 0.40)
            // -------------------------------------------------------------
            // Background crossfades to saffron warmth
            tl.to(bg1, { opacity: 0, duration: 1.5 }, 2.5)
            tl.to(bg2, { opacity: 1, duration: 1.5 }, 2.5)

            // Kumkumadi enters from right as Hair Oil exits (Cinematic handoff)
            tl.fromTo(p2,
                { x: 140, scale: 0.88, opacity: 0 },
                { x: 0, scale: 1.05, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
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
                opacity: 0,
                x: 30,
                stagger: 0.8,
                duration: 1.5,
                ease: 'power1.out'
            }, 3.2)

            // Parallax shift for Act 2
            tl.to(botMid, { y: -160, rotation: -8, duration: 4, ease: 'none' }, 2.5)
            tl.to(botFore, { y: -240, rotation: 12, duration: 4, ease: 'none' }, 2.5)

            // ACT 2 EXIT & HANDOFF TO ACT 3
            tl.to(p2, {
                y: -100,
                scale: 0.9,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 5.5)

            tl.to(copy2, {
                y: -50,
                opacity: 0,
                filter: 'blur(10px)',
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 5.5)

            // -------------------------------------------------------------
            // ACT 3: HAIR CLEANSER (0.40 -> 0.60)
            // -------------------------------------------------------------
            // Background transitions to herbal green
            tl.to(bg2, { opacity: 0, duration: 1.5 }, 5.5)
            tl.to(bg3, { opacity: 1, duration: 1.5 }, 5.5)

            // Hair cleanser enters from bottom-right with subtle tilt
            tl.fromTo(p3,
                { y: 120, x: 50, rotation: -2, scale: 0.9, opacity: 0 },
                { y: 0, x: 20, rotation: 0, scale: 1.02, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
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
                opacity: 0,
                x: -30,
                stagger: 0.8,
                duration: 1.5,
                ease: 'power1.out'
            }, 6.2)

            // Parallax shift
            tl.to(botBg, { y: -120, duration: 4, ease: 'none' }, 5.5)
            tl.to(botMid, { y: -260, rotation: 10, duration: 4, ease: 'none' }, 5.5)
            tl.to(botFore, { y: -380, rotation: -15, duration: 4, ease: 'none' }, 5.5)

            // ACT 3 EXIT & HANDOFF TO ACT 4
            tl.to(p3, {
                x: 140,
                scale: 0.88,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 8.5)

            tl.to(copy3, {
                y: -50,
                opacity: 0,
                filter: 'blur(10px)',
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 8.5)

            // -------------------------------------------------------------
            // ACT 4: SAFFRON FACE PACK (0.60 -> 0.80)
            // -------------------------------------------------------------
            // Background transitions to rich burgundy/saffron
            tl.to(bg3, { opacity: 0, duration: 1.5 }, 8.5)
            tl.to(bg4, { opacity: 1, duration: 1.5 }, 8.5)

            // Face pack enters from below onto stone pedestal
            tl.fromTo(p4,
                { y: 130, scale: 0.9, opacity: 0 },
                { y: 0, scale: 1.04, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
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
                opacity: 0,
                x: -30,
                stagger: 0.8,
                duration: 1.5,
                ease: 'power1.out'
            }, 9.2)

            // Parallax shift
            tl.to(botMid, { y: -360, rotation: -12, duration: 4, ease: 'none' }, 8.5)
            tl.to(botFore, { y: -500, rotation: 18, duration: 4, ease: 'none' }, 8.5)

            // ACT 4 EXIT & HANDOFF TO ACT 5
            tl.to(p4, {
                x: -140,
                scale: 0.9,
                opacity: 0,
                duration: 1.8,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 11.5)

            tl.to(copy4, {
                y: -50,
                opacity: 0,
                filter: 'blur(10px)',
                duration: 1.6,
                ease: 'power2.inOut',
                pointerEvents: 'none'
            }, 11.5)

            // -------------------------------------------------------------
            // ACT 5: ALOE VERA SAFFRON GEL (0.80 -> 1.00)
            // -------------------------------------------------------------
            // Background transitions to aloe golden cream
            tl.to(bg4, { opacity: 0, duration: 1.5 }, 11.5)
            tl.to(bg5, { opacity: 1, duration: 1.5 }, 11.5)

            // Aloe gel enters gently from bottom
            tl.fromTo(p5,
                { y: 100, scale: 0.92, opacity: 0 },
                { y: 0, scale: 1.06, opacity: 1, duration: 2, ease: 'power2.out', pointerEvents: 'auto' },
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
                opacity: 0,
                x: 30,
                stagger: 0.8,
                duration: 1.5,
                ease: 'power1.out'
            }, 12.2)

            // Final settle before releasing stage
            tl.to(botFore, { y: -620, duration: 3, ease: 'none' }, 11.5)
        }, container)

        return () => {
            ctx.revert()
        }
    }, [])

    return (
        <section
            ref={containerRef}
            className="product-story relative w-full"
            style={{ height: '550vh' }}
        >
            {/* PINNED VIEWPORT STAGE */}
            <div
                ref={stageRef}
                className="product-stage relative w-full h-screen overflow-hidden flex flex-col justify-between"
            >
                {/* Dynamic Atmospheric Story Background */}
                <StoryBackground />

                {/* Multi-Plane 2.5D Botanical Parallax Layer */}
                <BotanicalLayer />

                {/* FLOATING RITUAL STEP INDICATOR */}
                <div className="relative z-40 pt-20 px-6 sm:px-12 max-w-7xl mx-auto w-full flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-[#C69745] animate-pulse" />
                        <p className="text-[11px] uppercase tracking-[0.25em] text-[#87322A] font-semibold">
                            The Ayurvedic Ritual
                        </p>
                    </div>

                    {/* Ritual progress pills */}
                    <div className="hidden sm:flex items-center gap-2">
                        {vedikaProducts.map((p, i) => (
                            <div
                                key={p.id}
                                className={`h-1 rounded-full transition-all duration-500 ${
                                    i === activeProductIndex
                                        ? 'w-10 bg-[#C69745]'
                                        : i < activeProductIndex
                                        ? 'w-4 bg-[#87322A]/40'
                                        : 'w-4 bg-[#191614]/15'
                                }`}
                                title={p.name}
                            />
                        ))}
                    </div>
                </div>

                {/* CENTER STAGE: PRODUCTS & EDITORIAL STORIES */}
                <div className="relative z-30 flex-1 max-w-7xl mx-auto w-full px-6 sm:px-12 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 py-6">
                    {/* LEFT / EDITORIAL STORY COLUMN (Cols 1-6) */}
                    <div className="relative lg:col-span-6 h-[420px] sm:h-[460px] flex items-center">
                        {vedikaProducts.map((product, idx) => (
                            <div
                                key={product.id}
                                id={`prod-copy-${idx}`}
                                className="absolute inset-0 flex flex-col justify-center will-change-transform"
                            >
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C69745]/15 border border-[#C69745]/30 text-[#87322A] text-[10px] tracking-[0.2em] uppercase font-medium w-fit mb-4">
                                    <Sparkles className="w-3 h-3 text-[#C69745]" />
                                    {product.badge}
                                </span>

                                <h2 className="text-3xl sm:text-5xl lg:text-6xl font-light text-[#191614] tracking-tight leading-[1.08] mb-3">
                                    {product.name}
                                </h2>

                                <p className="text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-[#A87528] mb-4">
                                    {product.headline}
                                </p>

                                <p className="text-sm sm:text-base text-[#29221D]/80 font-light leading-relaxed max-w-lg mb-6">
                                    {product.subheadline}
                                </p>

                                {/* Staggered Feature Reveal Rows */}
                                <div id={`feat-list-${idx}`} className="space-y-2.5 mb-8 max-w-md">
                                    {product.scrollyFeatures.map((feat, fIdx) => (
                                        <div
                                            key={fIdx}
                                            className="flex items-start gap-3 p-2.5 rounded-lg bg-white/40 backdrop-blur-sm border border-amber-900/10"
                                        >
                                            <div className="w-5 h-5 rounded-full bg-[#C69745]/20 flex items-center justify-center shrink-0 mt-0.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-[#A87528]" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-semibold text-[#191614] tracking-wide">
                                                    {feat.title}
                                                </h4>
                                                <p className="text-[11px] text-[#29221D]/75 leading-tight">
                                                    {feat.desc}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => handleAddToCart(product)}
                                        className="px-6 py-3 rounded-full bg-[#191614] text-[#FAF5EE] text-xs uppercase tracking-[0.15em] font-medium flex items-center gap-2.5 hover:bg-[#87322A] transition-all duration-300 shadow-md hover:shadow-lg active:scale-95"
                                    >
                                        {addedId === product.id ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                Added to Ritual
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag className="w-3.5 h-3.5" />
                                                Acquire Ritual • ₹{product.price}
                                            </>
                                        )}
                                    </button>

                                    <Link
                                        to={`/product/${product.id}`}
                                        className="p-3 rounded-full border border-[#191614]/20 text-[#191614] hover:border-[#C69745] hover:text-[#C69745] transition-colors"
                                        title="View botanical formulation"
                                    >
                                        <ArrowUpRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* RIGHT / 2.5D PRODUCT VISUAL STAGE (Cols 7-12) */}
                    <div className="relative lg:col-span-6 h-[400px] sm:h-[500px] lg:h-[560px] flex items-center justify-center">
                        {vedikaProducts.map((product, idx) => (
                            <div
                                key={product.id}
                                id={`prod-visual-${idx}`}
                                className="absolute inset-0 flex items-center justify-center will-change-transform"
                            >
                                {/* Subtle warm pedestal / halo glow */}
                                <div className="absolute bottom-6 w-3/4 h-8 bg-amber-950/20 rounded-full blur-xl transform scale-y-50" />

                                <div className="relative max-h-full max-w-[85%] sm:max-w-[75%] lg:max-w-[80%] rounded-2xl overflow-hidden shadow-2xl border border-amber-900/10">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="w-full h-full object-contain max-h-[500px]"
                                        loading={idx === 0 ? 'eager' : 'lazy'}
                                    />
                                    {/* Soft ambient gradient overlay to blend into stage */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* STAGE FOOTER / SCROLL HINT */}
                <div className="relative z-40 pb-6 px-6 sm:px-12 max-w-7xl mx-auto w-full flex items-center justify-between text-xs text-[#29221D]/60">
                    <div className="flex items-center gap-2">
                        <span className="text-[#C69745] font-serif italic text-sm">VEDIKA</span>
                        <span>—</span>
                        <span className="tracking-wider uppercase text-[10px]">
                            {vedikaProducts[activeProductIndex].volumeText}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 uppercase tracking-[0.2em] text-[10px] text-[#A87528]">
                        <span>Scroll to unveil next ritual</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#A87528] animate-bounce" />
                    </div>
                </div>
            </div>
        </section>
    )
}
