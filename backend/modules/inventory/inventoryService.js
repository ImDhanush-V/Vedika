/**
 * Micro-Module: Inventory Service
 * =============================================================================
 * Single Responsibility:
 *   Validate stock availability, reserve/deduct inventory on order creation or
 *   payment capture, and restore inventory on cancellation or payment rejection.
 */
import Product from '../../models/Product.js';
import { delCacheByPrefix } from '../../config/cache.js';

/**
 * Validate requested quantities against current product/variant inventory.
 * Throws a descriptive Error with `statusCode` and `meta` if stock is insufficient.
 *
 * @param {Array<{ productDoc: object, quantity: number, selectedColor?: string, availableStock: number, inStock: boolean }>} resolvedItems
 */
export const assertStockAvailable = (resolvedItems) => {
    for (const entry of resolvedItems) {
        const { productDoc, quantity, selectedColor, availableStock, inStock } = entry;

        if (!inStock || availableStock < 1) {
            const err = new Error(`Product "${productDoc.name}" is currently out of stock.`);
            err.statusCode = 400;
            err.meta = { insufficientStock: true, productId: productDoc._id, availableStock: 0 };
            throw err;
        }

        if (quantity > availableStock) {
            const label = selectedColor ? `${productDoc.name} (${selectedColor})` : productDoc.name;
            const err = new Error(`Only ${availableStock} unit(s) of "${label}" available.`);
            err.statusCode = 400;
            err.meta = { insufficientStock: true, productId: productDoc._id, availableStock };
            throw err;
        }
    }
};

/**
 * Deduct stock for all line items in an order (supports both base stock and variant stock).
 *
 * @param {Array<{ product: string|object, quantity: number, selectedColor?: string }>} items
 */
export const deductOrderStock = async (items) => {
    for (const item of items) {
        const productId = item.product?._id || item.product;
        const product = await Product.findById(productId);
        if (!product) continue;

        if (item.selectedColor && Array.isArray(product.colors) && product.colors.length > 0) {
            const colorIndex = product.colors.findIndex((c) => c.name === item.selectedColor);
            if (colorIndex !== -1) {
                product.colors[colorIndex].quantity = Math.max(0, product.colors[colorIndex].quantity - item.quantity);
                product.colors[colorIndex].inStock = product.colors[colorIndex].quantity > 0;
            }
            const totalColorStock = product.colors.reduce((sum, c) => sum + (c.quantity || 0), 0);
            product.stock = totalColorStock;
            product.inStock = totalColorStock > 0;
        } else {
            product.stock = Math.max(0, (product.stock || 0) - item.quantity);
            product.inStock = product.stock > 0;
        }

        await product.save();
    }
    delCacheByPrefix('products:');
};

/**
 * Restore reserved stock back to inventory when an order is cancelled or rejected.
 *
 * @param {Array<{ product: string|object, quantity: number, selectedColor?: string }>} items
 */
export const restoreOrderStock = async (items) => {
    for (const item of items) {
        const productId = item.product?._id || item.product;
        const product = await Product.findById(productId);
        if (!product) continue;

        if (item.selectedColor && Array.isArray(product.colors) && product.colors.length > 0) {
            const colorIndex = product.colors.findIndex((c) => c.name === item.selectedColor);
            if (colorIndex !== -1) {
                product.colors[colorIndex].quantity += item.quantity;
                product.colors[colorIndex].inStock = product.colors[colorIndex].quantity > 0;
            }
            const totalColorStock = product.colors.reduce((sum, c) => sum + (c.quantity || 0), 0);
            product.stock = totalColorStock;
            product.inStock = totalColorStock > 0;
        } else {
            product.stock = (product.stock || 0) + item.quantity;
            product.inStock = product.stock > 0;
        }

        await product.save();
    }
    delCacheByPrefix('products:');
};
