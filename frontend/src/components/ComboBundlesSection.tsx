import { useEffect, useState } from 'react'
import { ShoppingBag, Check, Tag, Copy } from 'lucide-react'
import { vedikaProducts, type VedikaStoryProduct } from '@/data/products'
import { useCart } from '@/context/CartContext'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import type { Product } from '@/types/product'

interface RitualBundle {
    id: string
    name: string
    tagline: string
    themes: VedikaStoryProduct['theme'][]
    couponCode: string
    discountType: 'percentage' | 'fixed'
    discountValue: number
    maxDiscount?: number
    badge: string
}

const RITUAL_BUNDLES: RitualBundle[] = [
    {
        id: 'hair-revival-duo',
        name: 'Hair Revival Duo',
        tagline: 'Nourish roots & gently cleanse for stronger, shinier hair.',
        themes: ['hair-oil', 'hair-cleanser'],
        couponCode: 'VEDIKA10',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscount: 200,
        badge: 'Save 10%',
    },
    {
        id: 'golden-glow-duo',
        name: 'Golden Glow Duo',
        tagline: 'Kumkumadi evening elixir paired with cooling saffron hydration.',
        themes: ['kumkumadi', 'aloe-gel'],
        couponCode: 'WELCOME100',
        discountType: 'fixed',
        discountValue: 100,
        badge: '₹100 Off',
    },
    {
        id: 'radiance-care-duo',
        name: 'Radiance Care Duo',
        tagline: 'Daily soothing saffron gel paired with our brightening face pack.',
        themes: ['aloe-gel', 'saffron-pack'],
        couponCode: 'VEDIKA10',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscount: 200,
        badge: 'Save 10%',
    },
]

const fmtPrice = (val: number) => `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`

export function ComboBundlesSection() {
    const { addToCart } = useCart()
    const [liveCatalog, setLiveCatalog] = useState<Product[]>(vedikaProducts)
    const [addedBundleId, setAddedBundleId] = useState<string | null>(null)
    const [copiedCode, setCopiedCode] = useState<string | null>(null)

    // Always pull live product names, prices & stock from PostgreSQL
    useEffect(() => {
        let active = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 15_000)
            .then((data) => {
                if (!active) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setLiveCatalog(list)
            })
            .catch(() => {})
        return () => {
            active = false
        }
    }, [])

    const resolveProducts = (themes: VedikaStoryProduct['theme'][]): Product[] =>
        themes
            .map((theme) => {
                const live = liveCatalog.find(
                    (p) => (p as Partial<VedikaStoryProduct>).theme === theme
                )
                if (live) return live
                const fallback = vedikaProducts.find((p) => p.theme === theme)
                if (!fallback) return undefined
                // Also match by legacyId in case Admin renamed the product
                return (
                    liveCatalog.find(
                        (p) => p.legacyId !== undefined && Number(p.legacyId) === fallback.id
                    ) || fallback
                )
            })
            .filter((p): p is Product => Boolean(p))

    const handleCopy = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        window.setTimeout(() => setCopiedCode(null), 2000)
    }

    const handleAddBundle = (bundle: RitualBundle) => {
        const items = resolveProducts(bundle.themes)
        if (items.some((p) => (p.stock ?? 1) === 0)) return
        items.forEach((product) => addToCart(product, 1, undefined, undefined, undefined, { openDrawer: false }))
        navigator.clipboard?.writeText(bundle.couponCode).catch(() => {})
        setAddedBundleId(bundle.id)
        window.setTimeout(() => setAddedBundleId(null), 2600)
    }

    return (
        <section className="mt-16 pt-12 border-t border-[#E3D5BE] dark:border-white/10">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74]">
                        Paired Rituals
                    </p>
                    <h2
                        className="mt-1.5 text-3xl sm:text-4xl font-medium text-[#191614] dark:text-white"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Save More Together
                    </h2>
                </div>
                <p className="text-xs text-[#6A5B4E] dark:text-white/60 max-w-xs">
                    Each duo adds the individual bottles to your bag and copies the matching savings code.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {RITUAL_BUNDLES.map((bundle) => {
                    const bundleProducts = resolveProducts(bundle.themes)
                    const mrpTotal = bundleProducts.reduce((sum, p) => sum + Number(p.price || 0), 0)
                    const savings =
                        bundle.discountType === 'fixed'
                            ? Math.min(mrpTotal, bundle.discountValue)
                            : Math.min(
                                  bundle.maxDiscount ?? mrpTotal,
                                  Math.round((mrpTotal * bundle.discountValue) / 100)
                              )
                    const finalPrice = Math.max(0, mrpTotal - savings)
                    const outOfStock = bundleProducts.some((p) => (p.stock ?? 1) === 0)
                    const isAdded = addedBundleId === bundle.id

                    return (
                        <div
                            key={bundle.id}
                            className="flex flex-col justify-between border-t border-[#E3D5BE] dark:border-white/10 pt-5 md:border-t-0 md:border-l md:first:border-l-0 md:pl-6 md:first:pl-0 md:pt-0"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#87322A] dark:text-[#E2BE74]">
                                        {bundle.badge}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(bundle.couponCode)}
                                        className="inline-flex items-center gap-1 rounded-full border border-[#C69745]/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8A6118] dark:text-[#E2BE74] hover:border-[#87322A] transition-colors"
                                        title={`Copy code ${bundle.couponCode}`}
                                    >
                                        <Tag className="h-3 w-3" />
                                        {copiedCode === bundle.couponCode ? 'Copied' : bundle.couponCode}
                                        <Copy className="h-2.5 w-2.5" />
                                    </button>
                                </div>

                                <div className="flex items-center -space-x-3 mb-4">
                                    {bundleProducts.map((prod) => (
                                        <div
                                            key={String(prod._id || prod.id || prod.name)}
                                            className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#FAF5EE] dark:border-[#12100E] bg-[#EFE4D4]"
                                        >
                                            <img
                                                src={prod.image}
                                                alt={prod.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                                onError={(e) => { e.currentTarget.src = '/images/logo.jpg' }}
                                            />
                                        </div>
                                    ))}
                                </div>

                                <h3
                                    className="text-2xl font-medium text-[#191614] dark:text-white"
                                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                >
                                    {bundle.name}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-[#6A5B4E] dark:text-white/65">
                                    {bundle.tagline}
                                </p>
                                <p className="mt-2.5 text-[11px] text-[#7A6A5C] dark:text-white/60">
                                    {bundleProducts.map((p) => p.name.replace(/^Vedika\s+/i, '')).join(' + ')}
                                </p>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#E3D5BE]/70 dark:border-white/10">
                                <div className="flex items-baseline justify-between mb-3">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-xl font-semibold text-[#191614] dark:text-white tabular-nums">
                                            {fmtPrice(finalPrice)}
                                        </span>
                                        <span className="text-xs line-through text-[#9C8C7C] tabular-nums">
                                            {fmtPrice(mrpTotal)}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                        Save {fmtPrice(savings)}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    disabled={outOfStock}
                                    onClick={() => handleAddBundle(bundle)}
                                    className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full text-xs font-medium tracking-[0.08em] uppercase transition-all active:scale-[0.98] ${
                                        outOfStock
                                            ? 'border border-[#D8C7AC] text-[#9C8C7C] cursor-not-allowed'
                                            : isAdded
                                                ? 'bg-emerald-700 text-white'
                                                : 'bg-[#87322A] hover:bg-[#72251F] text-white'
                                    }`}
                                >
                                    {outOfStock ? (
                                        'Currently Sold Out'
                                    ) : isAdded ? (
                                        <>
                                            <Check className="h-3.5 w-3.5" />
                                            Added · {bundle.couponCode} Copied
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingBag className="h-3.5 w-3.5" />
                                            Add Duo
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
