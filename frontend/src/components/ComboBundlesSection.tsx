import { useState } from 'react'
import { ShoppingBag, Check, Sparkles, Tag, Copy } from 'lucide-react'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { useCart } from '@/context/CartContext'

interface RitualBundle {
    id: string
    name: string
    tagline: string
    themes: VedikaStoryProduct['theme'][]
    couponCode: string
    discountPercent: number
    maxDiscount: number
    badge: string
}

const RITUAL_BUNDLES: RitualBundle[] = [
    {
        id: 'hair-revival-duo',
        name: 'Hair Revival Duo',
        tagline: 'Nourish roots & gently cleanse for stronger, shinier hair.',
        themes: ['hair-oil', 'hair-cleanser'],
        couponCode: 'VEDIKA10',
        discountPercent: 10,
        maxDiscount: 200,
        badge: 'Save 10%',
    },
    {
        id: 'sacred-glow-duo',
        name: 'Sacred Glow Duo',
        tagline: 'Evening saffron elixir paired with our weekly radiance pack.',
        themes: ['kumkumadi', 'saffron-pack'],
        couponCode: 'VEDIKA10',
        discountPercent: 10,
        maxDiscount: 200,
        badge: 'Save 10%',
    },
    {
        id: 'complete-vedika-trio',
        name: 'Complete Vedika Trio',
        tagline: 'Our most-loved hair & skin essentials together in one ritual.',
        themes: ['hair-oil', 'kumkumadi', 'aloe-gel'],
        couponCode: 'AYURVEDA',
        discountPercent: 15,
        maxDiscount: 300,
        badge: 'Best Value · 15% Off',
    },
]

export function ComboBundlesSection() {
    const { addToCart } = useCart()
    const [addedBundleId, setAddedBundleId] = useState<string | null>(null)
    const [copiedCode, setCopiedCode] = useState<string | null>(null)

    const resolveProducts = (themes: VedikaStoryProduct['theme'][]) =>
        themes
            .map((theme) => vedikaProducts.find((p) => p.theme === theme))
            .filter((p): p is VedikaStoryProduct => Boolean(p))

    const handleCopy = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        setTimeout(() => setCopiedCode(null), 2000)
    }

    const handleAddBundle = (bundle: RitualBundle) => {
        const items = resolveProducts(bundle.themes)
        items.forEach((product) => addToCart(product, 1))
        navigator.clipboard?.writeText(bundle.couponCode).catch(() => {})
        setAddedBundleId(bundle.id)
        setTimeout(() => setAddedBundleId(null), 2600)
    }

    return (
        <section className="mt-16 pt-12 border-t border-[#E5D8C3] dark:border-gray-800">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A6118] dark:text-[#E2BE74]">
                        <Sparkles className="h-3.5 w-3.5" />
                        Curated Ritual Kits
                    </p>
                    <h2
                        className="mt-1.5 text-3xl sm:text-4xl font-semibold text-[#191614] dark:text-white"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Save More with Paired Rituals
                    </h2>
                </div>
                <p className="text-xs text-[#5C4E42] dark:text-white/60 max-w-xs">
                    Add a kit and apply its copied code at checkout to unlock your bundle savings.
                </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
                {RITUAL_BUNDLES.map((bundle) => {
                    const bundleProducts = resolveProducts(bundle.themes)
                    const mrpTotal = bundleProducts.reduce((sum, p) => sum + p.price, 0)
                    const savings = Math.min(
                        bundle.maxDiscount,
                        Math.round((mrpTotal * bundle.discountPercent) / 100)
                    )
                    const finalPrice = mrpTotal - savings
                    const isAdded = addedBundleId === bundle.id

                    return (
                        <div
                            key={bundle.id}
                            className="flex flex-col justify-between rounded-2xl border border-[#E5D8C3] dark:border-gray-800 bg-white dark:bg-[#1A1715] p-5 shadow-sm transition-all duration-200 hover:border-[#C69745]/70 hover:shadow-md"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <span className="rounded-full bg-[#87322A]/10 dark:bg-[#87322A]/25 px-3 py-1 text-[11px] font-semibold text-[#87322A] dark:text-[#F6D5D1]">
                                        {bundle.badge}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(bundle.couponCode)}
                                        className="inline-flex items-center gap-1 rounded-full border border-[#C69745]/45 bg-[#FAF5EE] dark:bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8A6118] dark:text-[#E2BE74] hover:border-[#87322A]"
                                        title={`Copy code ${bundle.couponCode}`}
                                    >
                                        <Tag className="h-3 w-3" />
                                        {copiedCode === bundle.couponCode ? 'Copied' : bundle.couponCode}
                                        <Copy className="h-2.5 w-2.5" />
                                    </button>
                                </div>

                                {/* Overlapping Product Thumbnails */}
                                <div className="flex items-center -space-x-3 mb-4">
                                    {bundleProducts.map((prod) => (
                                        <picture
                                            key={prod.id}
                                            className="h-16 w-16 overflow-hidden rounded-xl border-2 border-white dark:border-[#1A1715] bg-[#FAF5EE] shadow-sm"
                                        >
                                            <source
                                                srcSet={prod.image.replace(/\.(jpe?g|png)$/i, '.webp')}
                                                type="image/webp"
                                            />
                                            <img
                                                src={prod.image}
                                                alt={prod.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                            />
                                        </picture>
                                    ))}
                                </div>

                                <h3
                                    className="text-2xl font-semibold text-[#191614] dark:text-white"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    {bundle.name}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-[#5C4E42] dark:text-white/65">
                                    {bundle.tagline}
                                </p>
                                <p className="mt-2.5 text-[11px] font-medium text-[#191614]/70 dark:text-white/70">
                                    Includes: {bundleProducts.map((p) => p.name.replace('Vedika ', '')).join(' + ')}
                                </p>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#E5D8C3]/80 dark:border-gray-800">
                                <div className="flex items-baseline justify-between mb-3">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-xl font-bold text-[#87322A] dark:text-[#E2BE74]">
                                            ₹{finalPrice}
                                        </span>
                                        <span className="text-xs line-through text-[#8C7B6B]">
                                            ₹{mrpTotal}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                        Save ₹{savings}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleAddBundle(bundle)}
                                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#191614] dark:bg-[#C69745] py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF5EE] dark:text-[#191614] transition-all duration-150 hover:bg-[#87322A] dark:hover:bg-[#E2BE74] active:scale-[0.98]"
                                >
                                    {isAdded ? (
                                        <>
                                            <Check className="h-4 w-4" />
                                            Added · Code {bundle.couponCode} Copied
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingBag className="h-4 w-4" />
                                            Add Kit &amp; Copy Code
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>
        </section>
    )
}
