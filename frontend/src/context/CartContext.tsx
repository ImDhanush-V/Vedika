import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import type { Product, CartItem, LensConfiguration } from '@/types/product'
import { API_URL } from '@/config/api'
import { safeLocalStorage } from '@/lib/storage'
import { trackStoreEvent } from '@/lib/analytics'

interface AddToCartOptions {
    openDrawer?: boolean
}

interface LastAddedItem {
    product: Product
    quantity: number
    selectedColor?: string
    timestamp: number
}

interface CartContextType {
    items: CartItem[]
    addToCart: (
        product: Product,
        quantity?: number,
        selectedColor?: string,
        selectedColorPrice?: number,
        lensConfig?: LensConfiguration,
        options?: AddToCartOptions
    ) => Promise<{ success: boolean; message?: string; availableStock?: number }>
    removeFromCart: (productId: number | string, cartItemId?: string) => void
    updateQuantity: (productId: number | string, quantity: number, cartItemId?: string) => Promise<{ success: boolean; message?: string; availableStock?: number }>
    clearCart: () => void
    totalItems: number
    totalPrice: number
    syncCartWithServer: () => Promise<void>
    loading: boolean
    getAvailableStock: (product: Product, selectedColor?: string) => number
    isCartOpen: boolean
    openCart: () => void
    closeCart: () => void
    lastAddedItem: LastAddedItem | null
    dismissAddedPopup: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export const useCart = () => {
    const context = useContext(CartContext)
    if (!context) {
        throw new Error('useCart must be used within a CartProvider')
    }
    return context
}

/**
 * Match two product references across static numeric `id` (`1..5`), Mongo `legacyId`,
 * Mongo `_id`, or exact product name.
 */
const isSameProduct = (a: Partial<Product>, b: Partial<Product>): boolean => {
    if (a._id && b._id && a._id === b._id) return true
    if (a.id !== undefined && b.id !== undefined && String(a.id) === String(b.id)) return true
    if (a.legacyId !== undefined && b.id !== undefined && String(a.legacyId) === String(b.id)) return true
    if (a.id !== undefined && b.legacyId !== undefined && String(a.id) === String(b.legacyId)) return true
    if (a.name && b.name && a.name.trim().toLowerCase() === b.name.trim().toLowerCase()) return true
    return false
}

const matchesProductId = (item: CartItem, productId: number | string): boolean => {
    const target = String(productId)
    return (
        (item._id !== undefined && String(item._id) === target) ||
        (item.id !== undefined && String(item.id) === target) ||
        (item.legacyId !== undefined && String(item.legacyId) === target)
    )
}

interface CartProviderProps {
    children: ReactNode
}

export const CartProvider = ({ children }: CartProviderProps) => {
    const [items, setItems] = useState<CartItem[]>(() => {
        const saved = safeLocalStorage.getItem('cart')
        try {
            return saved ? JSON.parse(saved) : []
        } catch {
            return []
        }
    })
    const [loading, setLoading] = useState(false)
    const [isCartOpen, setIsCartOpen] = useState(false)
    const [lastAddedItem, setLastAddedItem] = useState<LastAddedItem | null>(null)

    const openCart = useCallback(() => setIsCartOpen(true), [])
    const closeCart = useCallback(() => setIsCartOpen(false), [])
    const dismissAddedPopup = useCallback(() => setLastAddedItem(null), [])

    // Persist cart locally whenever items change
    useEffect(() => {
        safeLocalStorage.setItem('cart', JSON.stringify(items))
    }, [items])

    const getToken = () => safeLocalStorage.getItem('userToken')

    // Sync local cart with backend user cart (called on login)
    const syncCartWithServer = useCallback(async () => {
        const token = getToken()
        if (!token) return

        setLoading(true)
        try {
            const localCart: CartItem[] = JSON.parse(safeLocalStorage.getItem('cart') || '[]')

            if (localCart.length > 0) {
                const syncItems = localCart.map((item: CartItem) => ({
                    productId: item._id || item.id || item.legacyId,
                    productName: item.name,
                    quantity: item.quantity,
                    selectedColor: item.selectedColor,
                }))

                await fetch(`${API_URL}/users/cart/sync`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ items: syncItems }),
                })
            }

            const response = await fetch(`${API_URL}/users/cart`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                const serverCart: CartItem[] = (data.cart || [])
                    .filter((item: { product: Product | null }) => Boolean(item.product))
                    .map((item: { product: Product; quantity: number; selectedColor?: string }) => ({
                        ...item.product,
                        quantity: item.quantity,
                        selectedColor: item.selectedColor,
                    }))
                setItems(serverCart)
                safeLocalStorage.setItem('cart', JSON.stringify(serverCart))
            }
        } catch (error) {
            console.error('Failed to sync cart with server:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    const getAvailableStock = (product: Product, selectedColor?: string): number => {
        if (selectedColor && product.colors && product.colors.length > 0) {
            const colorVariant = product.colors.find(c => c.name === selectedColor)
            return colorVariant?.quantity ?? 0
        }
        return product.stock ?? 50
    }

    const addToCart = async (
        product: Product,
        quantity = 1,
        selectedColor?: string,
        selectedColorPrice?: number,
        lensConfig?: LensConfiguration,
        options: AddToCartOptions = { openDrawer: false }
    ): Promise<{ success: boolean; message?: string; availableStock?: number }> => {
        const token = getToken()
        const availableStock = getAvailableStock(product, selectedColor)

        const existingItem = items.find(
            item => isSameProduct(item, product) && (item.selectedColor || undefined) === (selectedColor || undefined) && !item.lensConfig
        )
        const currentCartQty = existingItem?.quantity || 0

        if (currentCartQty + quantity > availableStock) {
            const canAdd = availableStock - currentCartQty
            if (canAdd <= 0) {
                return {
                    success: false,
                    message: `Maximum quantity already in cart. Only ${availableStock} available.`,
                    availableStock,
                }
            }
            return {
                success: false,
                message: `Cannot add ${quantity} item(s). Only ${canAdd} more available.`,
                availableStock,
            }
        }

        // Snapshot previous state for rollback if backend stock check rejects
        const previousItems = items

        setItems(currentItems => {
            if (lensConfig) {
                const existingWithSameLens = currentItems.find(item => {
                    const sameProd = isSameProduct(item, product)
                    const sameColor = item.selectedColor === selectedColor
                    const sameLensConfig = item.lensConfig &&
                        item.lensConfig.lensType === lensConfig.lensType &&
                        item.lensConfig.powerType === lensConfig.powerType &&
                        item.lensConfig.lensColor === lensConfig.lensColor &&
                        item.lensConfig.powerRange === lensConfig.powerRange
                    return sameProd && sameColor && sameLensConfig
                })

                if (existingWithSameLens) {
                    return currentItems.map(item =>
                        item.cartItemId === existingWithSameLens.cartItemId
                            ? { ...item, quantity: item.quantity + quantity }
                            : item
                    )
                }

                const uniqueCartId = `${product._id || product.id}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
                return [...currentItems, { ...product, quantity, selectedColor, selectedColorPrice, lensConfig, cartItemId: uniqueCartId }]
            }

            const existing = currentItems.find(
                item => isSameProduct(item, product) && (item.selectedColor || undefined) === (selectedColor || undefined) && !item.lensConfig
            )

            if (existing) {
                return currentItems.map(item =>
                    isSameProduct(item, product) && (item.selectedColor || undefined) === (selectedColor || undefined) && !item.lensConfig
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                )
            }

            return [...currentItems, { ...product, quantity, selectedColor, selectedColorPrice }]
        })

        if (options.openDrawer === true) {
            setIsCartOpen(true)
        } else {
            setLastAddedItem({
                product,
                quantity,
                selectedColor,
                timestamp: Date.now(),
            })
        }

        trackStoreEvent({
            eventType: 'add_to_cart',
            productId: product._id || product.id || product.legacyId,
            productName: product.name,
            quantity,
            cartValue: Number(selectedColorPrice || product.price || 0) * quantity,
            metadata: { source: 'cart_context' },
        })

        if (token) {
            try {
                const response = await fetch(`${API_URL}/users/cart`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        productId: product._id || product.id || product.legacyId,
                        quantity,
                        selectedColor,
                    }),
                })

                if (!response.ok) {
                    const data = await response.json().catch(() => ({}))
                    if (data.insufficientStock) {
                        setItems(previousItems)
                        return { success: false, message: data.message, availableStock: data.availableStock }
                    }
                }
            } catch (error) {
                console.error('Failed to add to cart on server:', error)
            }
        }

        return { success: true }
    }

    const removeFromCart = async (productId: number | string, cartItemId?: string) => {
        const token = getToken()

        setItems(currentItems => currentItems.filter(item => {
            if (cartItemId && item.cartItemId) {
                return item.cartItemId !== cartItemId
            }
            return !matchesProductId(item, productId) || !!item.cartItemId
        }))

        if (token && !cartItemId) {
            try {
                await fetch(`${API_URL}/users/cart/${productId}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })
            } catch (error) {
                console.error('Failed to remove from cart on server:', error)
            }
        }
    }

    const updateQuantity = async (
        productId: number | string,
        quantity: number,
        cartItemId?: string
    ): Promise<{ success: boolean; message?: string; availableStock?: number }> => {
        const token = getToken()

        if (quantity <= 0) {
            await removeFromCart(productId, cartItemId)
            return { success: true }
        }

        const item = items.find(i => {
            if (cartItemId && i.cartItemId) {
                return i.cartItemId === cartItemId
            }
            return matchesProductId(i, productId) && !i.cartItemId
        })

        if (item) {
            const availableStock = getAvailableStock(item, item.selectedColor)
            if (quantity > availableStock) {
                return {
                    success: false,
                    message: `Only ${availableStock} available in stock.`,
                    availableStock,
                }
            }
        }

        const previousItems = items

        setItems(currentItems =>
            currentItems.map(i => {
                if (cartItemId && i.cartItemId) {
                    return i.cartItemId === cartItemId ? { ...i, quantity } : i
                }
                return matchesProductId(i, productId) && !i.cartItemId
                    ? { ...i, quantity }
                    : i
            })
        )

        if (token && !cartItemId) {
            try {
                const response = await fetch(`${API_URL}/users/cart/${productId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ quantity }),
                })

                if (!response.ok) {
                    const data = await response.json().catch(() => ({}))
                    if (data.insufficientStock) {
                        setItems(previousItems)
                        return { success: false, message: data.message, availableStock: data.availableStock }
                    }
                }
            } catch (error) {
                console.error('Failed to update cart on server:', error)
            }
        }

        return { success: true }
    }

    const clearCart = async () => {
        const token = getToken()
        setItems([])

        if (token) {
            try {
                await fetch(`${API_URL}/users/cart`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })
            } catch (error) {
                console.error('Failed to clear cart on server:', error)
            }
        }
    }

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
    const totalPrice = items.reduce((sum, item) => {
        const itemPrice = item.selectedColorPrice || item.price
        const lensPrice = item.lensConfig?.lensPrice || 0
        return sum + (itemPrice + lensPrice) * item.quantity
    }, 0)

    return (
        <CartContext.Provider
            value={{
                items,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                totalItems,
                totalPrice,
                syncCartWithServer,
                loading,
                getAvailableStock,
                isCartOpen,
                openCart,
                closeCart,
                lastAddedItem,
                dismissAddedPopup,
            }}
        >
            {children}
        </CartContext.Provider>
    )
}
