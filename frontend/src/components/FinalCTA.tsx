import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, ArrowRight, ShoppingBag, Check, Zap, Instagram, Truck, ShieldCheck, Heart } from 'lucide-react'
import { vedikaProducts } from '@/data/products'
import { useCart } from '@/context/CartContext'
import { API_URL } from '@/config/api'
import { fetchWithCache } from '@/lib/cache'
import type { Product } from '@/types/product'

export const FinalCTA: React.FC = () => {
    const navigate = useNavigate()
    const { addToCart } = useCart()
    const [addedId, setAddedId] = useState<string | number | null>(null)
    const [liveProducts, setLiveProducts] = useState<Product[]>(vedikaProducts)

    // Pull live names, prices & stock from PostgreSQL so Admin edits reflect on Home
    useEffect(() => {
        let active = true
        fetchWithCache<{ products?: Product[] } | Product[]>(`${API_URL}/products`, 15_000)
            .then((data) => {
                if (!active) return
                const list = Array.isArray(data) ? data : data.products || []
                if (list.length > 0) setLiveProducts(list)
            })
            .catch(() => {})
        return () => {
            active = false
        }
    }, [])

    const handleAddToCart = (product: Product) => {
        const key = product._id || product.id || product.name
        addToCart(product, 1)
        setAddedId(key)
        setTimeout(() => setAddedId(null), 2000)
    }

    const handleBuyNow = (product: Product) => {
        addToCart(product, 1, undefined, undefined, undefined, { openDrawer: false })
        navigate('/checkout')
    }

    return (
        <section className="relative py-20 sm:py-28 bg-[#191614] text-[#FAF5EE] overflow-hidden border-t border-[#C69745]/20">
            {/* Ambient gold glow in dark background */}
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-[#C69745]/10 blur-3xl pointer-events-none" />

            {/* Sacred geometry circles */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-15">
                <div className="w-[300px] h-[300px] sm:w-[520px] sm:h-[520px] rounded-full border border-[#C69745]/30" />
                <div className="absolute w-[440px] h-[440px] sm:w-[740px] sm:h-[740px] rounded-full border border-[#C69745]/15" />
            </div>

            <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 relative z-10">
                {/* Header Badge & Title */}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FAF5EE]/10 border border-[#C69745]/30 text-[#C69745] text-[11px] uppercase tracking-[0.25em] font-medium mb-5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C69745]" />
                        Dispatching Nationwide
                    </span>

                    <h2 className="text-3xl sm:text-5xl lg:text-6xl font-light font-serif mb-5 leading-tight">
                        Sacred Ayurvedic Formulations,
                        <br />
                        <span className="italic text-[#EAD3A8]">Delivered Straight To Your Home.</span>
                    </h2>

                    <p className="text-sm sm:text-base text-[#FAF5EE]/70 font-light max-w-2xl mx-auto leading-relaxed">
                        Handcrafted in small batches with cold-pressed oils, copper-simmered extracts, and pure Kashmiri saffron. Choose your ritual and begin today.
                    </p>
                </div>

                {/* Big Showcase Image & Direct Purchase Section */}
                <div className="grid lg:grid-cols-12 gap-10 items-center mb-20">
                    {/* Left: Big User Image Showcase */}
                    <div className="lg:col-span-6">
                        <div className="relative rounded-3xl overflow-hidden border border-[#C69745]/30 shadow-2xl group bg-[#12100E]">
                            <img
                                src="/images/1000078836.jpg"
                                alt="Vedika Ayurvedic Deliveries & Pure Formulations"
                                className="w-full h-auto object-cover transform group-hover:scale-[1.02] transition-transform duration-700"
                                loading="lazy"
                            />
                            {/* Subtle overlay gradient on bottom */}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#191614]/80 via-transparent to-transparent pointer-events-none" />

                            <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 p-3 sm:p-4 rounded-2xl bg-[#191614]/90 backdrop-blur-md border border-[#C69745]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div>
                                    <p className="text-xs font-serif text-[#FAF5EE] font-medium">Small-Batch Botanicals</p>
                                    <p className="text-[10px] text-[#C69745] uppercase tracking-wider">Crafted With Care In India</p>
                                </div>
                                <a
                                    href="https://www.instagram.com/vedika_pure_ayur?stkn=emRzOTlkMHpudnVv"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C69745]/20 hover:bg-[#C69745] hover:text-[#191614] text-[#FAF5EE] text-[10px] tracking-wider transition-colors border border-[#C69745]/40 w-fit"
                                >
                                    <Instagram className="w-3 h-3" />
                                    <span>@vedika_pure_ayur</span>
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* Right: Quick Buy All 5 Products List */}
                    <div className="lg:col-span-6 space-y-3.5">
                        <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-4">
                            <h3 className="text-xl font-serif text-[#FAF5EE] flex items-center gap-2">
                                <span>All Sacred Formulations</span>
                                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#C69745]/20 text-[#C69745] font-sans">{liveProducts.length} Products</span>
                            </h3>
                            <Link
                                to="/collections"
                                className="text-xs uppercase tracking-wider text-[#C69745] hover:text-[#FAF5EE] transition-colors flex items-center gap-1"
                            >
                                <span>Explore All</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        {liveProducts.map((prod) => {
                            const prodKey = prod._id || prod.id || prod.name
                            const headline = (prod as { headline?: string }).headline || prod.category
                            const volumeText = (prod as { volumeText?: string }).volumeText || ''
                            return (
                            <div
                                key={String(prodKey)}
                                className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-[#C69745]/50 transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                            >
                                {/* Thumbnail + Details */}
                                <Link to={`/product/${prod._id || prod.id}`} className="flex items-center gap-3.5 min-w-0 group">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-[#FAF5EE] shrink-0 border border-[#C69745]/20">
                                        <img
                                            src={prod.image}
                                            alt={prod.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-sm sm:text-base font-serif text-[#FAF5EE] group-hover:text-[#C69745] transition-colors truncate">
                                            {prod.name}
                                        </h4>
                                        <p className="text-[11px] text-[#C69745] truncate">{headline}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-sm font-semibold text-[#FAF5EE]">₹{Math.round(prod.price)}</span>
                                            {volumeText && <span className="text-[10px] text-white/50">{volumeText}</span>}
                                        </div>
                                    </div>
                                </Link>

                                {/* Action Buttons: Buy Now & Add to Cart */}
                                <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                                    <button
                                        onClick={() => handleAddToCart(prod)}
                                        aria-label={`Add ${prod.name} to cart`}
                                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF5EE] text-xs font-medium transition-colors border border-white/10 flex items-center justify-center gap-1.5"
                                        title="Add to Cart"
                                    >
                                        {addedId === prodKey ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                <span className="text-[11px]">Added</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag className="w-3.5 h-3.5 text-[#C69745]" />
                                                <span className="text-[11px]">Cart</span>
                                            </>
                                        )}
                                    </button>

                                    <button
                                        onClick={() => handleBuyNow(prod)}
                                        className="flex-1 sm:flex-none px-3.5 py-2 sm:px-4 sm:py-2 rounded-xl bg-[#C69745] hover:bg-[#FAF5EE] text-[#191614] text-[11px] font-semibold uppercase tracking-wider transition-all duration-300 shadow-md flex items-center justify-center gap-1.5"
                                    >
                                        <Zap className="w-3 h-3 fill-current" />
                                        <span>Buy Now</span>
                                    </button>
                                </div>
                            </div>
                        )})}
                    </div>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-8 border-t border-b border-white/10 mb-14 text-center">
                    <div className="flex flex-col items-center">
                        <Truck className="w-5 h-5 text-[#C69745] mb-2" />
                        <span className="text-xs font-medium text-[#FAF5EE]">Complimentary Shipping</span>
                        <span className="text-[10px] text-white/50">Delivered across India</span>
                    </div>
                    <div className="flex flex-col items-center">
                        <ShieldCheck className="w-5 h-5 text-[#C69745] mb-2" />
                        <span className="text-xs font-medium text-[#FAF5EE]">100% Vedic Pure</span>
                        <span className="text-[10px] text-white/50">Zero parabens & sulfates</span>
                    </div>
                    <div className="flex flex-col items-center">
                        <Heart className="w-5 h-5 text-[#C69745] mb-2" />
                        <span className="text-xs font-medium text-[#FAF5EE]">Small Batch Alchemy</span>
                        <span className="text-[10px] text-white/50">Slow cooked in copper</span>
                    </div>
                    <div className="flex flex-col items-center">
                        <Instagram className="w-5 h-5 text-[#C69745] mb-2" />
                        <a
                            href="https://www.instagram.com/vedika_pure_ayur?stkn=emRzOTlkMHpudnVv"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-[#C69745] hover:text-[#FAF5EE] transition-colors"
                        >
                            @vedika_pure_ayur
                        </a>
                        <span className="text-[10px] text-white/50">Join our Instagram family</span>
                    </div>
                </div>

                {/* Final Brand Stamp */}
                <div className="text-center max-w-md mx-auto">
                    <p className="font-serif text-3xl tracking-[0.18em] text-[#C69745] mb-1">
                        VEDIKA
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.24em] text-[#FAF5EE]/60 font-light">
                        Ancient Ayurvedic wisdom. Modern beauty rituals.
                    </p>
                </div>
            </div>
        </section>
    )
}
