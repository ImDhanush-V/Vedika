import Product from '../models/Product.js';
import { query } from '../config/db.js';
import { isValidId } from '../db/idUtils.js';
import {
    getCache, setCache, delCacheByPrefix, delCache,
    CacheKeys, TTL
} from '../config/cache.js';

// =============================================================================
// GET ALL PRODUCTS — paginated, filtered, cached
// =============================================================================
export const getAllProducts = async (req, res) => {
    try {
        const {
            category,
            search,
            theme,
            page    = 1,
            limit   = 50,       // default page size
            sort    = 'legacyId',
            order   = 'asc',
        } = req.query;

        const pageNum  = Math.max(1, parseInt(page,  10) || 1);
        const limitNum = Math.min(100, parseInt(limit, 10) || 50); // cap at 100
        const skip     = (pageNum - 1) * limitNum;

        // Cache key includes all query params so different filters get own slots
        const cacheKey = CacheKeys.allProducts(
            `${category}|${search}|${theme}|${pageNum}|${limitNum}|${sort}|${order}`
        );

        const cached = getCache(cacheKey);
        if (cached) return res.json(cached);

        const filter = {};
        if (category && category !== 'All') filter.category = category;
        if (theme)  filter.theme = theme;

        if (search) {
            // Use MongoDB text index when available, fall back to $regex
            try {
                filter.$text = { $search: search };
            } catch {
                filter.$or = [
                    { name:        { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } },
                    { category:    { $regex: search, $options: 'i' } },
                ];
            }
        }

        const sortDir   = order === 'desc' ? -1 : 1;
        const sortField = ['price', 'rating', 'createdAt', 'legacyId', 'name'].includes(sort)
            ? sort
            : 'legacyId';
        const sortObj = { [sortField]: sortDir, createdAt: -1 };

        // Execute count + find in PARALLEL — fixes N+1 / serial await pattern
        const [total, products] = await Promise.all([
            Product.countDocuments(filter),
            Product.find(filter)
                .sort(sortObj)
                .skip(skip)
                .limit(limitNum)
                // Only select fields actually needed by the frontend list view
                .select('_id legacyId name category price image inStock stock rating reviews badge theme colors'),
        ]);

        const result = {
            products,
            pagination: {
                total,
                page:       pageNum,
                limit:      limitNum,
                totalPages: Math.ceil(total / limitNum),
                hasNext:    pageNum * limitNum < total,
                hasPrev:    pageNum > 1,
            },
        };

        setCache(cacheKey, result, TTL.PRODUCTS_LIST);
        res.json(result);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// =============================================================================
// GET SINGLE PRODUCT — cached per ID
// =============================================================================
export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const cacheKey = CacheKeys.product(id);

        const cached = getCache(cacheKey);
        if (cached) return res.json(cached);

        let product = null;

        if (isValidId(id)) {
            product = await Product.findById(id);
        }

        if (!product) {
            const numId    = Number(id);
            const queryOr  = [];
            if (!isNaN(numId) && numId > 0) queryOr.push({ legacyId: numId });
            queryOr.push({ theme: id });
            queryOr.push({ name:  id });
            product = await Product.findOne({ $or: queryOr });
        }

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        setCache(cacheKey, product, TTL.PRODUCT_DETAIL);
        res.json(product);
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// =============================================================================
// CREATE PRODUCT (Admin) — invalidates cache
// =============================================================================
export const createProduct = async (req, res) => {
    try {
        const {
            name, legacyId, theme, headline, subheadline, badge, volumeText,
            botanicalAccent, bgGradient, category, price, image, images,
            description, detailedDescription, features, scrollyFeatures,
            specifications, colors, stock, inStock, rating, reviews
        } = req.body;

        if (!name?.trim())        return res.status(400).json({ message: 'Product name is required' });
        if (!category)             return res.status(400).json({ message: 'Category is required' });
        if (!price || isNaN(price) || price <= 0) return res.status(400).json({ message: 'Valid price is required' });
        if (!image?.trim())        return res.status(400).json({ message: 'Main product image is required' });
        if (!description?.trim())  return res.status(400).json({ message: 'Description is required' });

        const productStock = Number(stock) || 50;
        const product = new Product({
            name: name.trim(),
            legacyId:            legacyId ? Number(legacyId) : undefined,
            theme:               theme?.trim() || undefined,
            headline:            headline?.trim()      || '',
            subheadline:         subheadline?.trim()   || '',
            badge:               badge?.trim()         || '',
            volumeText:          volumeText?.trim()    || '',
            botanicalAccent:     botanicalAccent       || '',
            bgGradient:          bgGradient            || '',
            category,
            price:               Number(price),
            image:               image.trim(),
            images:              images?.length > 0 ? images : [image.trim()],
            description:         description.trim(),
            detailedDescription: detailedDescription?.trim() || '',
            features:            features       || [],
            scrollyFeatures:     scrollyFeatures || [],
            specifications:      specifications  || {},
            colors:              colors          || [],
            stock:               productStock,
            inStock:             inStock !== false && productStock > 0,
            rating:              Number(rating)  || 4.8,
            reviews:             Number(reviews) || 0,
        });

        const savedProduct = await product.save();

        // Invalidate all product & search caches
        delCacheByPrefix('products:');
        delCacheByPrefix('search:');
        res.status(201).json(savedProduct);
    } catch (error) {
        console.error('Error creating product:', error);
        res.status(400).json({ message: error.message });
    }
};

// =============================================================================
// UPDATE PRODUCT (Admin) — invalidates cache
// =============================================================================
export const updateProduct = async (req, res) => {
    try {
        const {
            name, legacyId, theme, headline, subheadline, badge, volumeText,
            botanicalAccent, bgGradient, category, price, image, images,
            description, detailedDescription, features, scrollyFeatures,
            specifications, colors, stock, inStock, rating, reviews
        } = req.body;

        const updateData = {};
        if (name            !== undefined) updateData.name               = name.trim();
        if (legacyId        !== undefined) updateData.legacyId           = Number(legacyId);
        if (theme           !== undefined) updateData.theme              = theme?.trim();
        if (headline        !== undefined) updateData.headline           = headline?.trim();
        if (subheadline     !== undefined) updateData.subheadline        = subheadline?.trim();
        if (badge           !== undefined) updateData.badge              = badge?.trim();
        if (volumeText      !== undefined) updateData.volumeText         = volumeText?.trim();
        if (botanicalAccent !== undefined) updateData.botanicalAccent    = botanicalAccent;
        if (bgGradient      !== undefined) updateData.bgGradient         = bgGradient;
        if (category        !== undefined) updateData.category           = category;
        if (price           !== undefined) updateData.price              = Number(price);
        if (image           !== undefined) updateData.image              = image.trim();
        if (images          !== undefined) updateData.images             = images;
        if (description     !== undefined) updateData.description        = description.trim();
        if (detailedDescription !== undefined) updateData.detailedDescription = detailedDescription?.trim() || '';
        if (features        !== undefined) updateData.features           = features;
        if (scrollyFeatures !== undefined) updateData.scrollyFeatures    = scrollyFeatures;
        if (specifications  !== undefined) updateData.specifications     = specifications;
        if (colors          !== undefined) updateData.colors             = colors;
        if (stock           !== undefined) {
            updateData.stock   = Number(stock) || 0;
            updateData.inStock = Number(stock) > 0;
        } else if (inStock  !== undefined) {
            updateData.inStock = inStock;
        }
        if (rating  !== undefined) updateData.rating  = Number(rating)  || 0;
        if (reviews !== undefined) updateData.reviews = Number(reviews) || 0;

        let product = null;
        const opts  = { new: true, runValidators: true };

        if (isValidId(req.params.id)) {
            product = await Product.findByIdAndUpdate(req.params.id, updateData, opts);
        } else {
            product = await Product.findOneAndUpdate(
                { $or: [{ legacyId: Number(req.params.id) || 0 }, { theme: req.params.id }] },
                updateData,
                opts
            );
        }

        if (!product) return res.status(404).json({ message: 'Product not found' });

        // Invalidate specific product, list, and search caches
        delCache(CacheKeys.product(req.params.id));
        delCache(CacheKeys.product(String(product._id)));
        delCacheByPrefix('products:');
        delCacheByPrefix('search:');

        res.json(product);
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(400).json({ message: error.message });
    }
};

// =============================================================================
// DELETE PRODUCT (Admin) — invalidates cache
// =============================================================================
export const deleteProduct = async (req, res) => {
    try {
        let product = null;
        if (isValidId(req.params.id)) {
            product = await Product.findByIdAndDelete(req.params.id);
        } else {
            product = await Product.findOneAndDelete({
                $or: [{ legacyId: Number(req.params.id) || 0 }, { theme: req.params.id }],
            });
        }

        if (!product) return res.status(404).json({ message: 'Product not found' });

        delCache(CacheKeys.product(req.params.id));
        delCacheByPrefix('products:');
        delCacheByPrefix('search:');

        res.json({ message: 'Product deleted successfully', deletedProduct: product });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// =============================================================================
// SEARCH PRODUCTS — uses text index, cached, paginated
// =============================================================================
export const searchProducts = async (req, res) => {
    try {
        const {
            q, category, minPrice, maxPrice, sort,
            page = 1, limit = 20,
        } = req.query;

        const pageNum  = Math.max(1, parseInt(page,  10) || 1);
        const limitNum = Math.min(50, parseInt(limit, 10) || 20);
        const skip     = (pageNum - 1) * limitNum;

        const cacheKey = `search:${q}|${category}|${minPrice}|${maxPrice}|${sort}|${pageNum}`;
        const cached = getCache(cacheKey);
        if (cached) return res.json(cached);

        const query = {};
        if (q) {
            query.$or = [
                { name:                { $regex: q, $options: 'i' } },
                { description:         { $regex: q, $options: 'i' } },
                { detailedDescription: { $regex: q, $options: 'i' } },
            ];
        }
        if (category && category !== 'All') query.category = category;
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        let sortOption = { legacyId: 1, createdAt: -1 };
        if (sort === 'price-low')  sortOption = { price:  1 };
        if (sort === 'price-high') sortOption = { price: -1 };
        if (sort === 'rating')     sortOption = { rating: -1 };

        const [total, products] = await Promise.all([
            Product.countDocuments(query),
            Product.find(query)
                .sort(sortOption)
                .skip(skip)
                .limit(limitNum)
                .select('_id legacyId name category price image inStock stock rating reviews badge theme'),
        ]);

        const result = {
            products,
            pagination: {
                total,
                page:       pageNum,
                limit:      limitNum,
                totalPages: Math.ceil(total / limitNum),
                hasNext:    pageNum * limitNum < total,
            },
        };

        setCache(cacheKey, result, TTL.PRODUCTS_LIST);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
};

// =============================================================================
// PRODUCT STATS (Admin) — cached short-TTL
// =============================================================================
export const getProductStats = async (req, res) => {
    try {
        const cacheKey = CacheKeys.productStats;
        const cached = getCache(cacheKey);
        if (cached) return res.json(cached);

        // Run all aggregations in parallel using PostgreSQL SQL
        const [totalProducts, inStockProducts, outOfStockProducts, categoryRes, priceRes, recentProducts] =
            await Promise.all([
                Product.countDocuments(),
                Product.countDocuments({ inStock: true }),
                Product.countDocuments({ inStock: false }),
                query(
                    `SELECT category AS _id,
                            COUNT(*)::int AS count,
                            COALESCE(AVG(price), 0)::float AS "avgPrice",
                            COALESCE(SUM(price), 0)::float AS "totalValue"
                     FROM products
                     GROUP BY category
                     ORDER BY count DESC`
                ),
                query(
                    `SELECT COALESCE(MIN(price), 0)::float AS "minPrice",
                            COALESCE(MAX(price), 0)::float AS "maxPrice",
                            COALESCE(AVG(price), 0)::float AS "avgPrice"
                     FROM products`
                ),
                Product.find()
                    .sort({ createdAt: -1 })
                    .limit(5)
                    .select('name category price image createdAt stock inStock'),
            ]);

        const result = {
            totalProducts,
            inStockProducts,
            outOfStockProducts,
            categoryStats: categoryRes.rows,
            priceStats: priceRes.rows[0] || { minPrice: 0, maxPrice: 0, avgPrice: 0 },
            recentProducts,
        };

        setCache(cacheKey, result, TTL.PRODUCT_STATS);
        res.json(result);
    } catch (error) {
        console.error('Error fetching product stats:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
