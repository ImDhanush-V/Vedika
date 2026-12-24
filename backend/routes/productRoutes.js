import express from 'express';
import {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    searchProducts,
    getProductStats
} from '../controllers/productController.js';
import { authMiddleware } from '../middleware/auth.js';

// Security imports
import { sensitiveLimiter, publicLimiter } from '../middleware/rateLimiter.js';
import {
    validateProduct,
    validateMongoId,
    validateProductIdentifier,
    validateSearch,
    validatePagination,
    allowedFields
} from '../middleware/validation.js';

// Cache middleware
import { cacheMiddleware, TTL } from '../config/cache.js';

const router = express.Router();

// =============================================================================
// PUBLIC ROUTES
// =============================================================================

/**
 * @route   GET /api/products
 * @desc    Get all products with pagination + server-side caching
 * @access  Public
 */
router.get('/',
    publicLimiter,
    validatePagination,
    getAllProducts  // controller handles its own caching internally
);

/**
 * @route   GET /api/products/search
 * @desc    Search products — debounced on client, cached on server
 * @access  Public
 */
router.get('/search',
    publicLimiter,
    validateSearch,
    searchProducts
);

/**
 * @route   GET /api/products/stats/summary
 * @desc    Get product statistics (admin) — 2-min cache
 * @access  Private
 */
router.get('/stats/summary',
    authMiddleware,
    cacheMiddleware(TTL.PRODUCT_STATS),
    getProductStats
);

/**
 * @route   GET /api/products/:id
 * @desc    Get product by ID — 10-min cache per ID
 * @access  Public
 */
router.get('/:id',
    publicLimiter,
    validateProductIdentifier,
    getProductById
);

// =============================================================================
// ADMIN ROUTES (PROTECTED) — write ops bypass cache, controller invalidates
// =============================================================================

/**
 * @route   POST /api/products
 * @desc    Create new product
 * @access  Private (Admin)
 */
router.post('/',
    authMiddleware,
    sensitiveLimiter,
    allowedFields([
        'name', 'category', 'price', 'image', 'images', 'description',
        'detailedDescription', 'features', 'specifications', 'colors',
        'stock', 'inStock', 'brand', 'legacyId', 'theme', 'headline',
        'subheadline', 'badge', 'volumeText', 'botanicalAccent', 'bgGradient',
        'scrollyFeatures', 'rating', 'reviews'
    ]),
    validateProduct,
    createProduct
);

/**
 * @route   PUT /api/products/:id
 * @desc    Update product
 * @access  Private (Admin)
 */
router.put('/:id',
    authMiddleware,
    sensitiveLimiter,
    validateMongoId,
    allowedFields([
        'name', 'category', 'price', 'image', 'images', 'description',
        'detailedDescription', 'features', 'specifications', 'colors',
        'stock', 'inStock', 'brand', 'legacyId', 'theme', 'headline',
        'subheadline', 'badge', 'volumeText', 'botanicalAccent', 'bgGradient',
        'scrollyFeatures', 'rating', 'reviews'
    ]),
    updateProduct
);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete product
 * @access  Private (Admin)
 */
router.delete('/:id',
    authMiddleware,
    sensitiveLimiter,
    validateMongoId,
    deleteProduct
);

export default router;
