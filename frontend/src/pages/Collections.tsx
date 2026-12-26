import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, Search, X, Eye, ChevronDown, Bell, Heart, ShoppingBag, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/ErrorState';
import { API_URL } from '@/config/api';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import type { Product } from '@/types/product';
import { vedikaProducts } from '@/data/products';
import { useDebounce, LazyImage, fetchWithCache } from '@/lib/cache';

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
        if (match?.[1]) {
            return `https://lh3.googleusercontent.com/d/${match[1]}=${size}`;
        }
    }
    return url;
};

interface ExtendedProduct extends Product {
    originalPrice?: number;
    rating?: number;
    reviews?: number;
}

export default function Collections() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [products, setProducts] = useState<ExtendedProduct[]>(vedikaProducts as ExtendedProduct[]);
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [sortBy, setSortBy] = useState<'relevant' | 'price-low' | 'price-high'>('relevant');
    const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
    const [showFilters, setShowFilters] = useState(false);
    const [addingId, setAddingId] = useState<string | number | null>(null);
    const [addedIds, setAddedIds] = useState<Record<string | number, boolean>>({});
    // Pagination
    const [visibleCount, setVisibleCount] = useState(12);
    // Debounce search input so we don't fire on every keystroke
    const debouncedSearch = useDebounce(searchQuery, 400);
    const navigate = useNavigate();
    const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
    const { addToCart } = useCart();

    // Sync search query from URL
    useEffect(() => {
        const query = searchParams.get('q') || '';
        setSearchQuery(query);
        const category = searchParams.get('category');
        if (category) {
            setSelectedCategory(category.charAt(0).toUpperCase() + category.slice(1));
        }
    }, [searchParams]);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        setFetchError(null);
        try {
            // Short 15s client cache + in-flight deduplication so Admin updates appear quickly
            const data = await fetchWithCache<{ products?: Product[] } | Product[]>(
                `${API_URL}/products`,
                15 * 1000,
            );
            const productList = Array.isArray(data) ? data : (data.products || []);
            if (productList.length > 0) {
                const productsWithPrices = productList.map((p: Product) => ({
                    ...p,
                    originalPrice: Math.round(p.price * 1.6),
                }));
                setProducts(productsWithPrices);
                return;
            }
            setProducts(vedikaProducts as ExtendedProduct[]);
        } catch {
            setFetchError('Could not reach live catalog — showing offline preview.');
            setProducts(vedikaProducts as ExtendedProduct[]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const categories = ['All', 'Hair Care', 'Skin Care'];

    // Debounced: URL is only updated after user stops typing for 400 ms
    const handleSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    // Sync URL params after debounce settles (preserve existing category filter)
    useEffect(() => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            if (debouncedSearch.trim()) {
                next.set('q', debouncedSearch.trim());
            } else {
                next.delete('q');
            }
            return next;
        }, { replace: true });
    }, [debouncedSearch, setSearchParams]);

    const clearSearch = () => {
        setSearchQuery('');
        setSearchParams({});
    };

    // Helper to calculate total stock for a product
    const getProductStock = (product: ExtendedProduct): number => {
        if (product.colors && product.colors.length > 0) {
            return product.colors.reduce((total, color) => total + (color.quantity || 0), 0);
        }
        return product.stock || 0;
    };

    const handleAddToCart = async (e: React.MouseEvent, product: ExtendedProduct) => {
        e.stopPropagation();
        const pId = product._id || product.id;
        if (!pId || getProductStock(product) === 0 || addingId === pId) return;

        setAddingId(pId);
        try {
            await addToCart(product, 1);
            setAddedIds((prev) => ({ ...prev, [pId]: true }));
            setTimeout(() => {
                setAddedIds((prev) => ({ ...prev, [pId]: false }));
                setAddingId(null);
            }, 1800);
        } catch {
            setAddingId(null);
        }
    };

    const filteredProducts = useMemo(() => {
        // Use debouncedSearch (stable value) rather than the live searchQuery
        // to avoid filtering on every keystroke
        const results = products.filter((product) => {
            let matchesSearch = true;
            if (debouncedSearch.trim()) {
                const searchLower = debouncedSearch.toLowerCase();
                matchesSearch =
                    product.name.toLowerCase().includes(searchLower) ||
                    product.description.toLowerCase().includes(searchLower) ||
                    product.category.toLowerCase().includes(searchLower);
            }
            const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
            return matchesSearch && matchesCategory;
        });

        let sorted = [...results];
        if (sortBy === 'price-low')  sorted.sort((a, b) => a.price - b.price);
        if (sortBy === 'price-high') sorted.sort((a, b) => b.price - a.price);

        // Always move out-of-stock items to the bottom
        sorted.sort((a, b) => {
            const aStock = getProductStock(a);
            const bStock = getProductStock(b);
            if (aStock === 0 && bStock > 0) return 1;
            if (aStock > 0 && bStock === 0) return -1;
            return 0;
        });

        return sorted;
    }, [selectedCategory, sortBy, products, debouncedSearch]);

    // Paginated slice — only renders visibleCount cards at a time
    const paginatedProducts = useMemo(
        () => filteredProducts.slice(0, visibleCount),
        [filteredProducts, visibleCount]
    );

    const hasMore = visibleCount < filteredProducts.length;

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] transition-colors duration-300">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-[#191614]/60 dark:text-white/60 mb-6 font-['Plus_Jakarta_Sans']">
                    <Link to="/" className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors">Home</Link>
                    <span>/</span>
                    <span className="text-[#191614] dark:text-white font-medium">Curations</span>
                </div>

                {/* Header */}
                <div className="mb-8">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#87322A]/10 text-[#87322A] dark:bg-amber-900/30 dark:text-amber-300 mb-3 font-['Plus_Jakarta_Sans']">
                        <Sparkles className="w-3.5 h-3.5" />
                        Ayurvedic Formulations
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-2">
                        {searchQuery ? 'Search Results' : selectedCategory === 'All' ? 'Complete Ayurvedic Curations' : selectedCategory}
                    </h1>
                    <p className="text-[#191614]/70 dark:text-white/70 font-['Plus_Jakarta_Sans'] text-sm sm:text-base">
                        {searchQuery
                            ? `${filteredProducts.length} results for "${searchQuery}"`
                            : `Handcrafted with cold-pressed oils, sacred Vedic botanicals & zero synthetic additives.`}
                    </p>
                </div>

                {/* Category Tabs */}
                <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide font-['Plus_Jakarta_Sans']">
                    {categories.map((category) => (
                        <button
                            key={category}
                            onClick={() => setSelectedCategory(category)}
                            className={`flex-shrink-0 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 ${selectedCategory === category
                                ? 'bg-[#87322A] text-white shadow-md'
                                : 'bg-[#FAF5EE] dark:bg-[#1E1B18] text-[#191614]/70 dark:text-white/70 hover:bg-[#F3EAD9] dark:hover:bg-gray-800 border border-[#E8DCC8] dark:border-gray-800'
                                }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                {/* Search & Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-4 mb-8 font-['Plus_Jakarta_Sans']">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#191614]/40 dark:text-white/40" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Search Vedic oils, cleansers, saffron pack..."
                            className="w-full pl-12 pr-10 py-3 bg-white dark:bg-[#1A1715] border border-[#E8DCC8] dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#87322A] focus:border-[#87322A] dark:text-white text-base sm:text-sm"
                        />
                        {searchQuery && (
                            <button
                                onClick={clearSearch}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#191614]/40 dark:text-white/40 hover:text-[#87322A]"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        )}
                    </div>

                    {/* Sort & Filter */}
                    <div className="flex gap-3 w-full sm:w-auto">
                        <div className="relative flex-1 sm:flex-none">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                                className="w-full sm:w-auto appearance-none bg-white dark:bg-[#1A1715] border border-[#E8DCC8] dark:border-gray-800 rounded-xl px-4 py-3 pr-10 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#87322A] cursor-pointer text-[#191614] dark:text-white"
                            >
                                <option value="relevant">Most Relevant</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#191614]/40 dark:text-white/40 pointer-events-none" />
                        </div>

                        <Button
                            variant="outline"
                            onClick={() => setShowFilters(!showFilters)}
                            className="border-[#E8DCC8] dark:border-gray-800 hover:bg-[#F3EAD9] dark:hover:bg-gray-800 lg:hidden"
                        >
                            <SlidersHorizontal className="h-4 w-4 mr-2" />
                            Filters
                        </Button>
                    </div>
                </div>

                {/* Error banner with retry when live API fails */}
                {fetchError && (
                    <ErrorState
                        compact
                        message={fetchError}
                        onRetry={fetchProducts}
                    />
                )}

                {/* Products Grid */}
                {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="bg-white dark:bg-[#1A1715] rounded-2xl border border-[#E8DCC8] dark:border-gray-800 overflow-hidden">
                                <div className="aspect-square shimmer dark:bg-gray-800" />
                                <div className="p-4 space-y-3">
                                    <div className="h-4 shimmer dark:bg-gray-800 rounded w-3/4" />
                                    <div className="h-4 shimmer dark:bg-gray-800 rounded w-full" />
                                    <div className="h-3 shimmer dark:bg-gray-800 rounded w-1/2" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-20 font-['Plus_Jakarta_Sans']">
                        <Search className="h-20 w-20 text-[#C69745]/40 mx-auto mb-6" />
                        <h2 className="text-2xl font-bold font-['Cormorant_Garamond'] text-[#191614] dark:text-white mb-4">No products found</h2>
                        <p className="text-[#191614]/60 dark:text-white/60 mb-8">
                            {searchQuery
                                ? `No results for "${searchQuery}". Try different keywords.`
                                : 'Try adjusting your filters.'}
                        </p>
                        <Button
                            onClick={() => {
                                setSelectedCategory('All');
                                setSortBy('relevant');
                                clearSearch();
                            }}
                            className="bg-[#87322A] text-white hover:bg-[#72251F]"
                        >
                            Reset Filters
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                        {paginatedProducts.map((product) => {
                            const productStock = getProductStock(product);
                            const isOutOfStock = productStock === 0;
                            const productId = product._id || product.id;
                            const inWishlist = productId ? isInWishlist(productId) : false;
                            const isAdding = Boolean(productId && addingId === productId);
                            const isAdded = Boolean(productId && addedIds[productId]);

                            return (
                                <div
                                    key={product._id || product.id}
                                    className={`cv-auto group bg-white dark:bg-[#1A1715] rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-300 ${isOutOfStock
                                        ? 'border-gray-200 dark:border-gray-800 opacity-80'
                                        : 'border-[#EBE2D3] dark:border-gray-800/80 hover:border-[#C69745]/60 dark:hover:border-[#C69745]/50 hover:shadow-xl'
                                        }`}
                                >
                                    {/* Top Area: Image & Badges */}
                                    <div>
                                        <div
                                            className="relative aspect-square bg-[#F5ECE0] dark:bg-gray-800 overflow-hidden cursor-pointer"
                                            onClick={() => navigate(`/product/${product._id || product.id}`)}
                                        >
                                            {/* Wishlist Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (productId) {
                                                        if (inWishlist) {
                                                            removeFromWishlist(productId);
                                                        } else {
                                                            addToWishlist(product);
                                                        }
                                                    }
                                                }}
                                                className={`absolute top-3 right-3 z-10 p-2 rounded-full shadow-md transition-all ${inWishlist
                                                    ? 'bg-[#87322A] text-white'
                                                    : 'bg-white/90 dark:bg-gray-800/90 text-gray-600 dark:text-gray-300 hover:bg-red-50 hover:text-[#87322A]'
                                                    }`}
                                                title={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                                            >
                                                <Heart className={`h-4 w-4 ${inWishlist ? 'fill-white' : ''}`} />
                                            </button>

                                            {isOutOfStock ? (
                                                <span className="absolute top-3 left-3 z-10 px-2.5 py-1 text-xs font-semibold bg-gray-600 text-white rounded-md">
                                                    Out of Stock
                                                </span>
                                            ) : (
                                                <span className="absolute top-3 left-3 z-10 px-2.5 py-1 text-[10px] sm:text-xs font-semibold tracking-wide uppercase bg-[#87322A] text-white rounded-md shadow-sm">
                                                    100% Ayurvedic
                                                </span>
                                            )}

                                            {/* Quick Action Overlay */}
                                            <div className={`absolute inset-0 ${isOutOfStock ? 'bg-black/40' : 'bg-black/25'} opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-3 gap-2`}>
                                                {isOutOfStock ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            alert('We will notify you when this Ayurvedic formulation is back in stock!');
                                                        }}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 rounded-full text-xs font-medium text-white shadow-lg hover:bg-amber-700"
                                                    >
                                                        <Bell className="h-3.5 w-3.5" />
                                                        Notify Me
                                                    </button>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/95 rounded-full text-xs font-medium text-[#191614] shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300 hover:bg-white">
                                                        <Eye className="h-3.5 w-3.5 text-[#87322A]" />
                                                        View Ritual
                                                    </span>
                                                )}
                                            </div>

                                            {/* LazyImage: renders shimmer, only loads when entering viewport */}
                                            <LazyImage
                                                src={convertGoogleDriveLink(product.image)}
                                                alt={product.name}
                                                className={`w-full h-full object-cover transition-transform duration-700 ${isOutOfStock ? 'grayscale' : 'group-hover:scale-105'}`}
                                            />
                                        </div>

                                        {/* Product Info */}
                                        <div
                                            className="p-3 sm:p-4 cursor-pointer"
                                            onClick={() => navigate(`/product/${product._id || product.id}`)}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[11px] font-semibold tracking-wider uppercase text-[#87322A] dark:text-[#D4AF37]">
                                                    {product.category}
                                                </span>
                                                {product.rating && (
                                                    <span className="text-[11px] font-medium text-[#191614]/60 dark:text-white/60">
                                                        ★ {product.rating}
                                                    </span>
                                                )}
                                            </div>

                                            <h3 className="text-sm font-semibold font-['Plus_Jakarta_Sans'] line-clamp-2 mb-2 min-h-[2.5rem] text-[#191614] dark:text-white group-hover:text-[#87322A] dark:group-hover:text-amber-400 transition-colors">
                                                {product.name}
                                            </h3>

                                            <div className="flex items-baseline gap-2 mb-1">
                                                <span className="text-lg font-bold text-[#191614] dark:text-white">₹{product.price}</span>
                                                {product.originalPrice && (
                                                    <span className="text-xs text-[#191614]/40 dark:text-white/40 line-through">₹{product.originalPrice}</span>
                                                )}
                                            </div>

                                            <p className="text-[11px] text-[#191614]/50 dark:text-white/50">
                                                {isOutOfStock ? 'Currently unavailable' : 'Inclusive of all taxes'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Bottom Area: Direct Add to Cart Button */}
                                    <div className="px-3 pb-3 sm:px-4 sm:pb-4 pt-1">
                                        <button
                                            type="button"
                                            disabled={isOutOfStock || isAdding}
                                            onClick={(e) => handleAddToCart(e, product)}
                                            className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all duration-300 shadow-sm ${isOutOfStock
                                                ? 'bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                                                : isAdded
                                                    ? 'bg-emerald-700 text-white shadow-md'
                                                    : 'bg-[#87322A] hover:bg-[#72251F] active:scale-[0.98] text-white hover:shadow-md'
                                                }`}
                                        >
                                            {isAdded ? (
                                                <>
                                                    <Check className="h-4 w-4 stroke-[2.5]" />
                                                    <span>Added to Cart</span>
                                                </>
                                            ) : isOutOfStock ? (
                                                <span>Sold Out</span>
                                            ) : (
                                                <>
                                                    <ShoppingBag className="h-4 w-4" />
                                                    <span>{isAdding ? 'Adding...' : 'Add to Cart'}</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Load More — paginate large lists instead of rendering all at once */}
                    {hasMore && (
                        <div className="flex justify-center mt-10">
                            <button
                                onClick={() => setVisibleCount(c => c + 12)}
                                className="px-8 py-3 rounded-full bg-[#87322A] text-white font-semibold text-sm hover:bg-[#72251F] transition-colors shadow-md"
                            >
                                Load More ({filteredProducts.length - visibleCount} remaining)
                            </button>
                        </div>
                    )}
                    </>
                )}
            </div>
        </div>
    );
}
