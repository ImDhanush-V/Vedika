import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { vedikaProducts } from '@/data/products'
import { useCart } from '@/context/CartContext'
import { ShoppingBag, Check, ArrowRight } from 'lucide-react'

export const RitualCollection: React.FC = () => {
    const { addToCart } = useCart()
    const [addedId, setAddedId] = useState<number | null>(null)

    const handleAddToCart = (product: typeof vedikaProducts[0]) => {
        addToCart(product, 1)
        setAddedId(product.id)
        setTimeout(() => setAddedId(null), 2000)
    }

    return (
        <section id="products" className="py-24 sm:py-32 bg-gradient-to-b from-[#FAF5EE] via-[#F5ECE0] to-[#FAF5EE] border-t border-[#EAD3A8]/40">
            <div className="max-w-7xl mx-auto px-6 sm:px-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
                    <div>
                        <span className="text-[11px] uppercase tracking-[0.25em] text-[#87322A] font-semibold block mb-2">
                            The Complete Regimen
                        </span>
                        <h2 className="text-3xl sm:text-5xl font-light text-[#191614] font-serif">
                            The Vedika Curations
                        </h2>
                    </div>

                    <Link
                        to="/collections"
                        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-[#A87528] hover:text-[#87322A] transition-colors group"
                    >
                        View All Formulations
                        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* 5 Products Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {vedikaProducts.map((product) => (
                        <div
                            key={product.id}
                            className="group rounded-2xl bg-white/75 backdrop-blur-sm border border-[#EAD3A8]/60 hover:border-[#C69745] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col justify-between"
                        >
                            {/* Product Image Area */}
                            <Link
                                to={`/product/${product.id}`}
                                className="relative aspect-[4/5] overflow-hidden bg-[#FAF5EE] block"
                            >
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                                    loading="lazy"
                                />
                                <div className="absolute top-4 left-4">
                                    <span className="px-3 py-1 rounded-full bg-[#191614]/80 backdrop-blur-md text-[#FAF5EE] text-[9px] uppercase tracking-[0.2em] font-medium">
                                        {product.category}
                                    </span>
                                </div>
                                <div className="absolute bottom-4 right-4">
                                    <span className="px-3 py-1 rounded-full bg-[#FAF5EE]/90 backdrop-blur-md text-[#87322A] text-[10px] font-semibold tracking-wider">
                                        {product.volumeText}
                                    </span>
                                </div>
                            </Link>

                            {/* Product Info Area */}
                            <div className="p-6 flex-1 flex flex-col justify-between">
                                <div>
                                    <Link to={`/product/${product.id}`}>
                                        <h3 className="text-xl font-serif text-[#191614] group-hover:text-[#87322A] transition-colors mb-1">
                                            {product.name}
                                        </h3>
                                    </Link>
                                    <p className="text-[11px] uppercase tracking-wider text-[#A87528] font-medium mb-3">
                                        {product.headline}
                                    </p>
                                    <p className="text-xs text-[#29221D]/75 line-clamp-2 leading-relaxed mb-6 font-light">
                                        {product.subheadline}
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-amber-900/10 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] text-[#29221D]/50 uppercase tracking-widest block">Price</span>
                                        <span className="text-lg font-serif font-medium text-[#191614]">
                                            ₹{product.price}
                                        </span>
                                    </div>

                                    <button
                                        onClick={() => handleAddToCart(product)}
                                        className="px-4 py-2.5 rounded-full bg-[#191614] hover:bg-[#87322A] text-[#FAF5EE] text-[11px] uppercase tracking-[0.15em] font-medium flex items-center gap-2 transition-all duration-300 shadow hover:shadow-md active:scale-95"
                                    >
                                        {addedId === product.id ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                Added
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag className="w-3.5 h-3.5" />
                                                Acquire
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
