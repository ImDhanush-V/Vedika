import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight, Truck, ShieldCheck } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { Button } from '@/components/ui/button'

/**
 * Cart Micro-Modal Drawer
 * Slide-over shopping bag triggered whenever an item is added to cart or
 * when the user clicks the bag icon in the Navbar.
 */
export const CartDrawer = () => {
    const navigate = useNavigate()
    const {
        items,
        isCartOpen,
        closeCart,
        updateQuantity,
        removeFromCart,
        totalItems,
        totalPrice,
    } = useCart()

    useEffect(() => {
        if (!isCartOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeCart()
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isCartOpen, closeCart])

    if (!isCartOpen) return null

    const handleGoTo = (path: string) => {
        closeCart()
        navigate(path)
    }

    return (
        <div
            className="fixed inset-0 z-[70] flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag micro-modal"
        >
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-[#191614]/50 backdrop-blur-sm transition-opacity"
                onClick={closeCart}
                aria-hidden="true"
            />

            {/* Slide-over panel */}
            <div className="relative z-10 w-full max-w-md bg-[#FAF5EE] dark:bg-[#141210] text-[#191614] dark:text-[#FAF5EE] h-full shadow-2xl border-l border-[#E8DCC8] dark:border-gray-800 flex flex-col">
                {/* Header */}
                <div className="px-5 py-4 border-b border-[#E8DCC8] dark:border-gray-800 flex items-center justify-between bg-white/70 dark:bg-[#1A1715]/80">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#87322A]/10 text-[#87322A] dark:text-[#D4AF37] flex items-center justify-center">
                            <ShoppingBag className="w-4 h-4" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold font-['Cormorant_Garamond'] leading-tight">
                                Your Wellness Bag
                            </h2>
                            <p className="text-[11px] text-[#191614]/60 dark:text-white/60">
                                {totalItems} {totalItems === 1 ? 'formulation' : 'formulations'} selected
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeCart}
                        aria-label="Close bag"
                        className="p-2 rounded-full hover:bg-[#E8DCC8]/50 dark:hover:bg-gray-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Free Shipping Banner */}
                <div className="px-5 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/40 border-b border-emerald-200/70 dark:border-emerald-900/40 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <Truck className="w-4 h-4 shrink-0" />
                    <span>Free Pan-India Express Delivery unlocked on your order</span>
                </div>

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                    {items.length === 0 ? (
                        <div className="text-center py-16">
                            <ShoppingBag className="w-12 h-12 mx-auto text-[#C69745]/50 mb-3" />
                            <p className="font-['Cormorant_Garamond'] text-2xl font-semibold mb-1">
                                Your bag is empty
                            </p>
                            <p className="text-xs text-[#191614]/60 dark:text-white/60 mb-6">
                                Explore our small-batch Ayurvedic skincare & haircare rituals.
                            </p>
                            <Button
                                onClick={() => handleGoTo('/collections')}
                                className="bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl"
                            >
                                Explore Curations
                            </Button>
                        </div>
                    ) : (
                        items.map((item) => {
                            const key = item.cartItemId || item._id || item.id || item.name
                            const itemId = item._id || item.id || item.legacyId || item.name
                            const unitPrice = item.selectedColorPrice || item.price

                            return (
                                <div
                                    key={key}
                                    className="p-3 rounded-2xl bg-white dark:bg-[#1A1715] border border-[#E8DCC8] dark:border-gray-800 flex gap-3 items-center shadow-sm"
                                >
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        onClick={() => handleGoTo(`/product/${item._id || item.id}`)}
                                        className="w-16 h-16 rounded-xl object-cover bg-[#FAF5EE] border border-[#E8DCC8]/60 cursor-pointer shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p
                                            onClick={() => handleGoTo(`/product/${item._id || item.id}`)}
                                            className="text-sm font-semibold truncate cursor-pointer hover:text-[#87322A] dark:hover:text-[#D4AF37]"
                                        >
                                            {item.name}
                                        </p>
                                        <p className="text-[11px] text-[#191614]/55 dark:text-white/55">
                                            ₹{unitPrice} each
                                            {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                                        </p>

                                        <div className="mt-2 flex items-center justify-between">
                                            <div className="inline-flex items-center gap-1.5 bg-[#FAF5EE] dark:bg-[#12100E] rounded-lg border border-[#E8DCC8] dark:border-gray-800 px-1.5 py-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(itemId, item.quantity - 1, item.cartItemId)}
                                                    aria-label="Decrease quantity"
                                                    className="p-1 hover:text-[#87322A]"
                                                >
                                                    <Minus className="w-3 h-3" />
                                                </button>
                                                <span className="text-xs font-semibold w-5 text-center">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(itemId, item.quantity + 1, item.cartItemId)}
                                                    aria-label="Increase quantity"
                                                    className="p-1 hover:text-[#87322A]"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                </button>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-[#87322A] dark:text-[#D4AF37]">
                                                    ₹{(unitPrice * item.quantity).toFixed(0)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFromCart(itemId, item.cartItemId)}
                                                    aria-label={`Remove ${item.name}`}
                                                    className="text-red-500 hover:text-red-700 p-1"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>

                {/* Footer Checkout Actions */}
                {items.length > 0 && (
                    <div className="p-5 border-t border-[#E8DCC8] dark:border-gray-800 bg-white dark:bg-[#1A1715] space-y-3">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-[#191614]/70 dark:text-white/70">Subtotal</span>
                            <span className="text-xl font-bold text-[#87322A] dark:text-[#D4AF37]">
                                ₹{totalPrice.toFixed(2)}
                            </span>
                        </div>
                        <p className="text-[11px] text-[#191614]/55 dark:text-white/55 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            Pay via Razorpay (Cards/UPI/Netbanking), Direct UPI, or COD
                        </p>

                        <div className="grid grid-cols-1 gap-2 pt-1">
                            <Button
                                onClick={() => handleGoTo('/checkout')}
                                className="w-full h-11 bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                            >
                                <span>Proceed to Checkout</span>
                                <ArrowRight className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => handleGoTo('/cart')}
                                className="w-full h-10 border-[#E8DCC8] dark:border-gray-700 rounded-xl text-xs font-semibold"
                            >
                                View Full Wellness Bag
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
