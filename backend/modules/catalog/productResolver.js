/**
 * Micro-Module: Catalog Product Resolver
 * =============================================================================
 * Single Responsibility:
 *   Resolve any product identifier sent by the frontend (MongoDB ObjectId,
 *   numeric legacyId `1..5`, URL theme slug `'hair-oil'`, or exact product name)
 *   to an authoritative MongoDB Product document, and compute variant stock.
 *
 * Why this exists:
 *   Frontend hero/story sections use static numeric IDs (`1..5`) while catalog
 *   API queries return MongoDB `_id` strings. Centralizing resolution here ensures
 *   cart, reviews, pricing, and checkout behave identically regardless of ID shape.
 */
import Product from '../../models/Product.js';
import { isValidId } from '../../db/idUtils.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Find a product by PostgreSQL UUID, legacyId, theme slug, or fallback product name.
 *
 * @param {string|number} identifier - `_id`/`id` (UUID), `legacyId`, `theme`, or `name`
 * @param {string} [fallbackName] - Optional product name fallback
 * @returns {Promise<object|null>}
 */
export const resolveProduct = async (identifier, fallbackName = null) => {
    if (identifier !== undefined && identifier !== null && String(identifier).trim() !== '') {
        const raw = String(identifier).trim();

        if (isValidId(raw)) {
            const byId = await Product.findById(raw);
            if (byId) return byId;
        }

        const queryOr = [{ theme: raw }, { name: raw }];
        const numericId = Number(raw);
        if (!Number.isNaN(numericId) && Number.isFinite(numericId) && numericId > 0) {
            queryOr.push({ legacyId: numericId });
        }

        const bySlugOrLegacy = await Product.findOne({ $or: queryOr });
        if (bySlugOrLegacy) return bySlugOrLegacy;
    }

    if (fallbackName && String(fallbackName).trim()) {
        const safeName = escapeRegex(String(fallbackName).trim());
        return Product.findOne({ name: { $regex: new RegExp(`^${safeName}$`, 'i') } });
    }

    return null;
};

/**
 * Determine unit price and available stock for a product (or selected variant).
 *
 * @param {object} product - Mongoose Product document
 * @param {string} [selectedColor] - Optional variant/color name
 * @returns {{ availableStock: number, unitPrice: number, variant: object|null, inStock: boolean }}
 */
export const getProductVariantInfo = (product, selectedColor = null) => {
    if (selectedColor && Array.isArray(product.colors) && product.colors.length > 0) {
        const variant = product.colors.find((c) => c.name === selectedColor);
        if (!variant) {
            return { availableStock: 0, unitPrice: product.price, variant: null, inStock: false, invalidVariant: true };
        }
        const qty = Number(variant.quantity) || 0;
        return {
            availableStock: qty,
            unitPrice: Number(variant.price) > 0 ? Number(variant.price) : product.price,
            variant,
            inStock: variant.inStock !== false && qty > 0,
            invalidVariant: false,
        };
    }

    const stock = Number(product.stock) || 0;
    return {
        availableStock: stock,
        unitPrice: product.price,
        variant: null,
        inStock: product.inStock !== false && stock > 0,
        invalidVariant: false,
    };
};
