import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Minus, Plus, X, ArrowRight, Check, ShoppingBag, Sparkles, Tag } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { API_URL } from '@/config/api'
import { vedikaProducts } from '@/data/products'
import { fetchWithCache } from '@/lib/cache'
import type { Product } from '@/types/product'

const convertGoogleDriveLink = (url: string, size = 'w800'): string => {
    if (!url) return '/images/logo.jpg'
    const drivePatterns = [
        /https:\/\/drive\.google\.com\/file\/d\/([^/?]+)/,
        /https:\/\/drive\.google\.com\/open\?id=([^&]+)/,
        /https:\/\/drive\.google\.com\/uc\?(?:export=view&)?id=([^&]+)/,
        /https:\/\/drive\.google\.com\/thumbnail\?(?:[^&]*&)?id=([^&]+)/,
        /https:\/\/lh3\.googleusercontent\.com\/d\/([^=?&]+)/,
    ]
    for (const pattern of drivePatterns) {
        const match = url.match(pattern)
        if (match?.[1]) {
            return `https://lh3.googleusercontent.com/d/${match[1]}=${size}`
        }
    }
    return url
}

const fmtPrice = (value: number) => `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`

// Strip redundant brand prefix inside compact upsell chips so names never truncate to "Vedika..."
const shortProductName = (name = '') => name.replace(/^vedika\s+/i, '').trim() || name

const REWARD_TIERS = [
    { amount: 499, code: 'VEDIKA10', label: '10% off' },
    { amount: 799, code: 'WELCOME100', label: '₹100 off' },
    { amount: 999, code: 'AYURVEDA', label: '15% off' },
]

export const Cart = () => {
    const navigate = useNavigate()
    const { items, addToCart, updateQuantity, removeFromCart, totalPrice, totalItems, getAvailableStock } = useCart()

    const [stockErrors, setStockErrors] = useState<Record<string, string>>({})
    const [copiedCode, setCopiedCode] = useState<string | null>(null)
    const [catalog, setCatalog] = useState<Product[]>(vedikaProducts as Product[])
    const [addedUpsell, setAddedUpsell] = useState<Record<string, boolean>>({})

    useEffect(() => {
        let active = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 30_000)
            .then((data) => {
                if (!active) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setCatalog(list)
            })
            .catch(() => {})
        return () => {
            active = false
        }
    }, [])

    const nextTier = REWARD_TIERS.find((t) => totalPrice < t.amount)
    const unlockedTier = [...REWARD_TIERS].reverse().find((t) => totalPrice >= t.amount)
    const progressPct = nextTier
        ? Math.min(100, Math.round((totalPrice / nextTier.amount) * 100))
        : 100

    const upsellProducts = useMemo(() => {
        const inCartNames = new Set(items.map((i) => i.name.trim().toLowerCase()))
        return catalog
            .filter((p) => !inCartNames.has((p.name || '').trim().toLowerCase()))
            .filter((p) => (p.stock ?? 1) > 0)
            .slice(0, 4)
    }, [catalog, items])

    const handleCopyCoupon = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        window.setTimeout(() => setCopiedCode(null), 2000)
    }

    const getItemKey = (item: typeof items[0]) => String(item.cartItemId || item._id || item.id)

    const handleUpdateQuantity = async (item: typeof items[0], newQuantity: number) => {
        const itemId = item._id || item.id!
        const result = await updateQuantity(itemId, newQuantity, item.cartItemId)
        const errorKey = getItemKey(item)
        if (!result.success && result.message) {
            setStockErrors((prev) => ({ ...prev, [errorKey]: result.message! }))
            window.setTimeout(() => {
                setStockErrors((prev) => {
                    const next = { ...prev }
                    delete next[errorKey]
                    return next
                })
            }, 3000)
        }
    }

    const handleUpsellAdd = async (product: Product) => {
        const key = String(product._id || product.id || product.name)
        const res = await addToCart(product, 1, undefined, undefined, undefined, { openDrawer: false })
        if (res.success) {
            setAddedUpsell((prev) => ({ ...prev, [key]: true }))
            window.setTimeout(() => {
                setAddedUpsell((prev) => ({ ...prev, [key]: false }))
            }, 1600)
        }
    }

    if (items.length === 0) {
        return (
            <div className="min-h-screen pt-24 pb-20 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
                <div className="max-w-4xl mx-auto px-5 sm:px-8">
                    <div className="text-center py-14 sm:py-20">
                        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C69745]/40 bg-[#FFFCF8] dark:bg-white/5">
                            <ShoppingBag className="h-7 w-7 text-[#9A6E26] dark:text-[#E2BE74] stroke-[1.5]" />
                        </div>
                        <h1
                            className="text-4xl sm:text-5xl font-medium tracking-tight text-[#191614] dark:text-white mb-3"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            Your bag is quiet.
                        </h1>
                        <p className="text-sm sm:text-base text-[#6A5B4E] dark:text-white/60 max-w-sm mx-auto mb-8">
                            Explore small-batch Ayurvedic care crafted for calm skin and luminous hair.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate('/collections')}
                            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] px-8 text-sm font-medium tracking-wide text-white shadow-[0_8px_24px_rgba(135,50,42,0.22)] transition-all active:scale-[0.98]"
                        >
                            <span>Explore the Collection</span>
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>

                    {catalog.length > 0 && (
                        <div className="pt-10 border-t border-[#E3D5BE] dark:border-white/10">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A6E26] dark:text-[#E2BE74] mb-5 text-center">
                                Loved by Our Community
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                                {catalog.slice(0, 3).map((product) => (
                                    <div
                                        key={String(product._id || product.id || product.name)}
                                        onClick={() => navigate(`/product/${product._id || product.id}`)}
                                        className="group cursor-pointer text-center"
                                    >
                                        <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-[#F0E6D6] dark:bg-white/5 mb-3">
                                            <img
                                                src={convertGoogleDriveLink(product.image)}
                                                alt={product.name}
                                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                onError={(e) => { e.currentTarget.src = '/images/logo.jpg' }}
                                            />
                                        </div>
                                        <p className="text-xs sm:text-sm font-medium text-[#191614] dark:text-white line-clamp-1">
                                            {product.name}
                                        </p>
                                        <p className="text-xs text-[#6A5B4E] dark:text-white/60 mt-0.5">
                                            {fmtPrice(product.price)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen pt-[74px] sm:pt-24 pb-40 lg:pb-20 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE]">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">

                {/* Compact Editorial Header */}
                <div className="flex items-baseline justify-between gap-3 pb-4 sm:pb-6 border-b border-[#E3D5BE] dark:border-white/10">
                    <h1
                        className="text-[32px] sm:text-5xl font-medium tracking-tight text-[#191614] dark:text-white leading-none whitespace-nowrap"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Your Bag{' '}
                        <span className="text-base sm:text-2xl font-normal text-[#8C7B6B] align-super">
                            ({totalItems})
                        </span>
                    </h1>
                    <Link
                        to="/collections"
                        className="shrink-0 text-[11px] font-medium tracking-[0.12em] uppercase text-[#6A5B4E] dark:text-white/60 hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors whitespace-nowrap"
                    >
                        <span className="sm:hidden">Shop More</span>
                        <span className="hidden sm:inline">Continue Shopping</span>
                    </Link>
                </div>

                {/* Whisper-Slim Gold Reward Strip */}
                <div className="py-4 border-b border-[#E3D5BE]/70 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <p className="text-xs sm:text-[13px] text-[#4A3E35] dark:text-white/80 leading-snug">
                            {nextTier ? (
                                <>
                                    Add <span className="font-semibold text-[#87322A] dark:text-[#E2BE74]">{fmtPrice(nextTier.amount - totalPrice)}</span> for{' '}
                                    <span className="font-semibold text-[#191614] dark:text-white">{nextTier.label}</span>
                                    {unlockedTier ? (
                                        <span className="text-[#7A6A5C] dark:text-white/55"> · {unlockedTier.label} unlocked</span>
                                    ) : null}
                                </>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400 font-medium">
                                    <Sparkles className="h-3.5 w-3.5" />
                                    Best reward unlocked: <strong>{unlockedTier?.label}</strong>
                                </span>
                            )}
                        </p>
                        {unlockedTier && (
                            <button
                                type="button"
                                onClick={() => handleCopyCoupon(unlockedTier.code)}
                                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#C69745]/55 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#87322A] dark:text-[#E2BE74] hover:bg-[#C69745]/10 transition-colors"
                            >
                                {copiedCode === unlockedTier.code ? (
                                    <>
                                        <Check className="h-3 w-3 text-emerald-600" />
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <Tag className="h-3 w-3" />
                                        {unlockedTier.code}
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#E8DAC5] dark:bg-white/10">
                        <motion.div
                            initial={false}
                            animate={{ width: `${progressPct}%` }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full rounded-full"
                            style={{ background: 'linear-gradient(90deg, #C69745 0%, #87322A 100%)' }}
                        />
                    </div>
                </div>

                {/* Main Editorial Grid: Open Items + Open Summary */}
                <div className="lg:grid lg:grid-cols-12 lg:gap-12 pt-2">

                    {/* Items Column */}
                    <div className="lg:col-span-7 xl:col-span-8">
                        <AnimatePresence initial={false}>
                            {items.map((item) => {
                                const availableStock = getAvailableStock(item, item.selectedColor)
                                const itemKey = getItemKey(item)
                                const unitPrice = item.selectedColorPrice || item.price
                                const lineTotal = unitPrice * item.quantity

                                return (
                                    <motion.div
                                        key={itemKey}
                                        layout
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -24 }}
                                        transition={{ duration: 0.24 }}
                                        className="flex gap-4 sm:gap-6 py-5 sm:py-6 border-b border-[#E3D5BE] dark:border-white/10"
                                    >
                                        {/* Larger Frameless Product Image */}
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/product/${item._id || item.id}`)}
                                            className="h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl bg-[#EFE4D4] dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-[#C69745]"
                                        >
                                            <img
                                                src={convertGoogleDriveLink(item.image)}
                                                alt={item.name}
                                                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                                                onError={(e) => { e.currentTarget.src = '/images/logo.jpg' }}
                                            />
                                        </button>

                                        {/* Info Column */}
                                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A6E26] dark:text-[#E2BE74]">
                                                        {item.category || 'Ayurveda'}
                                                    </p>
                                                    <h3
                                                        onClick={() => navigate(`/product/${item._id || item.id}`)}
                                                        className="mt-1 text-[17px] sm:text-xl font-medium text-[#191614] dark:text-white leading-snug cursor-pointer hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors line-clamp-2"
                                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                                    >
                                                        {item.name}
                                                    </h3>
                                                    {item.selectedColor && (
                                                        <p className="text-xs text-[#7A6A5C] dark:text-white/55 mt-0.5">
                                                            {item.selectedColor}
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeFromCart(item._id || item.id!, item.cartItemId)}
                                                    aria-label={`Remove ${item.name}`}
                                                    className="flex h-8 w-8 -mr-1.5 -mt-1 shrink-0 items-center justify-center rounded-full text-[#9C8C7C] hover:text-[#87322A] hover:bg-[#87322A]/5 transition-colors"
                                                >
                                                    <X className="h-4 w-4 stroke-[1.75]" />
                                                </button>
                                            </div>

                                            <div className="mt-4 flex items-center justify-between gap-3">
                                                {/* Delicate Hairline Pill Stepper */}
                                                <div className="inline-flex items-center rounded-full border border-[#D8C7AC] dark:border-white/20 bg-transparent">
                                                    <button
                                                        type="button"
                                                        aria-label="Decrease quantity"
                                                        onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                                                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#4A3E35] dark:text-white/80 hover:text-[#87322A] active:scale-90 transition-all"
                                                    >
                                                        <Minus className="h-3.5 w-3.5 stroke-[1.75]" />
                                                    </button>
                                                    <span className="w-6 text-center text-sm font-medium text-[#191614] dark:text-white tabular-nums">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label="Increase quantity"
                                                        disabled={item.quantity >= availableStock}
                                                        onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                                                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#4A3E35] dark:text-white/80 hover:text-[#87322A] disabled:opacity-35 active:scale-90 transition-all"
                                                    >
                                                        <Plus className="h-3.5 w-3.5 stroke-[1.75]" />
                                                    </button>
                                                </div>

                                                {/* Refined Integer Price */}
                                                <div className="text-right">
                                                    <p className="text-base sm:text-lg font-semibold text-[#191614] dark:text-white tabular-nums">
                                                        {fmtPrice(lineTotal)}
                                                    </p>
                                                    {item.quantity > 1 && (
                                                        <p className="text-[11px] text-[#8C7B6B] tabular-nums">
                                                            {fmtPrice(unitPrice)} each
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {stockErrors[itemKey] && (
                                                <p className="mt-2 text-xs text-[#87322A]">
                                                    {stockErrors[itemKey]}
                                                </p>
                                            )}
                                        </div>
                                    </motion.div>
                                )
                            })}
                        </AnimatePresence>

                        {/* 1-Tap "Pair It to Unlock" Luxury Upsell Rail */}
                        {upsellProducts.length > 0 && (
                            <div className="pt-7 pb-4">
                                <div className="flex items-baseline justify-between mb-4">
                                    <h2
                                        className="text-2xl sm:text-[26px] font-medium text-[#191614] dark:text-white"
                                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                    >
                                        {nextTier ? `Pair it to unlock ${nextTier.label}` : 'Complete your ritual'}
                                    </h2>
                                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#9A6E26] dark:text-[#E2BE74] hidden sm:inline">
                                        1-tap add
                                    </span>
                                </div>

                                <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:overflow-visible scrollbar-hide">
                                    {upsellProducts.map((product) => {
                                        const key = String(product._id || product.id || product.name)
                                        const justAdded = Boolean(addedUpsell[key])
                                        return (
                                            <div
                                                key={key}
                                                className="snap-start shrink-0 w-[276px] sm:w-auto flex items-center gap-3 py-2.5 px-2.5 rounded-2xl border border-[#E3D5BE] dark:border-white/10 bg-[#FFFCF8]/85 dark:bg-white/[0.03]"
                                            >
                                                <img
                                                    src={convertGoogleDriveLink(product.image)}
                                                    alt={product.name}
                                                    onClick={() => navigate(`/product/${product._id || product.id}`)}
                                                    className="h-14 w-14 shrink-0 rounded-xl object-cover bg-[#EFE4D4] cursor-pointer"
                                                    onError={(e) => { e.currentTarget.src = '/images/logo.jpg' }}
                                                />
                                                <div
                                                    onClick={() => navigate(`/product/${product._id || product.id}`)}
                                                    className="min-w-0 flex-1 cursor-pointer"
                                                >
                                                    <p className="text-[13px] font-medium text-[#191614] dark:text-white leading-snug line-clamp-2">
                                                        {shortProductName(product.name)}
                                                    </p>
                                                    <p className="text-xs text-[#6A5B4E] dark:text-white/60 mt-0.5 tabular-nums">
                                                        {fmtPrice(product.price)}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpsellAdd(product)}
                                                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium transition-all active:scale-95 ${
                                                        justAdded
                                                            ? 'bg-emerald-700 text-white'
                                                            : 'border border-[#87322A]/40 text-[#87322A] dark:border-[#E2BE74]/50 dark:text-[#E2BE74] hover:bg-[#87322A] hover:text-white'
                                                    }`}
                                                >
                                                    {justAdded ? (
                                                        <>
                                                            <Check className="h-3 w-3" />
                                                            Added
                                                        </>
                                                    ) : (
                                                        <>+ Add</>
                                                    )}
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Desktop Open Editorial Summary (no SaaS card box) */}
                    <div className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:border-l lg:border-[#E3D5BE] dark:lg:border-white/10 lg:pl-10 lg:pt-6">
                        <div className="sticky top-28 space-y-6">
                            <h2
                                className="text-3xl font-medium text-[#191614] dark:text-white"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                Summary
                            </h2>

                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-[#5C4E42] dark:text-white/70">
                                    <span>Subtotal</span>
                                    <span className="text-[#191614] dark:text-white font-medium tabular-nums">{fmtPrice(totalPrice)}</span>
                                </div>
                                <div className="flex justify-between text-[#5C4E42] dark:text-white/70">
                                    <span>Shipping</span>
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">Complimentary</span>
                                </div>
                                <div className="pt-4 mt-4 border-t border-[#E3D5BE] dark:border-white/10 flex justify-between items-baseline">
                                    <span className="text-sm font-semibold uppercase tracking-[0.14em] text-[#191614] dark:text-white">
                                        Total
                                    </span>
                                    <span className="text-2xl font-semibold text-[#191614] dark:text-white tabular-nums">
                                        {fmtPrice(totalPrice)}
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#8C7B6B]">
                                    Taxes included · Apply coupon code at checkout
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/checkout')}
                                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] text-sm font-medium tracking-wide text-white shadow-[0_10px_28px_rgba(135,50,42,0.22)] transition-all active:scale-[0.98]"
                            >
                                <span>Proceed to Checkout</span>
                                <ArrowRight className="h-4 w-4" />
                            </button>

                            <p className="text-center text-[11px] tracking-wide text-[#7A6A5C] dark:text-white/55">
                                Dispatched in 24–48 hrs · Free pan-India delivery
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sleek Luxury Sticky Mobile Bottom Bar */}
            <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden bg-[#FAF5EE]/95 dark:bg-[#161310]/95 backdrop-blur-md border-t border-[#C69745]/30 px-5 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] shadow-[0_-10px_32px_rgba(25,22,20,0.08)]">
                <p className="text-center text-[11px] tracking-wide text-[#6A5B4E] dark:text-white/60 mb-2">
                    Free delivery across India · Dispatch in 24–48 hrs
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/checkout')}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[#87322A] hover:bg-[#72251F] px-6 text-[15px] font-medium tracking-wide text-white shadow-[0_8px_24px_rgba(135,50,42,0.28)] transition-all active:scale-[0.98]"
                >
                    <span>Checkout</span>
                    <span className="opacity-60">•</span>
                    <span className="tabular-nums font-semibold">{fmtPrice(totalPrice)}</span>
                    <ArrowRight className="h-4 w-4 ml-0.5" />
                </button>
            </div>
        </div>
    )
}

export default Cart
