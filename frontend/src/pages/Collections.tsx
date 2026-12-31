import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X, Eye, ChevronDown, Heart, ShoppingBag, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProductSkeletonGrid } from '@/components/ui/SkeletonCard';
import { ComboBundlesSection } from '@/components/ComboBundlesSection';
import { SEOHead } from '@/components/SEOHead';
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
            setFetchError('Showing our curated collection while we refresh the latest stock.');
            setProducts(vedikaProducts as ExtendedProduct[]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const categories = ['All', 'Hair Care', 'Skin Care', 'Duo Packs'];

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

        const sorted = [...results];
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
        <div className="min-h-screen pt-[74px] sm:pt-24 pb-20 bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] transition-colors duration-300">
            <SEOHead
                title="Shop All Ayurvedic Hair & Skin Care — Vedika Ayurveda"
                description="Browse small-batch cold-pressed Vedika Hair Oil, Kumkumadi Face Brightening Oil, Herbal Hair Cleanser, Saffron Face Pack, Aloe Saffron Gel & Duo Packs."
                canonicalPath="/collections"
            />
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
                {/* Serene Editorial Header */}
                <div className="pb-5 sm:pb-7 border-b border-[#E3D5BE] dark:border-white/10 mb-5 sm:mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74] mb-1.5">
                            Vedika Collection
                        </p>
                        <h1
                            className="text-4xl sm:text-5xl font-medium tracking-tight text-[#191614] dark:text-white leading-none"
                            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                            {searchQuery ? 'Search Results' : selectedCategory === 'All' ? 'Shop All' : selectedCategory}
                        </h1>
                        <p className="mt-2 text-xs sm:text-sm text-[#6A5B4E] dark:text-white/60">
                            {searchQuery
                                ? `${filteredProducts.length} ${filteredProducts.length === 1 ? 'result' : 'results'} for "${searchQuery}"`
                                : 'Small-batch cold-pressed botanicals for skin and hair.'}
                        </p>
                    </div>

                    {/* Minimal Underline Category Tabs */}
                    <div className="flex gap-6 overflow-x-auto scrollbar-hide -mb-px">
                        {categories.map((category) => (
                            <button
                                key={category}
                                type="button"
                                onClick={() => setSelectedCategory(category)}
                                className={`flex-shrink-0 pb-2 text-xs sm:text-[13px] tracking-[0.12em] uppercase transition-all border-b-2 ${selectedCategory === category
                                    ? 'border-[#87322A] text-[#191614] dark:text-white dark:border-[#E2BE74] font-semibold'
                                    : 'border-transparent text-[#7A6A5C] dark:text-white/55 hover:text-[#191614] dark:hover:text-white'
                                    }`}
                            >
                                {category === 'Duo Packs' ? 'Duo Packs · Save' : category}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Duo Packs View OR Full Product Grid + Duo Packs */}
                {selectedCategory === 'Duo Packs' ? (
                    <div className="-mt-10">
                        <ComboBundlesSection />
                    </div>
                ) : (
                    <>
                {/* Quick-Jump Duo Packs Banner for Instant Visibility */}
                <button
                    type="button"
                    onClick={() => document.getElementById('duo-packs')?.scrollIntoView({ behavior: 'smooth' })}
                    className="mb-6 w-full flex items-center justify-between gap-3 rounded-2xl border border-[#C69745]/35 bg-[#FBF4E7] dark:bg-white/[0.04] px-4 py-3 text-left transition-all hover:border-[#87322A]/50"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex h-6 items-center rounded-full bg-[#87322A] px-2.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#FAF5EE] shrink-0">
                            Duo Packs
                        </span>
                        <span className="text-xs sm:text-sm text-[#3D3229] dark:text-white/85 truncate">
                            Pair your daily bottles &amp; save up to <strong>₹100</strong> with bundle codes
                        </span>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#87322A] dark:text-[#E2BE74] shrink-0">
                        View →
                    </span>
                </button>

                {/* Whisper-Clean Search & Sort Bar */}
                <div className="flex flex-col sm:flex-row gap-3 mb-7 sm:mb-9">
                    <div className="flex-1 relative">
                        <Search className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C7B6B]" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Search oils, cleansers, saffron pack..."
                            className="w-full pl-7 pr-8 py-2.5 bg-transparent border-b border-[#D8C7AC] dark:border-white/15 focus:outline-none focus:border-[#87322A] dark:focus:border-[#E2BE74] dark:text-white text-base sm:text-sm placeholder:text-[#9C8C7C] rounded-none"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                aria-label="Clear search"
                                className="absolute right-1 top-1/2 -translate-y-1/2 text-[#8C7B6B] hover:text-[#87322A]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    <div className="flex gap-3 w-full sm:w-auto">
                        <div className="relative flex-1 sm:flex-none">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                                className="w-full sm:w-auto appearance-none bg-transparent border-b border-[#D8C7AC] dark:border-white/15 px-1 py-2.5 pr-7 text-base sm:text-sm focus:outline-none focus:border-[#87322A] cursor-pointer text-[#191614] dark:text-white rounded-none"
                            >
                                <option value="relevant">Featured</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                            </select>
                            <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C7B6B] pointer-events-none" />
                        </div>

                        <Button
                            variant="ghost"
                            onClick={() => setShowFilters(!showFilters)}
                            className="hidden"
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
                    <ProductSkeletonGrid count={8} />
                ) : filteredProducts.length === 0 ? (
                    <EmptyState
                        icon={Search}
                        title="No products found"
                        description={
                            searchQuery
                                ? `No results for "${searchQuery}". Try different keywords.`
                                : 'Try adjusting your filters.'
                        }
                        actionLabel="Reset Filters"
                        onAction={() => {
                            setSelectedCategory('All');
                            setSortBy('relevant');
                            clearSearch();
                        }}
                    />
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10">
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
                                    className={`cv-auto group flex flex-col justify-between ${isOutOfStock ? 'opacity-75' : ''}`}
                                >
                                    {/* Frameless Editorial Image */}
                                    <div>
                                        <div
                                            className="relative aspect-[4/5] rounded-2xl bg-[#EFE4D4] dark:bg-white/5 overflow-hidden cursor-pointer"
                                            onClick={() => navigate(`/product/${product._id || product.id}`)}
                                        >
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (productId) {
                                                        if (inWishlist) removeFromWishlist(productId);
                                                        else addToWishlist(product);
                                                    }
                                                }}
                                                className={`absolute top-2.5 right-2.5 z-10 h-8 w-8 flex items-center justify-center rounded-full backdrop-blur-sm transition-all ${inWishlist
                                                    ? 'bg-[#87322A] text-white'
                                                    : 'bg-[#FFFCF8]/80 dark:bg-black/45 text-[#4A3E35] dark:text-white hover:bg-[#FFFCF8]'
                                                    }`}
                                                aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                                            >
                                                <Heart className={`h-3.5 w-3.5 ${inWishlist ? 'fill-white' : 'stroke-[1.75]'}`} />
                                            </button>

                                            {isOutOfStock && (
                                                <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider bg-[#191614]/80 text-white rounded-full">
                                                    Sold Out
                                                </span>
                                            )}

                                            {/* Desktop-only quiet hover pill */}
                                            <div className="hidden sm:flex absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 items-end justify-center pb-4">
                                                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#FFFCF8]/95 rounded-full text-[11px] font-medium tracking-wider uppercase text-[#191614] shadow-sm">
                                                    <Eye className="h-3.5 w-3.5 text-[#87322A]" />
                                                    Quick View
                                                </span>
                                            </div>

                                            <LazyImage
                                                src={convertGoogleDriveLink(product.image)}
                                                alt={product.name}
                                                className={`w-full h-full object-cover transition-transform duration-700 ${isOutOfStock ? 'grayscale' : 'group-hover:scale-105'}`}
                                            />
                                        </div>

                                        {/* Quiet Editorial Details */}
                                        <div
                                            className="pt-3 cursor-pointer"
                                            onClick={() => navigate(`/product/${product._id || product.id}`)}
                                        >
                                            <p className="text-[10px] font-medium tracking-[0.18em] uppercase text-[#9A6E26] dark:text-[#E2BE74] mb-1">
                                                {product.category}
                                            </p>

                                            <h3
                                                className="text-[16px] sm:text-lg font-medium leading-snug line-clamp-2 min-h-[2.6rem] text-[#191614] dark:text-white group-hover:text-[#87322A] dark:group-hover:text-[#E2BE74] transition-colors"
                                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                                            >
                                                {product.name}
                                            </h3>

                                            <div className="mt-1.5 flex items-baseline gap-2">
                                                <span className="text-sm sm:text-[15px] font-semibold text-[#191614] dark:text-white tabular-nums">
                                                    ₹{Math.round(product.price).toLocaleString('en-IN')}
                                                </span>
                                                {product.originalPrice && (
                                                    <span className="text-[11px] text-[#9C8C7C] line-through tabular-nums">
                                                        ₹{Math.round(product.originalPrice).toLocaleString('en-IN')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Sleek Outlined Pill CTA */}
                                    <div className="pt-3">
                                        <button
                                            type="button"
                                            disabled={isOutOfStock || isAdding}
                                            onClick={(e) => handleAddToCart(e, product)}
                                            className={`w-full min-h-[40px] px-3 rounded-full text-xs font-medium tracking-[0.06em] flex items-center justify-center gap-1.5 transition-all duration-300 ${isOutOfStock
                                                ? 'border border-[#D8C7AC] text-[#9C8C7C] cursor-not-allowed'
                                                : isAdded
                                                    ? 'bg-emerald-700 text-white'
                                                    : 'border border-[#87322A]/45 text-[#87322A] dark:border-[#E2BE74]/45 dark:text-[#E2BE74] hover:bg-[#87322A] hover:text-white hover:border-[#87322A] active:scale-[0.98]'
                                                }`}
                                        >
                                            {isAdded ? (
                                                <>
                                                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                                    <span>Added</span>
                                                </>
                                            ) : isOutOfStock ? (
                                                <span>Sold Out</span>
                                            ) : (
                                                <>
                                                    <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
                                                    <span>{isAdding ? 'Adding...' : 'Add to Bag'}</span>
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
                {/* Curated Ritual Combo Kits */}
                <ComboBundlesSection />
                    </>
                )}
            </div>
        </div>
    );
}
