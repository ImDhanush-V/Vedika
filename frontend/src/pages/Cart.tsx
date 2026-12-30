import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag, AlertCircle, Sparkles, Truck, Tag, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useCart } from '@/context/CartContext'

// Helper function to convert Google Drive link to direct CDN URL (no CORS issues)
const convertGoogleDriveLink = (url: string, size = 'w1000'): string => {
    if (!url) return url;

    const drivePatterns = [
        /https:\/\/drive\.google\.com\/file\/d\/([^/?]+)/,
        /https:\/\/drive\.google\.com\/open\?id=([^&]+)/,
        /https:\/\/drive\.google\.com\/uc\?(?:export=view&)?id=([^&]+)/,
        /https:\/\/drive\.google\.com\/thumbnail\?(?:[^&]*&)?id=([^&]+)/,
        /https:\/\/lh3\.googleusercontent\.com\/d\/([^=?&]+)/,
    ];

    for (const pattern of drivePatterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return `https://lh3.googleusercontent.com/d/${match[1]}=${size}`;
        }
    }

    return url;
};

export const Cart = () => {
    const navigate = useNavigate()
    const { items, updateQuantity, removeFromCart, totalPrice, getAvailableStock } = useCart()

    // Stock error messages
    const [stockErrors, setStockErrors] = useState<{ [key: string]: string }>({})
    const [copiedCode, setCopiedCode] = useState<string | null>(null)

    const REWARD_TIERS = [
        { amount: 499, code: 'VEDIKA10', label: '10% off' },
        { amount: 799, code: 'WELCOME100', label: '₹100 off' },
        { amount: 999, code: 'AYURVEDA', label: '15% off' },
    ]
    const nextTier = REWARD_TIERS.find((t) => totalPrice < t.amount)
    const unlockedTier = [...REWARD_TIERS].reverse().find((t) => totalPrice >= t.amount)
    const progressPct = Math.min(100, Math.round((totalPrice / 999) * 100))

    const handleCopyCoupon = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        setTimeout(() => setCopiedCode(null), 2000)
    }

    const getItemKey = (item: typeof items[0]) => item.cartItemId || item._id || item.id

    // Handle quantity update with stock validation
    const handleUpdateQuantity = async (item: typeof items[0], newQuantity: number) => {
        const itemId = item._id || item.id!
        const result = await updateQuantity(itemId, newQuantity, item.cartItemId)
        const errorKey = getItemKey(item)
        if (!result.success && result.message) {
            setStockErrors(prev => ({ ...prev, [String(errorKey)]: result.message! }))
            setTimeout(() => {
                setStockErrors(prev => {
                    const newErrors = { ...prev }
                    delete newErrors[String(errorKey)]
                    return newErrors
                })
            }, 3000)
        }
    }

    // Handle remove from cart
    const handleRemoveFromCart = (item: typeof items[0]) => {
        removeFromCart(item._id || item.id!, item.cartItemId)
    }

    const grandTotal = totalPrice;

    if (items.length === 0) {
        return (
            <div className="min-h-screen pt-24 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] transition-colors duration-300">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center py-20">
                        <ShoppingBag className="h-20 w-20 text-[#C69745]/40 mx-auto mb-6" />
                        <h2 className="text-3xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-4">Your Cart is Empty</h2>
                        <p className="text-[#191614]/60 dark:text-white/60 mb-8 font-['Plus_Jakarta_Sans']">
                            Experience the pure transformative essence of authentic Ayurvedic wellness.
                        </p>
                        <Button
                            onClick={() => navigate('/collections')}
                            className="bg-[#87322A] hover:bg-[#72251F] text-white px-8 py-3 rounded-xl font-medium shadow-md transition-all min-h-[48px]"
                        >
                            Browse Products
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-32 lg:pb-16 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] transition-colors duration-300">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-[#191614]/60 dark:text-white/60 mb-6 font-['Plus_Jakarta_Sans']">
                    <Link to="/" className="hover:text-[#87322A] dark:hover:text-amber-400 transition-colors">Home</Link>
                    <span>/</span>
                    <Link to="/collections" className="hover:text-[#87322A] dark:hover:text-amber-400 transition-colors">Shop</Link>
                    <span>/</span>
                    <span className="text-[#191614] dark:text-white font-medium">Cart</span>
                </div>

                <div className="flex items-center justify-between mb-6">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#87322A]/10 text-[#87322A] dark:bg-amber-900/30 dark:text-amber-300 mb-2">
                            <Sparkles className="w-3.5 h-3.5" />
                            Shopping Bag ({items.reduce((sum, item) => sum + item.quantity, 0)} {items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'item' : 'items'})
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white">
                            Your Bag
                        </h1>
                    </div>
                </div>

                {/* Free Shipping & Real Savings Milestone Progress Bar */}
                <div className="mb-8 rounded-2xl border border-[#C69745]/35 bg-white dark:bg-[#1A1715] p-4 sm:p-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 text-sm text-[#191614] dark:text-white">
                            <Truck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            {nextTier ? (
                                <span>
                                    Free Express Shipping unlocked! Add{' '}
                                    <strong className="text-[#87322A] dark:text-[#E2BE74]">
                                        ₹{Math.ceil(nextTier.amount - totalPrice)}
                                    </strong>{' '}
                                    more to unlock <strong>{nextTier.label}</strong> with code{' '}
                                    <strong className="font-mono">{nextTier.code}</strong>
                                </span>
                            ) : (
                                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                    Free Express Shipping &amp; our best <strong>15% off</strong> reward unlocked!
                                </span>
                            )}
                        </div>
                        {unlockedTier && (
                            <button
                                type="button"
                                onClick={() => handleCopyCoupon(unlockedTier.code)}
                                className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-[#C69745]/50 bg-[#FAF5EE] dark:bg-white/5 px-3 py-1 text-xs font-semibold text-[#8A6118] dark:text-[#E2BE74] hover:border-[#87322A]"
                            >
                                {copiedCode === unlockedTier.code ? (
                                    <>
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                        Copied {unlockedTier.code}
                                    </>
                                ) : (
                                    <>
                                        <Tag className="h-3.5 w-3.5" />
                                        Copy {unlockedTier.code}
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0E5D3] dark:bg-gray-800">
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: `${progressPct}%`,
                                background: 'linear-gradient(90deg, #C69745 0%, #87322A 100%)',
                            }}
                        />
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C4E42] dark:text-white/55">
                        <span>Free Delivery</span>
                        <span className={totalPrice >= 499 ? 'text-[#87322A] dark:text-[#E2BE74]' : ''}>₹499 · 10%</span>
                        <span className={totalPrice >= 799 ? 'text-[#87322A] dark:text-[#E2BE74]' : ''}>₹799 · ₹100</span>
                        <span className={totalPrice >= 999 ? 'text-[#87322A] dark:text-[#E2BE74]' : ''}>₹999 · 15%</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Cart Items List */}
                    <div className="lg:col-span-2 space-y-4">
                        {items.map((item) => {
                            const availableStock = getAvailableStock(item, item.selectedColor);
                            const itemKey = getItemKey(item);

                            return (
                                <Card key={itemKey} className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl overflow-hidden bg-white dark:bg-[#1A1715] shadow-sm">
                                    <CardContent className="p-4 sm:p-6">
                                        <div className="flex gap-4 sm:gap-6">
                                            {/* Product Image */}
                                            <div
                                                className="w-20 h-20 sm:w-28 sm:h-28 rounded-xl bg-[#FAF5EE] dark:bg-gray-800 overflow-hidden flex-shrink-0 cursor-pointer border border-[#E8DCC8]/60"
                                                onClick={() => navigate(`/product/${item._id || item.id}`)}
                                            >
                                                <img
                                                    src={convertGoogleDriveLink(item.image)}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = '/images/logo.jpg';
                                                    }}
                                                />
                                            </div>

                                            {/* Product Details */}
                                            <div className="flex-1 flex flex-col justify-between min-w-0">
                                                <div className="flex justify-between items-start gap-2">
                                                    <div>
                                                        <span className="text-[10px] font-bold tracking-wider uppercase text-[#87322A] dark:text-[#D4AF37]">
                                                            {item.category || 'Ayurveda'}
                                                        </span>
                                                        <h3
                                                            className="text-sm sm:text-lg font-bold font-['Plus_Jakarta_Sans'] text-[#191614] dark:text-white line-clamp-2 cursor-pointer hover:text-[#87322A] transition-colors"
                                                            onClick={() => navigate(`/product/${item._id || item.id}`)}
                                                        >
                                                            {item.name}
                                                        </h3>
                                                        {(item as any).volumeText && (
                                                            <p className="text-xs text-[#191614]/60 dark:text-white/60 mt-0.5">
                                                                Volume: {(item as any).volumeText}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleRemoveFromCart(item)}
                                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 flex-shrink-0 h-10 w-10"
                                                        title="Remove from cart"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>

                                                <div className="flex items-end justify-between mt-4">
                                                    {/* Quantity Controls */}
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                                                                aria-label="Decrease quantity"
                                                                className="h-10 w-10 rounded-lg border border-[#E8DCC8] dark:border-gray-700 hover:bg-[#F3EAD9] dark:hover:bg-gray-800 flex items-center justify-center text-[#191614] dark:text-white transition-colors active:scale-95"
                                                            >
                                                                <Minus className="h-3.5 w-3.5" />
                                                            </button>
                                                            <span className="text-sm font-semibold text-[#191614] dark:text-white w-7 text-center">
                                                                {item.quantity}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                                                                disabled={item.quantity >= availableStock}
                                                                aria-label="Increase quantity"
                                                                className="h-10 w-10 rounded-lg border border-[#E8DCC8] dark:border-gray-700 hover:bg-[#F3EAD9] dark:hover:bg-gray-800 flex items-center justify-center text-[#191614] dark:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
                                                            >
                                                                <Plus className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                        {stockErrors[String(itemKey)] && (
                                                            <span className="text-[11px] text-red-500 flex items-center gap-1">
                                                                <AlertCircle className="h-3 w-3" />
                                                                {stockErrors[String(itemKey)]}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Price */}
                                                    <div className="text-right">
                                                        <p className="text-lg sm:text-xl font-bold text-[#87322A] dark:text-[#D4AF37]">
                                                            ₹{(item.price * item.quantity).toFixed(2)}
                                                        </p>
                                                        {item.quantity > 1 && (
                                                            <p className="text-[11px] text-[#191614]/50 dark:text-white/50">
                                                                ₹{item.price} each
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Order Summary */}
                    <div className="lg:col-span-1">
                        <Card className="border-[#E8DCC8] dark:border-gray-800/80 rounded-2xl lg:sticky lg:top-28 bg-white dark:bg-[#1A1715] shadow-sm">
                            <CardContent className="p-6">
                                <h2 className="text-2xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-6">
                                    Order Summary
                                </h2>

                                <div className="space-y-4 mb-6 font-['Plus_Jakarta_Sans'] text-sm">
                                    <div className="flex justify-between text-[#191614]/70 dark:text-white/70">
                                        <span>Subtotal</span>
                                        <span className="font-semibold text-[#191614] dark:text-white">₹{totalPrice.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[#191614]/70 dark:text-white/70">
                                        <span className="flex items-center gap-1.5">
                                            <Truck className="h-4 w-4 text-emerald-600" />
                                            Express Delivery
                                        </span>
                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded text-xs">
                                            FREE on all orders
                                        </span>
                                    </div>

                                    <div className="border-t border-[#E8DCC8] dark:border-gray-800 pt-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-base font-bold text-[#191614] dark:text-white">Total Amount</span>
                                            <span className="text-2xl font-bold text-[#87322A] dark:text-[#D4AF37]">
                                                ₹{grandTotal.toFixed(2)}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-[#191614]/50 dark:text-white/50 mt-1">
                                            Inclusive of all taxes & free shipping across India
                                        </p>
                                    </div>
                                </div>

                                <Button
                                    onClick={() => navigate('/checkout')}
                                    className="w-full h-12 bg-[#87322A] hover:bg-[#72251F] text-white text-base font-medium rounded-xl shadow-md transition-all mb-3"
                                >
                                    Proceed to Checkout
                                </Button>

                                <Button
                                    variant="outline"
                                    onClick={() => navigate('/collections')}
                                    className="w-full border-[#E8DCC8] dark:border-gray-800 hover:bg-[#F3EAD9] dark:hover:bg-gray-800 rounded-xl"
                                >
                                    Continue Shopping
                                </Button>

                                {/* Single calm reassurance line (reduces visual noise & choice friction) */}
                                <p className="mt-5 text-center text-[11px] text-[#5C4E42] dark:text-white/60 font-['Plus_Jakarta_Sans']">
                                    Dispatched in 24–48 hrs · Free delivery across India
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Sticky Mobile Checkout Bar (thumb-friendly on phones) */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8DCC8] dark:border-gray-800 bg-[#FFFCF8]/98 dark:bg-[#1A1715]/98 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(25,22,20,0.08)] lg:hidden">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5C4E42] dark:text-white/60">
                            Total ({items.reduce((sum, item) => sum + item.quantity, 0)} {items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'item' : 'items'})
                        </p>
                        <p className="text-lg font-bold text-[#87322A] dark:text-[#D4AF37]">
                            ₹{grandTotal.toFixed(0)}
                            <span className="ml-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">FREE delivery</span>
                        </p>
                    </div>
                    <Button
                        onClick={() => navigate('/checkout')}
                        className="min-h-[48px] px-6 bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl text-sm font-semibold shadow-md active:scale-[0.98]"
                    >
                        Checkout
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default Cart;
