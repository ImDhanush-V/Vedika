import React, { useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const founderPortraits = [
    {
        id: 'saree',
        label: 'Founder',
        src: '/images/bhanu-saree.jpg',
        webp: '/images/bhanu-saree.webp',
        alt: 'Dr. Bhanupriya — Founder of Vedika in sage green saree',
        position: 'object-top',
    },
    {
        id: 'clinical',
        label: 'Clinical',
        src: '/images/bhanu.jpg',
        webp: '/images/bhanu.webp',
        alt: 'Dr. Bhanupriya, BAMS MPH — Founder of Vedika',
        position: 'object-top',
    },
]

const sacredIngredients = [
    'Amla',
    'Bhringraj',
    'Brahmi',
    'Hibiscus',
    'Methi',
    'Saffron',
    'Aloe Vera',
    'Kumkumadi herbs',
]

/* ── Saffron strand canvas for "Why Vedika" band ──────────────────────
   Draws thin bezier strands resembling real saffron stigmas, plus
   a gentle scatter of gold dust particles.                            */
function WhySaffronParticles() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        let id: number, W = 0, H = 0
        const resize = () => { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight }
        resize()
        window.addEventListener('resize', resize)

        // Pre-defined saffron strand bezier control points (normalised 0–1)
        type Strand = { b: number[]; w: number; a: number; spd: number; ph: number }
        const strands: Strand[] = [
            { b: [0.04, 0.15, 0.12, 0.22, 0.22, 0.14, 0.34, 0.20], w: 1.2, a: 0.72, spd: 0.8, ph: 0.0 },
            { b: [0.82, 0.08, 0.74, 0.16, 0.64, 0.10, 0.52, 0.18], w: 1.0, a: 0.65, spd: 1.1, ph: 0.5 },
            { b: [0.06, 0.55, 0.16, 0.48, 0.28, 0.56, 0.40, 0.50], w: 1.4, a: 0.80, spd: 0.7, ph: 1.2 },
            { b: [0.88, 0.48, 0.78, 0.44, 0.68, 0.50, 0.56, 0.45], w: 1.1, a: 0.70, spd: 0.9, ph: 0.3 },
            { b: [0.14, 0.78, 0.24, 0.72, 0.36, 0.80, 0.48, 0.74], w: 0.9, a: 0.60, spd: 1.2, ph: 0.8 },
            { b: [0.76, 0.72, 0.66, 0.68, 0.54, 0.74, 0.42, 0.70], w: 1.3, a: 0.75, spd: 0.6, ph: 1.5 },
            { b: [0.30, 0.05, 0.38, 0.12, 0.46, 0.07, 0.56, 0.13], w: 0.8, a: 0.55, spd: 1.3, ph: 0.2 },
            { b: [0.60, 0.90, 0.68, 0.84, 0.76, 0.91, 0.86, 0.85], w: 1.0, a: 0.65, spd: 1.0, ph: 1.0 },
            { b: [0.02, 0.36, 0.10, 0.30, 0.20, 0.38, 0.32, 0.32], w: 1.1, a: 0.68, spd: 0.85, ph: 0.6 },
            { b: [0.90, 0.28, 0.80, 0.24, 0.70, 0.30, 0.58, 0.26], w: 0.9, a: 0.60, spd: 1.15, ph: 1.8 },
            { b: [0.18, 0.92, 0.28, 0.86, 0.38, 0.93, 0.50, 0.88], w: 1.2, a: 0.72, spd: 0.7, ph: 0.4 },
            { b: [0.94, 0.85, 0.84, 0.80, 0.74, 0.86, 0.62, 0.82], w: 1.0, a: 0.65, spd: 1.0, ph: 1.1 },
        ]

        // Gold dust particles
        const dustCount = window.innerWidth < 768 ? 22 : 45
        type Dust = { x: number; y: number; r: number; dx: number; dy: number; a: number; ad: number; s: number }
        const dust: Dust[] = Array.from({ length: dustCount }, () => ({
            x: Math.random() * (W || 800), y: Math.random() * (H || 600),
            r: Math.random() * 1.3 + 0.2,
            dx: (Math.random() - 0.5) * 0.18, dy: -(Math.random() * 0.22 + 0.03),
            a: Math.random() * 0.45 + 0.08, ad: Math.random() > 0.5 ? 1 : -1, s: Math.random() * 0.003 + 0.001,
        }))

        let elapsed = 0
        const draw = () => {
            id = requestAnimationFrame(draw)
            elapsed += 0.008
            ctx.clearRect(0, 0, W, H)

            // Saffron strands with breathing opacity
            for (const s of strands) {
                const alpha = s.a * (0.72 + 0.28 * Math.sin(elapsed * s.spd + s.ph))
                ctx.save()
                ctx.globalAlpha = alpha
                ctx.beginPath()
                ctx.moveTo(s.b[0] * W, s.b[1] * H)
                ctx.bezierCurveTo(s.b[2] * W, s.b[3] * H, s.b[4] * W, s.b[5] * H, s.b[6] * W, s.b[7] * H)
                ctx.strokeStyle = 'rgb(192,72,22)'
                ctx.lineWidth = s.w
                ctx.lineCap = 'round'
                ctx.stroke()
                ctx.restore()
            }

            // Gold dust
            for (const p of dust) {
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
                ctx.fillStyle = `rgba(198,151,69,${p.a * 0.52})`; ctx.fill()
                p.x += p.dx; p.y += p.dy; p.a += p.ad * p.s
                if (p.a > 0.55 || p.a < 0.04) p.ad *= -1
                if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W }
                if (p.x < 0) p.x = W; if (p.x > W) p.x = 0
            }
        }
        draw()
        return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize) }
    }, [])
    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ mixBlendMode: 'multiply' }}
            aria-hidden="true"
        />
    )
}

export const PhilosophySection: React.FC = () => {
    const sectionRef = useRef<HTMLDivElement>(null)
    const founderColLeftRef = useRef<HTMLDivElement>(null)
    const founderColRightRef = useRef<HTMLDivElement>(null)

    const [activePortrait, setActivePortrait] = useState(0)
    const [portraitPaused, setPortraitPaused] = useState(false)

    // Gently alternate between Founder saree portrait & clinical white-coat portrait
    useEffect(() => {
        if (portraitPaused) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const id = window.setInterval(() => {
            setActivePortrait((prev) => (prev + 1) % founderPortraits.length)
        }, 3800)
        return () => window.clearInterval(id)
    }, [portraitPaused])

    // Why Vedika elements
    const whySectionRef = useRef<HTMLDivElement>(null)
    const whyLabelRef = useRef<HTMLSpanElement>(null)
    const whyTitleRef = useRef<HTMLHeadingElement>(null)
    const whyBodyRef = useRef<HTMLDivElement>(null)
    const ingredientBoxRef = useRef<HTMLDivElement>(null)

    // Vision
    const visionRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const isMobile = window.innerWidth < 768

        const ctx = gsap.context(() => {
            if (reduced) {
                gsap.set(
                    [
                        founderColLeftRef.current,
                        founderColRightRef.current,
                        whyLabelRef.current,
                        whyTitleRef.current,
                        whyBodyRef.current,
                        ingredientBoxRef.current,
                    ],
                    { opacity: 1, x: 0, y: 0, filter: 'none' }
                )
                if (visionRef.current) {
                    gsap.set(visionRef.current.querySelectorAll('.vision-anim'), { opacity: 1, y: 0 })
                }
                return
            }

            /* ── 1. Founder columns fade in on scroll ── */
            if (founderColLeftRef.current) {
                gsap.fromTo(founderColLeftRef.current,
                    { opacity: 0, x: isMobile ? 0 : -40, y: isMobile ? 28 : 0 },
                    {
                        opacity: 1, x: 0, y: 0, duration: isMobile ? 0.8 : 1.0, ease: 'power3.out',
                        scrollTrigger: { trigger: founderColLeftRef.current, start: 'top 86%', once: true },
                    }
                )
            }
            if (founderColRightRef.current) {
                gsap.fromTo(founderColRightRef.current,
                    { opacity: 0, x: isMobile ? 0 : 40, y: isMobile ? 28 : 0 },
                    {
                        opacity: 1, x: 0, y: 0, duration: isMobile ? 0.8 : 1.0, ease: 'power3.out', delay: isMobile ? 0.05 : 0.12,
                        scrollTrigger: { trigger: founderColRightRef.current, start: 'top 86%', once: true },
                    }
                )
            }

            /* ── 2. "Why Vedika" — master timeline triggered on section entry ── */
            if (whySectionRef.current) {
                // Step 0: make sure everything starts invisible (GSAP set, no CSS class)
                gsap.set([whyLabelRef.current, whyTitleRef.current, whyBodyRef.current, ingredientBoxRef.current],
                    { opacity: 0 }
                )
                gsap.set(whyTitleRef.current, { y: 24, filter: isMobile ? 'none' : 'blur(10px)' })
                gsap.set(whyLabelRef.current, { y: 12 })

                const wTl = gsap.timeline({
                    scrollTrigger: {
                        trigger: whySectionRef.current,
                        start: isMobile ? 'top 84%' : 'top 72%',
                        once: true,
                    },
                    defaults: { ease: 'power3.out' },
                })

                // Saffron label slides up
                wTl.to(whyLabelRef.current, { opacity: 1, y: 0, duration: 0.55 })

                // Big heading materialises from blur
                wTl.to(whyTitleRef.current,
                    { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.85 },
                    '-=0.2'
                )

                // Body text and ingredient box fade in
                wTl.to(whyBodyRef.current, { opacity: 1, duration: 0.6 }, '-=0.3')
                wTl.to(ingredientBoxRef.current, { opacity: 1, duration: 0.5 }, '-=0.2')

                // Ingredient pills stagger in
                wTl.fromTo(
                    ingredientBoxRef.current!.querySelectorAll('.ing-pill'),
                    { opacity: 0, scale: 0.8, y: 8 },
                    {
                        opacity: 1, scale: 1, y: 0,
                        duration: 0.35, stagger: 0.05, ease: 'back.out(1.4)',
                    },
                    '-=0.3'
                )
            }

            /* ── 3. Vision block ── */
            if (visionRef.current) {
                gsap.set(visionRef.current.querySelectorAll('.vision-anim'), { opacity: 0, y: 24 })
                gsap.to(visionRef.current.querySelectorAll('.vision-anim'), {
                    opacity: 1, y: 0,
                    duration: 0.8, stagger: 0.1, ease: 'power3.out',
                    scrollTrigger: { trigger: visionRef.current, start: 'top 85%', once: true },
                })
            }

        }, sectionRef)

        return () => ctx.revert()
    }, [])

    return (
        <section
            ref={sectionRef}
            id="philosophy"
            className="relative bg-[#FAF5EE] border-t border-[#EAD3A8]/40 overflow-hidden"
        >
            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0">
                <div className="absolute top-1/4 right-0 translate-x-1/3 w-[600px] h-[600px] rounded-full bg-[#F4E5C8]/40 blur-3xl" />
                <div className="absolute bottom-1/3 left-0 -translate-x-1/3 w-[500px] h-[500px] rounded-full bg-[#E8F0E4]/30 blur-3xl" />
            </div>

            {/* ══════════════════════════════════════
                1. FOUNDER STORY
            ══════════════════════════════════════ */}
            <div className="relative py-20 sm:py-32 z-10">
                <div className="max-w-7xl mx-auto px-6 sm:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

                        {/* Left: Founder Photo Showcase (Saree + Clinical Portraits) */}
                        <div ref={founderColLeftRef} className="lg:col-span-5 relative" style={{ opacity: 0 }}>
                            <div
                                className="relative mx-auto max-w-[420px]"
                                onMouseEnter={() => setPortraitPaused(true)}
                                onMouseLeave={() => setPortraitPaused(false)}
                            >
                                <div className="relative rounded-3xl overflow-hidden aspect-[4/5] bg-gradient-to-br from-[#F4E5C8] to-[#EAD3A8] shadow-2xl border border-[#C69745]/30">
                                    {founderPortraits.map((portrait, idx) => (
                                        <picture
                                            key={portrait.id}
                                            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-out ${
                                                idx === activePortrait ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                            }`}
                                        >
                                            <source srcSet={portrait.webp} type="image/webp" />
                                            <img
                                                src={portrait.src}
                                                alt={portrait.alt}
                                                className={`w-full h-full object-cover ${portrait.position}`}
                                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                                            />
                                        </picture>
                                    ))}
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#191614]/82 via-[#191614]/15 to-transparent pointer-events-none" />
                                    <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-white">
                                        <div>
                                            <p className="font-serif text-2xl font-light">Dr. Bhanupriya</p>
                                            <p className="text-[11px] uppercase tracking-[0.2em] text-[#EAD3A8] mt-1 font-medium">
                                                BAMS • MPH • Founder of Vedika
                                            </p>
                                        </div>
                                        <div
                                            className="flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-md p-1 border border-[#EAD3A8]/30 shrink-0"
                                            role="tablist"
                                            aria-label="Founder portraits"
                                        >
                                            {founderPortraits.map((p, idx) => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={idx === activePortrait}
                                                    onClick={() => setActivePortrait(idx)}
                                                    className={`px-2.5 py-1 rounded-full text-[9px] uppercase tracking-[0.14em] font-semibold transition-all duration-300 ${
                                                        idx === activePortrait
                                                            ? 'bg-[#EAD3A8] text-[#191614]'
                                                            : 'text-[#FAF5EE]/75 hover:text-white'
                                                    }`}
                                                >
                                                    {p.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="absolute right-2 sm:-right-6 top-4 sm:top-8 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl backdrop-blur-md border bg-[#FAF5EE]/95 border-[#C69745]/40 shadow-xl">
                                    <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#87322A] font-semibold">Ayurvedic Medicine</p>
                                    <p className="text-[9px] sm:text-[10px] text-[#A87528] font-medium">&amp; Public Health Science</p>
                                </div>

                                <div className="absolute left-2 sm:-left-6 bottom-24 sm:bottom-16 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl backdrop-blur-md border bg-[#191614]/90 border-[#C69745]/30 text-white shadow-xl">
                                    <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C69745] mb-1" />
                                    <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#FAF5EE]/80">Evidence-Based</p>
                                    <p className="text-[10px] sm:text-[11px] font-serif text-[#C69745]">Holistic Wellness</p>
                                </div>
                            </div>
                        </div>

                        {/* Right: Founder Narrative */}
                        <div ref={founderColRightRef} className="lg:col-span-7" style={{ opacity: 0 }}>
                            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-[#87322A] font-semibold mb-4">
                                🌸 OUR FOUNDER
                            </span>
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-light text-[#191614] tracking-tight font-serif mb-6 leading-tight">
                                A Journey from Ayurveda &amp; Public Health to Natural Wellness
                            </h2>

                            <div className="space-y-4 text-[#29221D]/85 text-sm sm:text-[15px] font-light leading-relaxed">
                                <p>
                                    Vedika was founded by <strong className="font-semibold text-[#191614]">Dr. Bhanupriya</strong>, a healthcare professional with a background in Ayurvedic medicine and public health.
                                </p>
                                <p>
                                    With a <strong className="font-semibold text-[#191614]">Bachelor of Ayurvedic Medicine and Surgery (BAMS)</strong> and a <strong className="font-semibold text-[#191614]">Master of Public Health (MPH)</strong>, her professional journey has brought together two important perspectives — the traditional knowledge of Ayurveda and the evidence-based approach of public health.
                                </p>
                                <p>
                                    Her experience in healthcare and research, including working on clinical research projects, strengthened her interest in preventive health, holistic wellness, and responsible healthcare practices.
                                </p>
                                <p>
                                    Over time, this passion developed into a vision to create a brand that brings the principles of Ayurveda into everyday self-care. That vision became <strong className="font-semibold text-[#191614]">Vedika</strong>.
                                </p>
                            </div>

                            <blockquote className="mt-8 p-6 rounded-2xl bg-white/60 border-l-4 border-[#C69745] shadow-sm">
                                <p className="font-serif text-lg sm:text-xl text-[#191614] italic leading-relaxed">
                                    "Vedika is more than a beauty brand for me. It is my way of bringing the goodness of Ayurveda into everyday life — simply, thoughtfully and beautifully."
                                </p>
                                <footer className="mt-3 text-xs uppercase tracking-[0.2em] text-[#87322A] font-semibold">
                                    — Dr. Bhanupriya, Founder of Vedika
                                </footer>
                            </blockquote>
                        </div>
                    </div>
                </div>
            </div>

            {/* ══════════════════════════════════════
                2. WHY VEDIKA? — Saffron-lit reveal
            ══════════════════════════════════════ */}
            <div
                ref={whySectionRef}
                className="relative py-20 sm:py-28 border-t border-[#EAD3A8]/40 overflow-hidden"
            >
                {/* Floating gold particles */}
                <WhySaffronParticles />

                {/* Warm radial glow centred above the heading */}
                <div
                    className="absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none"
                    style={{
                        width: '720px', height: '380px',
                        background: 'radial-gradient(ellipse at 50% 0%, rgba(198,151,69,0.28) 0%, rgba(247,225,150,0.12) 50%, transparent 75%)',
                        filter: 'blur(36px)',
                    }}
                    aria-hidden="true"
                />

                <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-12 text-center">

                    {/* Label */}
                    <span
                        ref={whyLabelRef}
                        className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#87322A] font-semibold mb-5"
                        style={{ opacity: 0 }}
                    >
                        🌿 WHY VEDIKA?
                    </span>

                    {/* Main heading with animated gold shimmer on last two words */}
                    <h3
                        ref={whyTitleRef}
                        className="block text-4xl sm:text-5xl lg:text-[3.8rem] font-light font-serif text-[#191614] mb-7 leading-tight"
                        style={{ opacity: 0, willChange: 'transform, opacity, filter' }}
                    >
                        Because self-care should{' '}
                        <em
                            className="not-italic"
                            style={{
                                background: 'linear-gradient(100deg, #9B6B1F 0%, #C69745 30%, #F0D080 55%, #C69745 70%, #9B6B1F 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text',
                                backgroundSize: '220% auto',
                                animation: 'vedikaGoldSweep 4s linear infinite',
                            }}
                        >
                            feel natural.
                        </em>
                    </h3>

                    {/* Body paragraph */}
                    <div ref={whyBodyRef} style={{ opacity: 0 }}>
                        <p className="text-sm sm:text-[15px] text-[#29221D]/80 font-light max-w-2xl mx-auto leading-relaxed mb-10">
                            At Vedika, we believe beauty is not just about appearance. It is about caring for yourself consistently and naturally. We focus on creating products that fit easily into modern routines while celebrating India's rich Ayurvedic heritage.
                        </p>
                    </div>

                    {/* Ingredient pill cloud */}
                    <div
                        ref={ingredientBoxRef}
                        className="p-6 sm:p-8 rounded-3xl bg-white/70 backdrop-blur-sm border border-[#C69745]/30 shadow-sm max-w-3xl mx-auto"
                        style={{ opacity: 0 }}
                    >
                        <p className="text-[11px] uppercase tracking-[0.22em] text-[#87322A] font-semibold mb-5">
                            Our formulations are inspired by traditional Ayurvedic ingredients
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                            {sacredIngredients.map((ing) => (
                                <span
                                    key={ing}
                                    className="ing-pill px-4 py-2 rounded-full text-xs sm:text-sm font-serif bg-[#FAF5EE] text-[#191614] border border-[#C69745]/35 shadow-sm hover:border-[#87322A] hover:text-[#87322A] transition-colors cursor-default"
                                >
                                    {ing}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* ══════════════════════════════════════
                3. OUR VISION
            ══════════════════════════════════════ */}
            <div
                ref={visionRef}
                className="py-16 sm:py-24 border-t border-[#EAD3A8]/40 bg-[#191614] text-[#FAF5EE]"
            >
                <div className="max-w-4xl mx-auto px-6 sm:px-12 text-center">
                    <span className="vision-anim inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#C69745]/30 text-[#C69745] text-[11px] uppercase tracking-[0.25em] font-medium mb-6">
                        ✨ OUR VISION
                    </span>
                    <h3 className="vision-anim text-2xl sm:text-4xl font-light font-serif text-[#FAF5EE] mb-6 leading-snug">
                        To make authentic, Ayurveda-inspired self-care accessible to every home.
                    </h3>
                    <p className="vision-anim text-sm sm:text-base text-[#FAF5EE]/75 font-light leading-relaxed max-w-2xl mx-auto mb-8">
                        Vedika aims to build a wellness community where traditional wisdom meets modern lifestyles — helping people reconnect with simple, mindful and natural self-care.
                    </p>
                    <div className="vision-anim pt-6 border-t border-white/10 inline-block">
                        <p className="font-serif text-2xl tracking-[0.16em] text-[#C69745]">VEDIKA</p>
                        <p className="text-[11px] uppercase tracking-[0.22em] text-[#FAF5EE]/60 font-light mt-1">
                            Pure Ayurveda. Everyday Wellness.
                        </p>
                    </div>
                </div>
            </div>

            {/* Gold sweep animation for the heading highlight */}
            <style>{`
                @keyframes vedikaGoldSweep {
                    0%   { background-position: 200% center; }
                    100% { background-position: -200% center; }
                }
            `}</style>
        </section>
    )
}
