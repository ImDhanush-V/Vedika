import { useParams, useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { ArrowLeft, Check, Minus, Plus, ShoppingCart, AlertCircle, Star, ThumbsUp, User, Loader2, Send, CheckCircle2, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useCart } from '@/context/CartContext'
import { useAuth } from '@/context/AuthContext'
import { useWishlist } from '@/context/WishlistContext'
import { API_URL } from '@/config/api'
import { PincodeChecker } from '@/components/PincodeChecker'
import type { Product } from '@/types/product'
import { vedikaProducts } from '@/data/products'

type ColorOption = { name: string; value: string; price?: number; quantity?: number }

interface Review {
    _id: string;
    user: {
        _id: string;
        name: string;
    };
    rating: number;
    title: string;
    comment: string;
    isVerifiedPurchase: boolean;
    helpful: string[];
    createdAt: string;
}

interface ReviewStats {
    averageRating: number;
    totalReviews: number;
    distribution: {
        [key: number]: number;
    };
}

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

// Get all product images including main image
const getProductImages = (mainImage: string, additionalImages?: string[]): string[] => {
    const images: string[] = [];

    // Add main image first
    if (mainImage) {
        images.push(convertGoogleDriveLink(mainImage));
    }

    // Add additional images (avoiding duplicates)
    if (additionalImages && additionalImages.length > 0) {
        additionalImages.forEach(img => {
            const convertedImg = convertGoogleDriveLink(img);
            if (convertedImg && !images.includes(convertedImg)) {
                images.push(convertedImg);
            }
        });
    }

    return images;
};

export const ProductDetail = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { addToCart, items } = useCart()
    const { user, token, isAuthenticated } = useAuth()
    const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()

    const [product, setProduct] = useState<Product | null>(null)
    const [loading, setLoading] = useState(true)
    const [selectedImage, setSelectedImage] = useState(0)
    const [selectedColor, setSelectedColor] = useState<ColorOption | undefined>()
    const [quantity, setQuantity] = useState(1)
    const [addedToCart, setAddedToCart] = useState(false)
    const [stockError, setStockError] = useState<string | null>(null)

    // Review states
    const [reviews, setReviews] = useState<Review[]>([])
    const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null)
    const [reviewsLoading, setReviewsLoading] = useState(true)
    const [canReview, setCanReview] = useState(false)
    const [showReviewForm, setShowReviewForm] = useState(false)
    const [reviewSubmitting, setReviewSubmitting] = useState(false)
    const [reviewForm, setReviewForm] = useState({
        rating: 5,
        title: '',
        comment: ''
    })
    const [reviewError, setReviewError] = useState('')
    const [reviewSuccess, setReviewSuccess] = useState(false)

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true)
                const response = await fetch(`${API_URL}/products/${id}`)
                if (response.ok) {
                    const data = await response.json()
                    setProduct(data)
                    setSelectedColor(data.colors?.[0])
                    return
                }
                const fallback = vedikaProducts.find(p => String(p.id) === String(id) || p._id === id || p.theme === id) || vedikaProducts[0]
                setProduct(fallback)
            } catch {
                const fallback = vedikaProducts.find(p => String(p.id) === String(id) || p._id === id || p.theme === id) || vedikaProducts[0]
                setProduct(fallback)
            } finally {
                setLoading(false)
            }
        }

        fetchProduct()
    }, [id])

    // Fetch reviews
    useEffect(() => {
        const fetchReviews = async () => {
            if (!id) return
            try {
                setReviewsLoading(true)
                const response = await fetch(`${API_URL}/reviews/product/${id}`)
                if (response.ok) {
                    const data = await response.json()
                    setReviews(data.reviews || [])
                    setReviewStats({
                        averageRating: data.averageRating || 0,
                        totalReviews: data.totalReviews || 0,
                        distribution: data.distribution || {}
                    })
                }
            } catch (error) {
                console.error('Failed to fetch reviews:', error)
            } finally {
                setReviewsLoading(false)
            }
        }

        fetchReviews()
    }, [id])

    // Check if user can review
    useEffect(() => {
        const checkCanReview = async () => {
            if (!isAuthenticated || !id || !token) {
                setCanReview(false)
                return
            }
            try {
                const response = await fetch(`${API_URL}/reviews/can-review/${id}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
                if (response.ok) {
                    const data = await response.json()
                    setCanReview(data.canReview)
                }
            } catch {
                console.error('Failed to check review eligibility')
            }
        }

        checkCanReview()
    }, [isAuthenticated, id, token])

    // Submit review
    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!token || !id) return

        setReviewSubmitting(true)
        setReviewError('')

        try {
            const response = await fetch(`${API_URL}/reviews/product/${id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(reviewForm)
            })

            if (response.ok) {
                const newReview = await response.json()
                setReviews([newReview, ...reviews])
                setReviewSuccess(true)
                setShowReviewForm(false)
                setReviewForm({ rating: 5, title: '', comment: '' })
                setCanReview(false)
                setTimeout(() => setReviewSuccess(false), 3000)

                // Refresh review stats
                const statsResponse = await fetch(`${API_URL}/reviews/product/${id}`)
                if (statsResponse.ok) {
                    const data = await statsResponse.json()
                    setReviewStats({
                        averageRating: data.averageRating || 0,
                        totalReviews: data.totalReviews || 0,
                        distribution: data.distribution || {}
                    })
                }
            } else {
                const data = await response.json()
                setReviewError(data.message || 'Failed to submit review')
            }
        } catch {
            setReviewError('Failed to submit review. Please try again.')
        } finally {
            setReviewSubmitting(false)
        }
    }

    // Mark review as helpful
    const handleMarkHelpful = async (reviewId: string) => {
        if (!token) return

        try {
            const response = await fetch(`${API_URL}/reviews/${reviewId}/helpful`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            })

            if (response.ok) {
                const updatedReview = await response.json()
                setReviews(reviews.map(r => r._id === reviewId ? updatedReview : r))
            }
        } catch (error) {
            console.error('Failed to mark helpful:', error)
        }
    }

    // Render stars
    const renderStars = (rating: number, size: 'sm' | 'md' | 'lg' = 'md', interactive = false, onChange?: (r: number) => void) => {
        const sizeClass = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'
        return (
            <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={`${sizeClass} ${interactive ? 'cursor-pointer' : ''} ${star <= rating ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'
                            }`}
                        onClick={() => interactive && onChange?.(star)}
                    />
                ))}
            </div>
        )
    }

    if (loading) {
        return (
            <div className="min-h-screen pt-24 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] transition-colors duration-300">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center py-20">
                        <div className="animate-spin rounded-full h-14 w-14 border-b-2 border-[#87322A] dark:border-[#E2BE74] mx-auto"></div>
                        <p className="mt-4 text-[#5C4E42] dark:text-white/60 text-sm">Loading product...</p>
                    </div>
                </div>
            </div>
        )
    }

    if (!product) {
        return (
            <div className="min-h-screen pt-24 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] transition-colors duration-300">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center py-20">
                        <h2 className="text-3xl font-semibold text-[#191614] dark:text-white mb-4" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Product Not Found</h2>
                        <Button onClick={() => navigate('/collections')} className="min-h-[48px] bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl px-6">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Shop
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    const handleAddToCart = async () => {
        if (!product) return

        setStockError(null)
        const colorPrice = selectedColor?.price || product.price
        const result = await addToCart(product, quantity, selectedColor?.name, colorPrice)

        if (result.success) {
            setAddedToCart(true)
            setTimeout(() => setAddedToCart(false), 2000)
        } else {
            setStockError(result.message || 'Unable to add to cart')
            setTimeout(() => setStockError(null), 3000)
        }
    }

    // Calculate available stock based on selected color
    const getStock = (): number => {
        if (!product) return 0
        if (selectedColor && product.colors && product.colors.length > 0) {
            const colorVariant = product.colors.find(c => c.name === selectedColor.name)
            return colorVariant?.quantity || 0
        }
        return product.stock || 0
    }

    // Get current cart quantity for this product
    const getCurrentCartQty = (): number => {
        if (!product) return 0
        const cartItem = items.find(item =>
            (item._id && product._id && item._id === product._id) ||
            (item.id !== undefined && product.id !== undefined && String(item.id) === String(product.id)) ||
            (item.legacyId !== undefined && product.id !== undefined && String(item.legacyId) === String(product.id)) ||
            (item.id !== undefined && product.legacyId !== undefined && String(item.id) === String(product.legacyId))
        )
        return cartItem?.quantity || 0
    }

    const availableStock = getStock()
    const currentCartQty = getCurrentCartQty()
    const remainingStock = availableStock - currentCartQty
    const isOutOfStock = availableStock === 0
    const maxQuantity = Math.max(0, remainingStock)

    // Get all images including main image, with Google Drive links converted
    const images = getProductImages(product.image, product.images)

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] transition-colors duration-300">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-xs sm:text-sm text-[#5C4E42] dark:text-white/60 mb-4">
                    <Link to="/" className="hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors">Home</Link>
                    <span>/</span>
                    <Link to="/collections" className="hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors">Shop</Link>
                    <span>/</span>
                    <span className="text-[#191614] dark:text-white font-medium truncate max-w-[180px] sm:max-w-none">{product.name}</span>
                </div>

                {/* Back Button */}
                <Button
                    variant="ghost"
                    onClick={() => navigate(-1)}
                    className="mb-5 -ml-2 text-[#5C4E42] dark:text-white/60 hover:text-[#87322A] dark:hover:text-[#E2BE74] hover:bg-[#F3EAD9]/60 dark:hover:bg-white/5"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>

                <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
                    {/* Image Gallery */}
                    <div className="space-y-4">
                        <Card className="overflow-hidden border-[#E8DCC8] dark:border-gray-800 rounded-2xl bg-[#F5ECE0] dark:bg-gray-900 shadow-sm">
                            <CardContent className="p-0">
                                <div className="aspect-square bg-[#F5ECE0] dark:bg-gray-800">
                                    <img
                                        src={images[selectedImage]}
                                        alt={product.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {images.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0">
                                {images.map((img, idx) => (
                                    <Card
                                        key={idx}
                                        className={`cursor-pointer overflow-hidden transition-all flex-shrink-0 w-20 sm:w-auto ${selectedImage === idx
                                            ? 'ring-2 ring-[#87322A] border-[#87322A]'
                                            : 'border-[#E8DCC8] dark:border-gray-700 hover:border-[#C69745]'
                                            } rounded-xl`}
                                        onClick={() => setSelectedImage(idx)}
                                    >
                                        <CardContent className="p-0">
                                            <div className="aspect-square bg-[#F5ECE0] dark:bg-gray-800">
                                                <img
                                                    src={img}
                                                    alt={`${product.name} ${idx + 1}`}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div className="space-y-5">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A6E26] dark:text-[#E2BE74] mb-2">{product.category}</p>
                            <h1
                                className="text-3xl sm:text-5xl font-semibold text-[#191614] dark:text-white mb-3 leading-tight"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {product.name}
                            </h1>

                            <p className="text-2xl sm:text-3xl font-bold text-[#87322A] dark:text-[#E2BE74] mb-4">₹{selectedColor?.price || product.price}</p>
                            <p className="text-sm sm:text-base text-[#5C4E42] dark:text-white/75 leading-relaxed">{product.detailedDescription}</p>
                        </div>

                        {/* Variant Selection */}
                        {product.colors && product.colors.length > 0 && (
                            <div>
                                <p className="text-sm font-medium text-[#191614] dark:text-white mb-3">
                                    Variant: <span className="text-[#87322A] dark:text-[#E2BE74]">{selectedColor?.name}</span>
                                    {selectedColor?.quantity !== undefined && (
                                        <span className={`text-xs ml-2 ${selectedColor.quantity === 0 ? 'text-red-500' : 'text-[#5C4E42] dark:text-white/50'}`}>
                                            ({selectedColor.quantity === 0 ? 'Out of stock' : `${selectedColor.quantity} in stock`})
                                        </span>
                                    )}
                                </p>
                                <div className="flex flex-wrap gap-3">
                                    {product.colors.map((color) => (
                                        <button
                                            key={color.name}
                                            onClick={() => {
                                                setSelectedColor(color)
                                                setQuantity(1)
                                                setStockError(null)
                                            }}
                                            disabled={color.quantity === 0}
                                            className={`w-10 h-10 rounded-full border-2 transition-all ${selectedColor?.name === color.name
                                                ? 'border-[#87322A] ring-2 ring-[#C69745]/50'
                                                : 'border-[#E8DCC8] hover:border-[#C69745]'
                                                } ${color.quantity === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            style={{ backgroundColor: color.value }}
                                            title={`${color.name} - ₹${color.price}${color.quantity === 0 ? ' (Out of stock)' : ` (${color.quantity} available)`}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Quantity Selector */}
                        <div>
                            <p className="text-sm font-medium text-[#191614] dark:text-white mb-3">
                                Quantity
                                {availableStock > 0 && (
                                    <span className="text-xs text-[#5C4E42] dark:text-white/50 ml-2">
                                        ({remainingStock > 0 ? `${remainingStock} available` : 'Max in cart'})
                                    </span>
                                )}
                            </p>
                            <div className="flex items-center gap-3">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                    disabled={isOutOfStock || quantity <= 1}
                                    className="h-11 w-11 rounded-xl border-[#E8DCC8] dark:border-gray-700 text-[#191614] dark:text-white hover:border-[#C69745] hover:bg-[#F3EAD9]/60 dark:hover:bg-white/5 disabled:opacity-50 bg-white dark:bg-[#1A1715]"
                                >
                                    <Minus className="h-4 w-4" />
                                </Button>
                                <span className="text-lg font-semibold text-[#191614] dark:text-white w-12 text-center">{quantity}</span>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                                    disabled={isOutOfStock || quantity >= maxQuantity}
                                    className="h-11 w-11 rounded-xl border-[#E8DCC8] dark:border-gray-700 text-[#191614] dark:text-white hover:border-[#C69745] hover:bg-[#F3EAD9]/60 dark:hover:bg-white/5 disabled:opacity-50 bg-white dark:bg-[#1A1715]"
                                >
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Stock Error Message */}
                        {stockError && (
                            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-xl border border-red-200">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                {stockError}
                            </div>
                        )}

                        {/* Add to Cart Button */}
                        <div className="flex gap-3 pt-1">
                            <Button
                                onClick={() => handleAddToCart()}
                                disabled={isOutOfStock || maxQuantity === 0}
                                className={`flex-1 min-h-[50px] rounded-xl text-base font-semibold shadow-md transition-all active:scale-[0.98] ${isOutOfStock || maxQuantity === 0
                                    ? 'bg-gray-400 text-white cursor-not-allowed'
                                    : addedToCart
                                        ? 'bg-emerald-700 text-white hover:bg-emerald-700'
                                        : 'bg-[#87322A] text-white hover:bg-[#72251F]'
                                    }`}
                            >
                                {addedToCart ? (
                                    <>
                                        <Check className="mr-2 h-5 w-5" />
                                        Added to Cart
                                    </>
                                ) : isOutOfStock ? (
                                    'Out of Stock'
                                ) : maxQuantity === 0 ? (
                                    'Max Quantity in Cart'
                                ) : (
                                    <>
                                        <ShoppingCart className="mr-2 h-5 w-5" />
                                        Add to Cart
                                    </>
                                )}
                            </Button>

                            {/* Wishlist Button */}
                            <Button
                                onClick={() => {
                                    if (product) {
                                        if (isInWishlist(product._id || product.id!)) {
                                            removeFromWishlist(product._id || product.id!)
                                        } else {
                                            addToWishlist(product)
                                        }
                                    }
                                }}
                                variant="outline"
                                size="icon"
                                className={`h-12 w-12 border-2 transition-all ${product && isInWishlist(product._id || product.id!)
                                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-500'
                                        : 'border-amber-200 dark:border-amber-800 text-black/70 dark:text-white/70 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                    }`}
                            >
                                <Heart className={`h-5 w-5 ${product && isInWishlist(product._id || product.id!) ? 'fill-red-500' : ''}`} />
                            </Button>
                        </div>

                        {/* Stock Status */}
                        {!isOutOfStock && product.inStock && (
                            <p className="text-sm text-green-600 flex items-center gap-2">
                                <Check className="h-4 w-4" />
                                In Stock - Ships within 2-3 business days
                            </p>
                        )}

                        {/* Pincode Delivery & COD Checker */}
                        <PincodeChecker />

                        {/* Features */}
                        {product.features && product.features.length > 0 && (
                            <Card className="border-amber-200/60 dark:border-amber-900/30 rounded-xl bg-white dark:bg-gray-900">
                                <CardContent className="p-4 sm:p-6">
                                    <h3 className="text-lg font-[600] text-black dark:text-white mb-4">Key Features</h3>
                                    <ul className="space-y-2">
                                        {product.features.map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-2 text-sm text-black/70 dark:text-white/70">
                                                <Check className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                                                <span>{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>
                        )}

                        {/* Specifications */}
                        {product.specifications && (
                            <Card className="border-amber-200/60 dark:border-amber-900/30 rounded-xl bg-white dark:bg-gray-900">
                                <CardContent className="p-4 sm:p-6">
                                    <h3 className="text-lg font-[600] text-black dark:text-white mb-4">Specifications</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {Object.entries(product.specifications).map(([key, value]) => (
                                            value && (
                                                <div key={key}>
                                                    <p className="text-xs text-black/50 dark:text-white/50 mb-1">
                                                        {key.replace(/([A-Z])/g, ' $1').trim()}
                                                    </p>
                                                    <p className="text-sm font-medium text-black dark:text-white">{value}</p>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>

                {/* Reviews Section */}
                <div className="mt-12 border-t border-amber-200 dark:border-amber-900/50 pt-12">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-[600] text-black dark:text-white">Customer Reviews</h2>
                            {reviewStats && reviewStats.totalReviews > 0 && (
                                <div className="flex items-center gap-3 mt-2">
                                    {renderStars(reviewStats.averageRating, 'md')}
                                    <span className="text-lg font-[600] text-black dark:text-white">{reviewStats.averageRating.toFixed(1)}</span>
                                    <span className="text-black/60 dark:text-white/60">({reviewStats.totalReviews} {reviewStats.totalReviews === 1 ? 'review' : 'reviews'})</span>
                                </div>
                            )}
                        </div>
                        {canReview && !showReviewForm && (
                            <Button
                                onClick={() => setShowReviewForm(true)}
                                className="min-h-[44px] rounded-xl bg-[#87322A] hover:bg-[#72251F] text-white"
                            >
                                <Star className="mr-2 h-4 w-4" />
                                Write a Review
                            </Button>
                        )}
                    </div>

                    {/* Review Success Message */}
                    {reviewSuccess && (
                        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                            <p className="text-green-700">Thank you! Your review has been submitted successfully.</p>
                        </div>
                    )}

                    {/* Review Form */}
                    {showReviewForm && (
                        <Card className="border-amber-200/60 dark:border-amber-900/30 rounded-xl mb-8 bg-white dark:bg-gray-900">
                            <CardContent className="p-6">
                                <h3 className="text-lg font-[600] text-black dark:text-white mb-4">Write Your Review</h3>
                                <form onSubmit={handleSubmitReview} className="space-y-4">
                                    {/* Rating */}
                                    <div>
                                        <label className="block text-sm font-medium text-black/70 dark:text-white/70 mb-2">
                                            Your Rating
                                        </label>
                                        <div className="flex gap-1">
                                            {renderStars(reviewForm.rating, 'lg', true, (r) => setReviewForm({ ...reviewForm, rating: r }))}
                                        </div>
                                    </div>

                                    {/* Title */}
                                    <div>
                                        <label className="block text-sm font-medium text-black/70 dark:text-white/70 mb-2">
                                            Review Title
                                        </label>
                                        <input
                                            type="text"
                                            value={reviewForm.title}
                                            onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                                            placeholder="Summarize your review"
                                            required
                                            className="w-full px-4 py-3 text-base sm:text-sm border border-amber-200 dark:border-amber-900/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 bg-white dark:bg-gray-800 text-black dark:text-white"
                                        />
                                    </div>

                                    {/* Comment */}
                                    <div>
                                        <label className="block text-sm font-medium text-black/70 dark:text-white/70 mb-2">
                                            Your Review
                                        </label>
                                        <textarea
                                            value={reviewForm.comment}
                                            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                                            placeholder="Tell us about your experience with this product"
                                            required
                                            rows={4}
                                            className="w-full px-4 py-3 text-base sm:text-sm border border-amber-200 dark:border-amber-900/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 resize-none bg-white dark:bg-gray-800 text-black dark:text-white"
                                        />
                                    </div>

                                    {reviewError && (
                                        <div className="text-red-600 text-sm flex items-center gap-2">
                                            <AlertCircle className="h-4 w-4" />
                                            {reviewError}
                                        </div>
                                    )}

                                    <div className="flex gap-3">
                                        <Button
                                            type="submit"
                                            disabled={reviewSubmitting}
                                            className="min-h-[44px] rounded-xl bg-[#87322A] hover:bg-[#72251F] text-white"
                                        >
                                            {reviewSubmitting ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Submitting...
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="mr-2 h-4 w-4" />
                                                    Submit Review
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setShowReviewForm(false)
                                                setReviewForm({ rating: 5, title: '', comment: '' })
                                                setReviewError('')
                                            }}
                                            className="border-amber-200 dark:border-amber-900/50 hover:border-amber-400 dark:hover:border-amber-700 bg-white dark:bg-gray-800 text-black dark:text-white hover:bg-amber-50 dark:hover:bg-amber-900/30"
                                        >
                                            Cancel
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {/* Rating Distribution */}
                    {reviewStats && reviewStats.totalReviews > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                            <Card className="border-amber-200/60 dark:border-amber-900/30 rounded-xl bg-white dark:bg-gray-900">
                                <CardContent className="p-6">
                                    <h3 className="text-lg font-[600] text-black dark:text-white mb-4">Rating Breakdown</h3>
                                    <div className="space-y-3">
                                        {[5, 4, 3, 2, 1].map((star) => {
                                            const count = reviewStats.distribution[star] || 0
                                            const percentage = reviewStats.totalReviews > 0 ? (count / reviewStats.totalReviews) * 100 : 0
                                            return (
                                                <div key={star} className="flex items-center gap-3">
                                                    <span className="text-sm text-black/70 dark:text-white/70 w-6">{star}★</span>
                                                    <div className="flex-1 h-2 bg-amber-100 dark:bg-amber-900/30 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-amber-400 rounded-full transition-all"
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-sm text-black/60 dark:text-white/60 w-8">{count}</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Reviews Loading */}
                    {reviewsLoading ? (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-amber-600 mx-auto" />
                            <p className="text-black/60 dark:text-white/60 mt-2">Loading reviews...</p>
                        </div>
                    ) : reviews.length > 0 ? (
                        <div className="space-y-6">
                            {reviews.map((review) => (
                                <Card key={review._id} className="border-amber-200/60 dark:border-amber-900/30 rounded-xl bg-white dark:bg-gray-900">
                                    <CardContent className="p-6">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/50 dark:to-orange-900/50 flex items-center justify-center flex-shrink-0">
                                                    <User className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-[600] text-black dark:text-white">{review.user?.name || 'Anonymous'}</p>
                                                        {review.isVerifiedPurchase && (
                                                            <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                <CheckCircle2 className="h-3 w-3" />
                                                                Verified Purchase
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        {renderStars(review.rating, 'sm')}
                                                        <span className="text-xs text-black/50 dark:text-white/50">
                                                            {new Date(review.createdAt).toLocaleDateString('en-IN', {
                                                                year: 'numeric',
                                                                month: 'long',
                                                                day: 'numeric'
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-4">
                                            <h4 className="font-[600] text-black dark:text-white mb-2">{review.title}</h4>
                                            <p className="text-black/70 dark:text-white/70">{review.comment}</p>
                                        </div>

                                        <div className="mt-4 pt-4 border-t border-amber-100 dark:border-amber-900/30 flex items-center justify-between">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleMarkHelpful(review._id)}
                                                disabled={!isAuthenticated}
                                                className="text-black/60 dark:text-white/60 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                                            >
                                                <ThumbsUp className={`mr-1 h-4 w-4 ${user && review.helpful?.includes(user.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                                                Helpful ({review.helpful?.length || 0})
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-amber-50/50 dark:bg-amber-900/20 rounded-xl">
                            <Star className="h-12 w-12 text-amber-300 dark:text-amber-700 mx-auto mb-4" />
                            <h3 className="text-lg font-[600] text-black dark:text-white mb-2">No Reviews Yet</h3>
                            <p className="text-black/60 dark:text-white/60 mb-4">Be the first to review this product!</p>
                            {isAuthenticated && canReview && (
                                <Button
                                    onClick={() => setShowReviewForm(true)}
                                    className="min-h-[44px] rounded-xl bg-[#87322A] hover:bg-[#72251F] text-white"
                                >
                                    <Star className="mr-2 h-4 w-4" />
                                    Write a Review
                                </Button>
                            )}
                            {!isAuthenticated && (
                                <p className="text-sm text-black/50 mt-2">
                                    <button onClick={() => navigate('/login')} className="text-amber-600 hover:underline">
                                        Log in
                                    </button>
                                    {' '}to write a review
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ProductDetail;
