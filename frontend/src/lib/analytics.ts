/**
 * Lightweight, privacy-friendly storefront event tracker.
 * Logs product views, add-to-cart, checkout starts & payment status to PostgreSQL
 * so the Founder sees real live funnel data inside `/Lord/dashboard`.
 */
import { API_URL } from '@/config/api'

export type StoreEventType =
    | 'product_view'
    | 'add_to_cart'
    | 'checkout_started'
    | 'payment_pending'
    | 'payment_failed'

export interface StoreEventPayload {
    eventType: StoreEventType
    productId?: string | number
    productName?: string
    quantity?: number
    cartValue?: number
    customerName?: string
    customerEmail?: string
    customerPhone?: string
    orderNumber?: string
    metadata?: {
        items?: Array<{ name: string; qty: number; price: number }>
        paymentMethod?: string
        reason?: string
        source?: string
    }
}

const SESSION_KEY = 'vedika_funnel_session_id'

export function getStoreSessionId(): string {
    try {
        let id = localStorage.getItem(SESSION_KEY)
        if (!id) {
            id =
                typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                    ? crypto.randomUUID()
                    : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
            localStorage.setItem(SESSION_KEY, id)
        }
        return id
    } catch {
        return `v-anon-${Date.now()}`
    }
}

export function trackStoreEvent(payload: StoreEventPayload): void {
    if (typeof window === 'undefined') return
    try {
        const body = JSON.stringify({
            sessionId: getStoreSessionId(),
            ...payload,
        })
        fetch(`${API_URL}/ecommerce/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true,
        }).catch(() => {
            // Non-blocking: never interrupt shopping UX
        })
    } catch {
        // Ignore storage/network errors
    }
}
