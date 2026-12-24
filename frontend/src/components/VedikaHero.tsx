/**
 * VedikaHero — Cinematic scroll-driven hero featuring authentic Vedika Aloe Vera Saffron Gel
 *
 * Requirements:
 * 1. Smooth landing entrance: Jar smoothly glides up from depth/below into crisp view as curtain lifts.
 * 2. Background VEDIKA watermark stays ethereal, golden, and never dark (opacity <= 0.08).
 * 3. VEDIKA heading clearly visible ABOVE the image; jar is sized appropriately (560px max) with elegant overlap.
 * 4. 1%–100% Luxury loading screen with progress line and smooth curtain reveal.
 * 5. Values remain hidden at start/reload and enter sequentially on scroll.
 */
import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* ─── Floating Saffron & Botanical Particle Canvas ─── */
function SaffronBotanicalAmbient() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const c = canvasRef.current
        if (!c) return
        const ctx = c.getContext('2d')
        if (!ctx) return

        let id: number
        let W = 0, H = 0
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
            color: string
        }

        const isSmallScreen = window.innerWidth < 768
        const particleCount = isSmallScreen ? 18 : 36

        const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
            type: i % 3 === 0 ? 'strand' : 'glow',
            x: Math.random() * (W || 1200),
            y: Math.random() * (H || 800),
            len: Math.random() * 18 + 10,
            curve: (Math.random() - 0.5) * 12,
            angle: Math.random() * Math.PI * 2,
            speedY: -(Math.random() * 0.35 + 0.08),
            speedX: (Math.random() - 0.5) * 0.22,
            rotSpeed: (Math.random() - 0.5) * 0.012,
            opacity: Math.random() * 0.45 + 0.15,
            color: i % 3 === 0 ? '#C43D2A' : '#D4A017',
        }))

        const draw = () => {
            id = requestAnimationFrame(draw)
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
                    ctx.arc(p.x, p.y, Math.random() * 1.5 + 0.6, 0, Math.PI * 2)
                    ctx.fillStyle = `rgba(198, 151, 69, ${p.opacity * 0.6})`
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
            cancelAnimationFrame(id)
            window.removeEventListener('resize', resize)
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-[4]"
            style={{ mixBlendMode: 'multiply' }}
            aria-hidden="true"
        />
    )
}

/* ─── The 5 Core Values (Headings Only) ─── */
interface ValueItem {
    id: string
    title: string
}

const VALUES: ValueItem[] = [
    { id: 'v1', title: '🌿 Ayurvedic Inspiration' },
    { id: 'v2', title: '🤍 Quality First' },
    { id: 'v3', title: '✨ Simple Self-Care' },
    { id: 'v4', title: '🌱 Nature Inspired' },
    { id: 'v5', title: '🇮🇳 Made in India' },
]

export const VedikaHero: React.FC = () => {
    /* Preloader 1–100% state */
    const [pct, setPct] = useState(0)
    const [preloaderDone, setPreloaderDone] = useState(false)
    const preloaderRef = useRef<HTMLDivElement>(null)

    /* Stage references */
    const containerRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const jarWrapperRef = useRef<HTMLDivElement>(null)
    const jarInnerRef = useRef<HTMLDivElement>(null)
    const goldSheenRef = useRef<HTMLDivElement>(null)
    const heroHeaderRef = useRef<HTMLDivElement>(null)
    const watermarkRef = useRef<HTMLDivElement>(null)
    const valuesListRef = useRef<HTMLDivElement>(null)
    const valueRowRefs = useRef<(HTMLDivElement | null)[]>([])
    const saffronSweepRef = useRef<HTMLDivElement>(null)

    /* ── 1. Preloader Progression (1–100%) ── */
    useEffect(() => {
        if (!preloaderDone) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [preloaderDone])

    useEffect(() => {
        const timer = setInterval(() => {
            setPct((prev) => {
                if (prev >= 100) {
                    clearInterval(timer)
                    return 100
                }
                return Math.min(100, prev + Math.floor(Math.random() * 16) + 10)
            })
        }, 45)
        return () => clearInterval(timer)
    }, [])

    /* ── 2. Curtain Wipe & Smooth Post-Load Landing Entrance ── */
    useEffect(() => {
        if (pct < 100) return
        const t = setTimeout(() => {
            if (preloaderRef.current) {
                gsap.to(preloaderRef.current, {
                    yPercent: -100,
                    duration: 1.15,
                    ease: 'expo.inOut',
                    onStart: () => {
                        const isPhone = window.innerWidth < 768
                        // Smooth animation: Jar glides up gracefully from below as curtain rises
                        if (jarWrapperRef.current) {
                            gsap.fromTo(
                                jarWrapperRef.current,
                                { scale: 0.78, y: isPhone ? 55 : 90, opacity: 0, filter: isPhone ? 'none' : 'blur(16px)' },
                                { scale: 1.0, y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.25, delay: 0.1, ease: 'power3.out' }
                            )
                        }
                        // VEDIKA heading glides gently down into view above the jar
                        if (heroHeaderRef.current) {
                            gsap.fromTo(
                                heroHeaderRef.current,
                                { opacity: 0, y: -22, filter: isPhone ? 'none' : 'blur(6px)' },
                                { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.05, delay: 0.25, ease: 'power3.out' }
                            )
                        }
                        // Antique gold lid catches specular sheen sweep right as it settles
                        if (goldSheenRef.current) {
                            gsap.fromTo(
                                goldSheenRef.current,
                                { xPercent: -120, opacity: 0 },
                                {
                                    xPercent: 130,
                                    opacity: 0.85,
                                    duration: 0.95,
                                    delay: 0.7,
                                    ease: 'power2.inOut',
                                    onComplete: () => {
                                        if (goldSheenRef.current) {
                                            gsap.to(goldSheenRef.current, { opacity: 0, duration: 0.2 })
                                        }
                                    },
                                }
                            )
                        }
                    },
                    onComplete: () => {
                        setPreloaderDone(true)
                        requestAnimationFrame(() => ScrollTrigger.refresh())
                    },
                })
            }
        }, 150)
        return () => clearTimeout(t)
    }, [pct])

    /* ── 3. Scroll Choreography (Engages seamlessly after landing) ── */
    useEffect(() => {
        if (!preloaderDone) return
        const container = containerRef.current
        const stage = stageRef.current
        if (!container || !stage) return

        ScrollTrigger.config({ ignoreMobileResize: true })
        const mm = gsap.matchMedia()

        const buildTimeline = (isMobile: boolean) => {
            /* Initial Setup for Scroll (Jar is settled below heading) */
            gsap.set(jarWrapperRef.current, {
                scale: 1.0,
                x: 0,
                y: 0,
                rotation: 0,
                opacity: 1.0,
                transformPerspective: 1200,
                transformOrigin: '50% 50%',
            })

            gsap.set(jarInnerRef.current, {
                rotateY: 0,
                rotateX: 0,
                transformPerspective: 1200,
            })

            gsap.set(goldSheenRef.current, {
                xPercent: -120,
                opacity: 0,
            })

            gsap.set(heroHeaderRef.current, {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
            })

            // Watermark stays ethereal and light, never dark
            gsap.set(watermarkRef.current, {
                opacity: 0.045,
                scale: 1.0,
            })

            // Values list container starts hidden
            gsap.set(valuesListRef.current, {
                opacity: 0,
            })

            valueRowRefs.current.forEach((el) => {
                if (el) {
                    gsap.set(el, {
                        opacity: 0,
                        x: isMobile ? 0 : -30,
                        y: isMobile ? 16 : 0,
                        scale: 0.96,
                        filter: isMobile ? 'none' : 'blur(5px)',
                    })
                }
            })

            if (saffronSweepRef.current) {
                gsap.set(saffronSweepRef.current, {
                    xPercent: -100,
                    opacity: 0,
                })
            }

            /* Master Scrubbed Timeline at normal, comfortable viewing speed */
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: container,
                    start: 'top top',
                    end: isMobile ? '+=260%' : '+=330%',
                    pin: stage,
                    scrub: isMobile ? 0.8 : 1.0,
                    anticipatePin: 1,
                },
            })

            /* ── 0%–14%: Hero Header Fades Gently as Scroll Begins ── */
            tl.to(heroHeaderRef.current, {
                opacity: 0,
                y: -25,
                filter: isMobile ? 'none' : 'blur(5px)',
                ease: 'power2.in',
                duration: 0.14,
            }, 0)

            /* ── 14%–32%: 3D Turn & Gold Lid Sheen Catch ── */
            tl.to(jarInnerRef.current, {
                rotateY: isMobile ? 8 : 12,
                rotateX: 2,
                duration: 0.18,
                ease: 'power1.inOut',
            }, 0.14)

            tl.to(jarWrapperRef.current, {
                scale: isMobile ? 1.03 : 1.05,
                duration: 0.18,
                ease: 'power1.inOut',
            }, 0.14)

            tl.to(goldSheenRef.current, {
                xPercent: 140,
                opacity: 0.95,
                duration: 0.15,
                ease: 'power2.inOut',
            }, 0.16)
            tl.to(goldSheenRef.current, {
                opacity: 0,
                duration: 0.05,
            }, 0.31)

            /* ── 32%–46%: Product shifts smoothly (to right on desktop, to upper stage on phone) ── */
            const shiftX = isMobile ? 0 : (window.innerWidth * 0.22)
            const shiftY = isMobile ? -Math.round(stage.clientHeight * 0.23) : 0

            tl.to(jarWrapperRef.current, {
                x: shiftX,
                y: shiftY,
                scale: isMobile ? 0.62 : 1.0,
                duration: 0.14,
                ease: 'power2.out',
            }, 0.32)

            tl.to(jarInnerRef.current, {
                rotateY: isMobile ? 0 : 4,
                rotateX: 0,
                duration: 0.14,
                ease: 'power2.out',
            }, 0.32)

            // Values list container appears
            tl.to(valuesListRef.current, {
                opacity: 1,
                duration: 0.06,
            }, 0.34)

            /* ── 46%–74%: Features appear gracefully on scroll ── */
            const triggerPoints = [0.46, 0.52, 0.58, 0.64, 0.70]
            valueRowRefs.current.forEach((el, index) => {
                if (!el) return
                const enterAt = triggerPoints[index]
                tl.to(el, {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                    filter: 'blur(0px)',
                    duration: 0.08,
                    ease: 'power3.out',
                }, enterAt)
            })

            /* ── 74%–100%: Jar settles with depth & saffron sweep ── */
            const deepX = isMobile ? 0 : (shiftX + 45)
            const deepY = isMobile ? shiftY - 6 : 0
            tl.to(jarWrapperRef.current, {
                x: deepX,
                y: deepY,
                scale: isMobile ? 0.58 : 0.94,
                rotation: 2,
                duration: 0.22,
                ease: 'power1.inOut',
            }, 0.74)

            if (saffronSweepRef.current) {
                tl.to(saffronSweepRef.current, {
                    xPercent: 120,
                    opacity: 0.7,
                    duration: 0.22,
                    ease: 'power2.out',
                }, 0.75)
                tl.to(saffronSweepRef.current, {
                    opacity: 0,
                    duration: 0.08,
                }, 0.92)
            }

            // Soft transition out toward next section
            tl.to(valuesListRef.current, {
                opacity: isMobile ? 0.85 : 0.6,
                duration: 0.12,
                ease: 'power1.in',
            }, 0.90)
        }

        mm.add('(min-width: 768px)', () => {
            buildTimeline(false)
        })

        mm.add('(max-width: 767px)', () => {
            buildTimeline(true)
        })

        return () => mm.revert()
    }, [preloaderDone])

    return (
        <>
            {/* ── 1%–100% Luxury Loading Page ── */}
            <div
                ref={preloaderRef}
                className={`fixed inset-0 z-[100] flex flex-col items-center justify-between py-10 px-5 sm:py-12 sm:px-8 select-none ${preloaderDone ? 'pointer-events-none hidden' : ''}`}
                style={{
                    background: 'radial-gradient(ellipse at 50% 30%, #F9F2E7 0%, #F5ECE0 60%, #EBDCC8 100%)',
                    willChange: 'transform',
                }}
            >
                <div className="w-full flex justify-between text-[10px] uppercase tracking-[0.28em] text-[#87322A]/80 font-medium">
                    <span>VEDIKA AYURVEDA</span>
                    <span>SACRED BOTANICALS</span>
                </div>

                <div className="flex flex-col items-center gap-6 text-center">
                    {/* Glowing Sacred Emblem */}
                    <div className="relative w-20 h-20 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border border-[#C69745]/35 animate-ping" style={{ animationDuration: '2.4s' }} />
                        <div className="w-16 h-16 rounded-full border border-[#C69745]/60 bg-[#FAF5EE] flex items-center justify-center shadow-md">
                            <span className="text-2xl text-[#C69745]">✦</span>
                        </div>
                    </div>
                    <div>
                        <h2 className="font-serif text-5xl sm:text-6xl tracking-[0.18em] text-[#191614] font-light">VEDIKA</h2>
                        <p className="text-[11px] uppercase tracking-[0.3em] text-[#87322A] mt-2 font-medium">
                            Ancient Ayurvedic beauty rituals
                        </p>
                    </div>
                    <div className="w-52 h-[2px] bg-[#C69745]/25 rounded-full overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{
                                width: `${pct}%`,
                                background: 'linear-gradient(90deg, #87322A, #C69745, #D4A017)',
                            }}
                        />
                    </div>
                </div>

                <div className="text-[12px] font-mono tracking-widest text-[#87322A] font-semibold">{pct}%</div>
            </div>

            {/* ── Scroll Container (Normal comfortable viewing pace) ── */}
            <div ref={containerRef} className="relative w-full h-[300vh] md:h-[380vh]">

                {/* ── Pinned Viewport Stage ── */}
                <div
                    ref={stageRef}
                    className="relative w-full h-[100svh] min-h-[540px] sm:min-h-[640px] overflow-hidden select-none"
                    style={{
                        backgroundColor: '#FAF5EE',
                    }}
                >
                    {/* Warm beige / cream environment */}
                    <div
                        className="absolute inset-0 z-0"
                        style={{
                            background: 'radial-gradient(ellipse at 50% 48%, #FAF5EE 0%, #F5ECE0 50%, #EBDBC7 100%)',
                        }}
                    />

                    {/* Soft golden light center bloom */}
                    <div
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1]"
                        style={{
                            width: 'clamp(380px, 68vw, 980px)',
                            height: 'clamp(380px, 68vw, 980px)',
                            background: 'radial-gradient(circle, rgba(198,151,69,0.16) 0%, rgba(245,236,224,0.10) 50%, transparent 72%)',
                            filter: 'blur(56px)',
                        }}
                        aria-hidden="true"
                    />

                    {/* Subtle botanical greenery blurs on sides */}
                    <div
                        className="absolute inset-y-0 left-0 w-[24%] pointer-events-none z-[2]"
                        style={{
                            background: 'radial-gradient(ellipse at 0% 50%, rgba(105,145,72,0.10) 0%, transparent 70%)',
                            filter: 'blur(42px)',
                        }}
                        aria-hidden="true"
                    />
                    <div
                        className="absolute inset-y-0 right-0 w-[24%] pointer-events-none z-[2]"
                        style={{
                            background: 'radial-gradient(ellipse at 100% 45%, rgba(180,50,30,0.06) 0%, transparent 70%)',
                            filter: 'blur(45px)',
                        }}
                        aria-hidden="true"
                    />

                    {/* Floating ambient saffron strands & gold particles */}
                    <SaffronBotanicalAmbient />

                    {/* VEDIKA subtle background watermark (Light & ethereal, never dark) */}
                    <div
                        ref={watermarkRef}
                        className="absolute inset-0 flex items-center justify-center pointer-events-none z-[3] overflow-hidden"
                        aria-hidden="true"
                    >
                        <span
                            className="font-serif tracking-[0.10em] whitespace-nowrap text-[#C69745]/[0.07] leading-none select-none"
                            style={{
                                fontSize: 'clamp(110px, 21vw, 340px)',
                                fontWeight: 300,
                            }}
                        >
                            VEDIKA
                        </span>
                    </div>

                    {/* ── HERO HEADER (Clearly visible above the image) ── */}
                    <div
                        ref={heroHeaderRef}
                        className="absolute top-[74px] sm:top-[13%] md:top-[14%] inset-x-0 z-[25] flex flex-col items-center text-center pointer-events-none px-6"
                        style={{ willChange: 'transform, opacity, filter' }}
                    >
                        <h1
                            className="font-serif text-[#191614] tracking-[0.16em] uppercase font-light leading-none"
                            style={{ fontSize: 'clamp(34px, 5vw, 68px)' }}
                        >
                            VEDIKA
                        </h1>
                        <div className="w-14 h-px bg-[#C69745]/50 my-2" />
                        <p
                            className="font-serif italic text-[#29221D]/75 font-light"
                            style={{ fontSize: 'clamp(13px, 1.3vw, 18px)' }}
                        >
                            Ancient Ayurvedic beauty rituals
                        </p>
                    </div>

                    {/* ── VALUES (Bottom stack on phone, Left column on desktop) ── */}
                    <div
                        ref={valuesListRef}
                        className="absolute z-[30] pointer-events-none left-4 right-4 bottom-[9%] top-auto md:bottom-auto md:right-auto md:left-[7%] lg:left-[9%] md:top-1/2 md:-translate-y-1/2 md:max-w-[420px]"
                        style={{ opacity: 0, willChange: 'opacity' }}
                    >
                        <div className="mb-2.5 md:mb-4 text-center md:text-left">
                            <span className="text-[9px] uppercase tracking-[0.28em] text-[#87322A] font-bold">
                                OUR CORE FOUNDATION
                            </span>
                            <h2
                                className="font-serif text-[#191614] font-light leading-tight mt-0.5 md:mt-1"
                                style={{ fontSize: 'clamp(19px, 2.2vw, 30px)' }}
                            >
                                Conscious Formulations
                            </h2>
                            <div className="w-12 h-[1.5px] bg-[#C69745]/70 mt-1.5 md:mt-2 mx-auto md:mx-0" />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:gap-2 md:gap-3.5">
                            {VALUES.map((item, index) => (
                                <div
                                    key={item.id}
                                    ref={(el) => { valueRowRefs.current[index] = el }}
                                    className="flex items-center justify-center md:justify-start px-3.5 py-2 sm:py-2.5 md:px-4 md:py-3 rounded-xl border border-[#C69745]/25 bg-[#FAF5EE]/90 backdrop-blur-md shadow-[0_4px_22px_rgba(135,50,42,0.07)] hover:border-[#C69745]/45 transition-colors"
                                    style={{
                                        opacity: 0,
                                        willChange: 'transform, opacity, filter',
                                    }}
                                >
                                    <h3
                                        className="font-serif text-[#191614] font-medium leading-snug tracking-tight"
                                        style={{ fontSize: 'clamp(14px, 1.4vw, 20px)' }}
                                    >
                                        {item.title}
                                    </h3>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ── HERO PRODUCT (Sized proportionally, overlapping below the VEDIKA heading) ── */}
                    <div
                        ref={jarWrapperRef}
                        className="absolute inset-0 z-[15] flex items-center justify-center pt-20 sm:pt-28 md:pt-36 pointer-events-none"
                        style={{ willChange: 'transform, opacity, filter' }}
                    >
                        {/* Scaled container that elegantly overlaps below the heading */}
                        <div
                            ref={jarInnerRef}
                            className="relative flex items-center justify-center w-[clamp(220px,62vw,320px)] md:w-[clamp(320px,45vw,680px)] max-w-[88vw]"
                            style={{
                                willChange: 'transform',
                            }}
                        >
                            {/* Stone Pedestal Soft Drop Shadow & Ambient Reflection */}
                            <div
                                className="absolute -bottom-7 left-1/2 -translate-x-1/2 w-[86%] h-14 pointer-events-none"
                                style={{
                                    background: 'radial-gradient(ellipse at 50% 50%, rgba(110,60,20,0.32) 0%, rgba(198,151,69,0.15) 45%, transparent 75%)',
                                    filter: 'blur(20px)',
                                }}
                            />

                            {/* The Real Vedika Hero Photograph */}
                            <div
                                className="relative rounded-2xl md:rounded-3xl overflow-hidden shadow-[0_24px_64px_-16px_rgba(110,50,20,0.28)] border border-[#C69745]/25 bg-[#FAF5EE]"
                            >
                                <img
                                    src="/images/hero.jpg"
                                    alt="Vedika Aloe Vera Saffron Gel"
                                    className="w-full h-auto block object-cover"
                                    style={{
                                        filter: 'contrast(1.02) saturate(1.04)',
                                    }}
                                />

                                {/* Gold Lid Specular Highlight Sweep (14%–32%) */}
                                <div
                                    ref={goldSheenRef}
                                    className="absolute top-0 inset-x-0 h-[26%] pointer-events-none"
                                    style={{
                                        background: 'linear-gradient(110deg, transparent 15%, rgba(255,255,255,0.78) 45%, rgba(255,238,180,0.95) 52%, transparent 68%)',
                                        mixBlendMode: 'overlay',
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Saffron threads & botanical sweep element */}
                    <div
                        ref={saffronSweepRef}
                        className="absolute inset-y-0 left-0 w-full pointer-events-none z-[35] flex items-center justify-center overflow-hidden"
                        aria-hidden="true"
                    >
                        <div
                            className="w-[120%] h-48 -rotate-12"
                            style={{
                                background: 'radial-gradient(ellipse at 50% 50%, rgba(196,61,42,0.18) 0%, rgba(212,160,23,0.12) 40%, transparent 75%)',
                                filter: 'blur(32px)',
                            }}
                        />
                    </div>

                    {/* ── Bottom Scroll Indicator ── */}
                    <div
                        className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-[40] flex flex-col items-center gap-1.5 sm:gap-2 pointer-events-none"
                        aria-hidden="true"
                    >
                        <span className="text-[9px] uppercase tracking-[0.32em] text-[#87322A]/75 font-semibold whitespace-nowrap">
                            Scroll to explore
                        </span>
                        <div
                            className="w-px h-5 sm:h-8 rounded-full"
                            style={{
                                background: 'linear-gradient(to bottom, rgba(135,50,42,0.7), transparent)',
                                animation: 'heroScrollPulse 1.9s ease-in-out infinite',
                            }}
                        />
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes heroScrollPulse {
                    0%, 100% { opacity: 0.45; transform: scaleY(0.9); }
                    50% { opacity: 1; transform: scaleY(1.2); }
                }
            `}</style>
        </>
    )
}
