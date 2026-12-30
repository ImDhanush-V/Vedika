import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ShoppingBag, Check, RotateCcw, ArrowRight } from 'lucide-react'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { useCart } from '@/context/CartContext'
import type { Product } from '@/types/product'

type FocusAnswer = 'skin' | 'hair' | 'both'
type GoalAnswer = 'glow' | 'nourish' | 'calm'
type TimeAnswer = 'morning' | 'evening' | 'both'

function pickRitual(focus: FocusAnswer, goal: GoalAnswer, catalog: Product[]): Product[] {
    const byTheme = (t: VedikaStoryProduct['theme']): Product => {
        const fallback = vedikaProducts.find((p) => p.theme === t) || vedikaProducts[0]
        const live = catalog.find(
            (p) =>
                (p as Partial<VedikaStoryProduct>).theme === t ||
                (p as Partial<{ legacyId?: number }>).legacyId === fallback.id
        )
        return live || fallback
    }

    if (focus === 'hair') {
        return goal === 'calm'
            ? [byTheme('hair-cleanser'), byTheme('hair-oil')]
            : [byTheme('hair-oil'), byTheme('hair-cleanser')]
    }
    if (focus === 'skin') {
        if (goal === 'glow') return [byTheme('kumkumadi'), byTheme('saffron-pack')]
        if (goal === 'calm') return [byTheme('aloe-gel'), byTheme('saffron-pack')]
        return [byTheme('aloe-gel'), byTheme('kumkumadi')]
    }
    // Complete hair + skin ritual
    return goal === 'glow'
        ? [byTheme('kumkumadi'), byTheme('hair-oil')]
        : [byTheme('aloe-gel'), byTheme('hair-oil')]
}

export function RitualQuizSection() {
    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts)
    const [step, setStep] = useState<0 | 1 | 2 | 3>(0)
    const [focus, setFocus] = useState<FocusAnswer>('skin')
    const [goal, setGoal] = useState<GoalAnswer>('glow')
    const [time, setTime] = useState<TimeAnswer>('evening')
    const [addedAll, setAddedAll] = useState(false)
    const { addToCart } = useCart()

    useEffect(() => {
        let active = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 15_000)
            .then((data) => {
                if (!active) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setCatalog(list)
            })
            .catch(() => {})
        return () => { active = false }
    }, [])

    const recommendation = pickRitual(focus, goal, catalog)
    const bundleTotal = recommendation.reduce((sum, p) => sum + Math.round(Number(p.price || 0)), 0)

    const handleAddBundle = () => {
        recommendation.forEach((product) => addToCart(product, 1))
        setAddedAll(true)
        setTimeout(() => setAddedAll(false), 2500)
    }

    const resetQuiz = () => {
        setStep(0)
        setAddedAll(false)
    }

    return (
        <section id="ritual-quiz" className="relative z-20 bg-[#F3EAD9]/70 py-20 sm:py-28 text-[#191614]">
            <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-10">
                <div className="mb-10 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#8A6118]">
                        Curated For You
                    </p>
                    <h2
                        className="mt-3 text-4xl sm:text-5xl font-medium"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Find Your Vedika Ritual
                    </h2>
                    <p className="mt-3 text-sm text-[#5C4E42]">
                        A bespoke Ayurvedic pairing, thoughtfully chosen for your skin and hair.
                    </p>
                </div>

                <div className="rounded-[2rem] border border-[#C69745]/35 bg-white p-6 sm:p-10 shadow-[0_24px_70px_rgba(25,22,20,0.08)]">
                    {/* Minimal Progress Dots */}
                    {step < 3 && (
                        <div className="mb-8 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6118]">
                            <span>Step {step + 1} of 3</span>
                            <div className="flex gap-1.5">
                                {[0, 1, 2].map((idx) => (
                                    <span
                                        key={idx}
                                        className={`h-1.5 rounded-full transition-all duration-300 ${
                                            idx === step
                                                ? 'w-8 bg-[#87322A]'
                                                : idx < step
                                                    ? 'w-4 bg-[#C69745]'
                                                    : 'w-4 bg-[#E5D8C3]'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    <AnimatePresence mode="wait">
                        {step === 0 && (
                            <motion.div
                                key="step-0"
                                initial={{ opacity: 0, x: 16 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -16 }}
                                transition={{ duration: 0.22 }}
                            >
                                <h3
                                    className="text-2xl sm:text-3xl font-medium"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    What are you caring for most today?
                                </h3>
                                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                                    {[
                                        { id: 'skin' as const, title: 'Skin & Glow', desc: 'Calm, hydrate & brighten' },
                                        { id: 'hair' as const, title: 'Hair & Scalp', desc: 'Strength, shine & soft roots' },
                                        { id: 'both' as const, title: 'Complete Ritual', desc: 'Head-to-toe Ayurvedic care' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setFocus(opt.id)
                                                setStep(1)
                                            }}
                                            className="group rounded-2xl border border-[#E5D8C3] bg-[#FAF5EE]/70 p-5 text-left transition-all duration-150 hover:border-[#87322A] hover:bg-white hover:shadow-md active:scale-[0.98]"
                                        >
                                            <p className="text-base font-semibold text-[#191614] group-hover:text-[#87322A]">
                                                {opt.title}
                                            </p>
                                            <p className="mt-1 text-xs text-[#5C4E42]">{opt.desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {step === 1 && (
                            <motion.div
                                key="step-1"
                                initial={{ opacity: 0, x: 16 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -16 }}
                                transition={{ duration: 0.22 }}
                            >
                                <h3
                                    className="text-2xl sm:text-3xl font-medium"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    Which result feels most important?
                                </h3>
                                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                                    {[
                                        { id: 'glow' as const, title: 'Radiant Glow', desc: 'Brighten dullness & even tone' },
                                        { id: 'nourish' as const, title: 'Deep Nourishment', desc: 'Soften dryness & restore richness' },
                                        { id: 'calm' as const, title: 'Cooling Calm', desc: 'Gentle soothing everyday balance' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setGoal(opt.id)
                                                setStep(2)
                                            }}
                                            className="group rounded-2xl border border-[#E5D8C3] bg-[#FAF5EE]/70 p-5 text-left transition-all duration-150 hover:border-[#87322A] hover:bg-white hover:shadow-md active:scale-[0.98]"
                                        >
                                            <p className="text-base font-semibold text-[#191614] group-hover:text-[#87322A]">
                                                {opt.title}
                                            </p>
                                            <p className="mt-1 text-xs text-[#5C4E42]">{opt.desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div
                                key="step-2"
                                initial={{ opacity: 0, x: 16 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -16 }}
                                transition={{ duration: 0.22 }}
                            >
                                <h3
                                    className="text-2xl sm:text-3xl font-medium"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    When do you prefer your ritual?
                                </h3>
                                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                                    {[
                                        { id: 'morning' as const, title: 'Morning Fresh', desc: 'Lightweight start to the day' },
                                        { id: 'evening' as const, title: 'Evening Unwind', desc: 'Unwind & deeply replenish' },
                                        { id: 'both' as const, title: 'Day & Night', desc: 'Full morning-to-night care' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setTime(opt.id)
                                                setStep(3)
                                            }}
                                            className="group rounded-2xl border border-[#E5D8C3] bg-[#FAF5EE]/70 p-5 text-left transition-all duration-150 hover:border-[#87322A] hover:bg-white hover:shadow-md active:scale-[0.98]"
                                        >
                                            <p className="text-base font-semibold text-[#191614] group-hover:text-[#87322A]">
                                                {opt.title}
                                            </p>
                                            <p className="mt-1 text-xs text-[#5C4E42]">{opt.desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div
                                key="step-3"
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.3 }}
                            >
                                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A6118]">
                                            <Sparkles className="h-3.5 w-3.5" />
                                            Recommended for {time === 'morning' ? 'Mornings' : time === 'evening' ? 'Evenings' : 'Day & Night'}
                                        </span>
                                        <h3
                                            className="mt-1 text-3xl font-medium"
                                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                        >
                                            Your Personalised Ritual Pairing
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={resetQuiz}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C4E42] hover:text-[#87322A]"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        Retake
                                    </button>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {recommendation.map((prod) => {
                                        const prodId = prod._id || prod.id
                                        const volume = (prod as Partial<VedikaStoryProduct>).volumeText
                                        const imgSrc = prod.image || '/images/1000078467.jpg'
                                        return (
                                            <Link
                                                key={String(prodId)}
                                                to={`/product/${prodId}`}
                                                className="group flex items-center gap-4 rounded-2xl border border-[#E5D8C3] bg-[#FAF5EE]/60 p-3.5 transition-all hover:border-[#C69745] hover:bg-white"
                                            >
                                                <picture className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EFE5D5]">
                                                    <source srcSet={imgSrc.replace(/\.(jpe?g|png)$/i, '.webp')} type="image/webp" />
                                                    <img
                                                        src={imgSrc}
                                                        alt={prod.name}
                                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                    />
                                                </picture>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A6118]">
                                                        {prod.category}{volume ? ` · ${volume}` : ''}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-sm font-semibold text-[#191614]">
                                                        {prod.name}
                                                    </p>
                                                    <p className="mt-1 text-sm font-bold text-[#87322A]">
                                                        ₹{Math.round(Number(prod.price || 0)).toLocaleString('en-IN')}
                                                    </p>
                                                </div>
                                            </Link>
                                        )
                                    })}
                                </div>

                                <div className="mt-7 flex flex-col items-center justify-between gap-4 border-t border-[#E5D8C3] pt-6 sm:flex-row">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.16em] text-[#5C4E42]">
                                            Complete 2-Step Ritual
                                        </p>
                                        <p className="text-2xl font-semibold text-[#191614]">
                                            ₹{bundleTotal.toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                    <div className="flex w-full sm:w-auto items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={handleAddBundle}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-[#87322A] px-7 py-3.5 text-sm font-semibold text-[#FAF5EE] shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98]"
                                        >
                                            {addedAll ? (
                                                <>
                                                    <Check className="h-4 w-4" />
                                                    Added Both to Cart
                                                </>
                                            ) : (
                                                <>
                                                    <ShoppingBag className="h-4 w-4" />
                                                    Add My Ritual
                                                </>
                                            )}
                                        </button>
                                        {addedAll && (
                                            <Link
                                                to="/cart"
                                                className="inline-flex items-center gap-1 rounded-full border border-[#C69745] px-4 py-3.5 text-xs font-semibold text-[#191614] hover:bg-[#FAF5EE]"
                                            >
                                                Cart
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </section>
    )
}
