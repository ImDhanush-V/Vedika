/**
 * WhyVedika — Cinematic scroll story that follows the hero.
 *
 * Scroll choreography (500vh pinned):
 *   0–20%   Saffron threads build to full presence
 *  20–32%   "WHY" emerges — large serif, editorial
 *  32–42%   "VEDIKA" materialises beneath
 *  42–100%  5 brand reasons cycle sequentially
 *
 * Background evolves: warm cream → warm beige → light saffron
 */
import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* ─── Saffron Strand definitions (shared style with hero) ─── */
interface Strand {
    b: [number, number, number, number, number, number, number, number]
    w: number; r: number; g: number; b2: number
    threshold: number; layer: number
    driftX: number; driftY: number
}

const STRANDS: Strand[] = [
    { b:[0.05,0.18, 0.18,0.24, 0.30,0.16, 0.44,0.22], w:1.2, r:192,g:72,b2:22, threshold:0.00, layer:0, driftX:-8,  driftY:-4 },
    { b:[0.88,0.12, 0.76,0.20, 0.64,0.14, 0.52,0.20], w:1.0, r:185,g:80,b2:28, threshold:0.02, layer:0, driftX: 6,  driftY:-3 },
    { b:[0.02,0.52, 0.14,0.46, 0.26,0.54, 0.38,0.48], w:1.4, r:200,g:68,b2:18, threshold:0.04, layer:1, driftX:-14, driftY:-2 },
    { b:[0.92,0.44, 0.80,0.40, 0.68,0.46, 0.56,0.42], w:0.9, r:188,g:76,b2:24, threshold:0.06, layer:1, driftX:10,  driftY:-5 },
    { b:[0.14,0.74, 0.24,0.70, 0.36,0.76, 0.48,0.72], w:0.8, r:195,g:65,b2:20, threshold:0.08, layer:2, driftX:-8,  driftY: 4 },
    { b:[0.80,0.68, 0.70,0.64, 0.58,0.70, 0.46,0.66], w:1.3, r:180,g:85,b2:30, threshold:0.10, layer:1, driftX:12,  driftY:-2 },
    { b:[0.06,0.36, 0.18,0.32, 0.28,0.38, 0.40,0.34], w:1.0, r:198,g:70,b2:16, threshold:0.12, layer:0, driftX:-10, driftY:-4 },
    { b:[0.94,0.28, 0.84,0.26, 0.72,0.30, 0.60,0.27], w:0.7, r:190,g:78,b2:25, threshold:0.14, layer:0, driftX: 8,  driftY:-3 },
    { b:[0.18,0.88, 0.30,0.82, 0.42,0.88, 0.54,0.84], w:1.5, r:202,g:62,b2:18, threshold:0.16, layer:2, driftX:-12, driftY: 6 },
    { b:[0.78,0.82, 0.66,0.78, 0.54,0.84, 0.42,0.80], w:1.0, r:186,g:82,b2:28, threshold:0.18, layer:2, driftX:10,  driftY: 4 },
    { b:[0.34,0.06, 0.40,0.12, 0.48,0.08, 0.56,0.14], w:1.1, r:194,g:74,b2:22, threshold:0.08, layer:1, driftX:-6,  driftY:-8 },
    { b:[0.60,0.04, 0.68,0.10, 0.74,0.06, 0.82,0.12], w:0.8, r:182,g:88,b2:32, threshold:0.05, layer:1, driftX: 8,  driftY:-6 },
    { b:[0.00,0.90, 0.12,0.86, 0.22,0.92, 0.34,0.88], w:1.2, r:196,g:68,b2:20, threshold:0.10, layer:2, driftX:-10, driftY: 5 },
    { b:[0.96,0.80, 0.86,0.76, 0.76,0.82, 0.64,0.78], w:1.0, r:184,g:84,b2:26, threshold:0.07, layer:2, driftX:10,  driftY: 3 },
    { b:[0.42,0.96, 0.50,0.88, 0.56,0.94, 0.64,0.86], w:0.9, r:199,g:66,b2:17, threshold:0.13, layer:1, driftX:-4,  driftY: 8 },
    { b:[0.22,0.32, 0.32,0.28, 0.44,0.34, 0.56,0.30], w:0.8, r:205,g:60,b2:15, threshold:0.20, layer:0, driftX:-6,  driftY:-5 },
    { b:[0.70,0.54, 0.60,0.50, 0.50,0.56, 0.38,0.52], w:1.1, r:178,g:90,b2:35, threshold:0.15, layer:1, driftX: 8,  driftY:-3 },
    { b:[0.50,0.78, 0.58,0.74, 0.66,0.80, 0.76,0.76], w:0.7, r:192,g:72,b2:22, threshold:0.18, layer:2, driftX:-6,  driftY: 4 },
]

/* ─── Saffron Canvas ─── */
function SaffronLayer({ progressObj }: { progressObj: React.MutableRefObject<{ value: number }> }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let animId: number
        let W = 0, H = 0
        const resize = () => { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight }
        resize()
        window.addEventListener('resize', resize)

        const draw = () => {
            animId = requestAnimationFrame(draw)
            ctx.clearRect(0, 0, W, H)
            const prog = progressObj.current.value
            if (prog <= 0) return

            for (const s of STRANDS) {
                const local = Math.min(1, Math.max(0, (prog - s.threshold) / 0.30))
                if (local <= 0) continue
                const alpha = local * (s.layer === 2 ? 0.78 : s.layer === 1 ? 0.58 : 0.42)

                const ox = s.driftX * local, oy = s.driftY * local
                ctx.save()
                ctx.globalAlpha = alpha
                ctx.beginPath()
                ctx.moveTo(s.b[0]*W+ox, s.b[1]*H+oy)
                ctx.bezierCurveTo(s.b[2]*W+ox, s.b[3]*H+oy, s.b[4]*W+ox, s.b[5]*H+oy, s.b[6]*W+ox, s.b[7]*H+oy)
                ctx.strokeStyle = `rgb(${s.r},${s.g},${s.b2})`
                ctx.lineWidth = s.w * (1 + s.layer * 0.25)
                ctx.lineCap = 'round'
                ctx.stroke()
                ctx.restore()
            }
        }
        draw()

        return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
    }, [progressObj])

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 5 }}
            aria-hidden="true"
        />
    )
}

/* ─── Brand Reasons ─── */
const REASONS = [
    {
        num: '01',
        title: 'Rooted in Ayurveda',
        body: 'Five thousand years of botanical healing, distilled into every drop. We honour the ancient science of life.',
    },
    {
        num: '02',
        title: 'Authentic Botanical Ingredients',
        body: 'Wild-harvested herbs from Kashmir, Kerala and the Himalayan foothills — chosen with care, not compromise.',
    },
    {
        num: '03',
        title: 'Traditional Wisdom, Modern Rituals',
        body: 'Classical Vedic paka vidhi methods, simmered slowly to preserve the subtle energies that modern shortcuts destroy.',
    },
    {
        num: '04',
        title: 'Crafted with Intention',
        body: 'Free from parabens, sulfates, silicones and petrochemicals. What we leave out is as deliberate as what we put in.',
    },
    {
        num: '05',
        title: 'Beauty That Begins With Nature',
        body: 'Daily rituals that honour your skin, your roots, and your self. Because you deserve care that is truly natural.',
    },
]

export const WhyVedika: React.FC = () => {
    const containerRef = useRef<HTMLDivElement>(null)
    const stageRef     = useRef<HTMLDivElement>(null)
    const bgRef        = useRef<HTMLDivElement>(null)

    // Typographic elements
    const whyRef       = useRef<HTMLDivElement>(null)
    const vedikaRef    = useRef<HTMLDivElement>(null)

    // Reason elements (5)
    const reasonRefs   = useRef<(HTMLDivElement | null)[]>([])

    // Saffron progress
    const saffronProg  = useRef({ value: 0 })

    useEffect(() => {
        const container = containerRef.current
        const stage = stageRef.current
        if (!container || !stage) return

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

        const ctx = gsap.context(() => {
            /* ── Initial states ── */
            gsap.set(bgRef.current, { backgroundColor: '#ECD9BE' })
            gsap.set(whyRef.current,    { opacity: 0, y: 60, filter: 'blur(16px)' })
            gsap.set(vedikaRef.current, { opacity: 0, y: 40, filter: 'blur(12px)' })
            gsap.set(saffronProg.current, { value: 0 })
            reasonRefs.current.forEach((el) => {
                if (el) gsap.set(el, { opacity: 0, y: 50, filter: 'blur(10px)' })
            })

            /* ── Master scrubbed timeline ── */
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: container,
                    start: 'top top',
                    end: '+=480%',
                    pin: stage,
                    scrub: reduced ? 0 : 1.4,
                    anticipatePin: 1,
                },
            })

            /* 0–20%: Saffron builds */
            tl.to(saffronProg.current, { value: 1, ease: 'none', duration: 0.20 }, 0)
            tl.to(bgRef.current, {
                backgroundColor: '#E8D0B0',
                ease: 'none',
                duration: 0.20,
            }, 0)

            /* 20–32%: "WHY" emerges */
            tl.to(whyRef.current, {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                ease: 'power3.out',
                duration: reduced ? 0.05 : 0.12,
            }, 0.20)

            /* 32–44%: "VEDIKA" materialises */
            tl.to(vedikaRef.current, {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                ease: 'power3.out',
                duration: reduced ? 0.05 : 0.12,
            }, 0.32)
            tl.to(bgRef.current, {
                backgroundColor: '#E2C8A2',
                ease: 'none',
                duration: 0.12,
            }, 0.32)

            /* 42–100%: Five reasons cycle  (each ~11.6% of total) */
            const REASON_START = 0.44
            const SLOT = (1.0 - REASON_START) / REASONS.length  // ~0.112

            REASONS.forEach((_, i) => {
                const el = reasonRefs.current[i]
                if (!el) return

                const start = REASON_START + i * SLOT
                const enterDur  = reduced ? 0.02 : 0.05
                const holdDur   = SLOT - (reduced ? 0.04 : 0.09)
                const exitStart = start + enterDur + holdDur

                // WHY + VEDIKA begin to recede as reasons dominate
                if (i === 0) {
                    tl.to([whyRef.current, vedikaRef.current], {
                        opacity: 0.15,
                        y: -30,
                        ease: 'power2.in',
                        duration: enterDur,
                    }, start)
                }

                // Enter
                tl.to(el, {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    ease: 'power3.out',
                    duration: enterDur,
                }, start)

                // Exit (overlap with next enter)
                if (i < REASONS.length - 1) {
                    tl.to(el, {
                        opacity: 0,
                        y: -40,
                        filter: 'blur(6px)',
                        ease: 'power2.in',
                        duration: reduced ? 0.02 : 0.04,
                    }, exitStart)
                }

                // Subtle bg warm-up per reason
                tl.to(bgRef.current, {
                    backgroundColor: `hsl(${36 - i * 2}, ${52 + i * 2}%, ${80 - i * 2}%)`,
                    ease: 'none',
                    duration: SLOT,
                }, start)
            })

        }, containerRef)

        return () => ctx.revert()
    }, [])

    return (
        <div
            ref={containerRef}
            className="relative w-full"
            style={{ height: '580vh' }}
        >
            <div
                ref={stageRef}
                className="relative w-full overflow-hidden select-none"
                style={{ height: '100svh', minHeight: 640 }}
            >
                {/* Evolving warm background */}
                <div
                    ref={bgRef}
                    className="absolute inset-0 z-0"
                    style={{ backgroundColor: '#ECD9BE', willChange: 'background-color' }}
                />

                {/* Warm radial glow */}
                <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1]"
                    style={{
                        width: '70vw', height: '70vh',
                        background: 'radial-gradient(ellipse, rgba(198,151,69,0.20) 0%, rgba(240,215,160,0.10) 50%, transparent 75%)',
                        filter: 'blur(60px)',
                    }}
                    aria-hidden="true"
                />

                {/* Saffron strands canvas */}
                <SaffronLayer progressObj={saffronProg} />

                {/* ─────────────────────────────────────────
                    Center composition:
                    WHY (large) / VEDIKA / Reason
                ───────────────────────────────────────── */}
                <div className="absolute inset-0 z-[20] flex flex-col items-center justify-center text-center px-6">

                    {/* WHY */}
                    <div
                        ref={whyRef}
                        className="leading-none"
                        style={{ willChange: 'transform, opacity, filter' }}
                    >
                        <span
                            className="font-serif text-[#191614] block"
                            style={{
                                fontSize: 'clamp(80px, 16vw, 240px)',
                                fontWeight: 300,
                                letterSpacing: '-0.03em',
                                lineHeight: 1,
                            }}
                        >
                            WHY
                        </span>
                    </div>

                    {/* VEDIKA — sits just below WHY */}
                    <div
                        ref={vedikaRef}
                        className="mt-2 leading-none"
                        style={{ willChange: 'transform, opacity, filter' }}
                    >
                        <span
                            className="font-serif block"
                            style={{
                                fontSize: 'clamp(28px, 5.5vw, 80px)',
                                fontWeight: 300,
                                letterSpacing: '0.18em',
                                background: 'linear-gradient(120deg, #9B6B1F 0%, #C69745 35%, #E8B840 55%, #C69745 75%, #9B6B1F 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text',
                                backgroundSize: '220% auto',
                                animation: 'whyGoldSweep 4.5s linear infinite',
                            }}
                        >
                            VEDIKA
                        </span>
                        <p
                            className="mt-4 text-[#29221D]/60 font-light"
                            style={{ fontSize: 'clamp(12px, 1.3vw, 16px)', letterSpacing: '0.2em', textTransform: 'uppercase' }}
                        >
                            Pure Ayurveda. Everyday Wellness.
                        </p>
                    </div>

                    {/* Divider rule between WHY VEDIKA and reasons */}
                    <div
                        className="w-16 h-px my-6"
                        style={{ background: 'linear-gradient(90deg, transparent, #C69745, transparent)' }}
                    />

                    {/* Five Reasons — stacked, only one visible at a time */}
                    <div className="relative" style={{ height: 'clamp(160px, 22vh, 260px)', width: '100%', maxWidth: '640px' }}>
                        {REASONS.map((r, i) => (
                            <div
                                key={r.num}
                                ref={(el) => { reasonRefs.current[i] = el }}
                                className="absolute inset-0 flex flex-col items-center justify-center"
                                style={{ willChange: 'transform, opacity, filter' }}
                            >
                                {/* Number */}
                                <span
                                    className="font-serif text-[#C69745] block mb-2"
                                    style={{ fontSize: 'clamp(10px, 1.1vw, 14px)', letterSpacing: '0.3em' }}
                                >
                                    {r.num}
                                </span>

                                {/* Title */}
                                <h3
                                    className="font-serif text-[#191614]"
                                    style={{
                                        fontSize: 'clamp(22px, 3.5vw, 48px)',
                                        fontWeight: 300,
                                        lineHeight: 1.15,
                                        letterSpacing: '-0.01em',
                                        marginBottom: '1rem',
                                    }}
                                >
                                    {r.title}
                                </h3>

                                {/* Body */}
                                <p
                                    className="text-[#29221D]/72 font-light leading-relaxed max-w-md"
                                    style={{ fontSize: 'clamp(13px, 1.3vw, 17px)' }}
                                >
                                    {r.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Progress dots (bottom) */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[40] flex gap-2 pointer-events-none">
                    {REASONS.map((r) => (
                        <div
                            key={r.num}
                            className="w-1 h-1 rounded-full bg-[#C69745]/40"
                        />
                    ))}
                </div>
            </div>

            <style>{`
                @keyframes whyGoldSweep {
                    0%   { background-position: 200% center; }
                    100% { background-position: -200% center; }
                }
            `}</style>
        </div>
    )
}
