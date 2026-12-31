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
        <section id="duo-packs" className="mt-14 pt-12 border-t border-[#E3D5BE] dark:border-white/10">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74]">
                        Paired Rituals · Duo Packs
                    </p>
                    <h2
                        className="mt-1.5 text-3xl sm:text-4xl font-medium text-[#191614] dark:text-white"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Save More Together
                    </h2>
                </div>
                <p className="text-xs text-[#6A5B4E] dark:text-white/60 max-w-xs">
                    Curated 2-bottle sets — tap Add Duo to place both in your bag and copy your savings code.
                </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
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
                            className="flex flex-col justify-between rounded-3xl border border-[#C69745]/30 bg-white dark:bg-[#1A1613] p-5 shadow-[0_8px_30px_-14px_rgba(92,50,20,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C69745]/65 hover:shadow-[0_18px_40px_-16px_rgba(92,50,20,0.22)]"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <span className="inline-flex items-center rounded-full bg-[#87322A] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF5EE]">
                                        {bundle.badge}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(bundle.couponCode)}
                                        className="inline-flex items-center gap-1 rounded-full border border-[#C69745]/55 bg-[#FBF6EC] dark:bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8A6118] dark:text-[#E2BE74] hover:border-[#87322A] transition-colors"
                                        title={`Copy code ${bundle.couponCode}`}
                                    >
                                        <Tag className="h-3 w-3" />
                                        {copiedCode === bundle.couponCode ? 'Copied' : bundle.couponCode}
                                        <Copy className="h-2.5 w-2.5" />
                                    </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2.5 mb-4">
                                    {bundleProducts.map((prod) => (
                                        <div
                                            key={String(prod._id || prod.id || prod.name)}
                                            className="aspect-[4/5] overflow-hidden rounded-2xl border border-[#E8DCC8] dark:border-white/10 bg-[#EFE4D4]"
                                        >
                                            <img
                                                src={prod.image}
                                                alt={prod.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                                                onError={(e) => { e.currentTarget.src = '/images/vedika-logo-dark.jpg' }}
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
                                <p className="mt-2.5 text-[11px] font-medium text-[#8A6118] dark:text-[#E2BE74]">
                                    {bundleProducts.map((p) => p.name.replace(/^Vedika\s+/i, '')).join('  +  ')}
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
                                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                        Save {fmtPrice(savings)}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    disabled={outOfStock}
                                    onClick={() => handleAddBundle(bundle)}
                                    className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full text-xs font-semibold tracking-[0.08em] uppercase transition-all active:scale-[0.98] ${
                                        outOfStock
                                            ? 'border border-[#D8C7AC] text-[#9C8C7C] cursor-not-allowed'
                                            : isAdded
                                                ? 'bg-emerald-700 text-white'
                                                : 'bg-[#191614] hover:bg-[#87322A] text-[#FAF5EE]'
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
                                            Add Duo to Bag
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
