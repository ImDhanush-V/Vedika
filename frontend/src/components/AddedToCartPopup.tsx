import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CheckCircle2, X } from 'lucide-react'
import { useCart } from '@/context/CartContext'

const AUTO_DISMISS_MS = 5500

export function AddedToCartPopup() {
  const { lastAddedItem, dismissAddedPopup, totalItems, totalPrice } = useCart()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [paused, setPaused] = useState(false)

  const hiddenRoute = pathname === '/cart' || pathname === '/checkout'
  const visible = Boolean(lastAddedItem) && !hiddenRoute

  useEffect(() => {
    if (!visible || paused) return
    const id = window.setTimeout(() => dismissAddedPopup(), AUTO_DISMISS_MS)
    return () => window.clearTimeout(id)
  }, [visible, paused, lastAddedItem?.timestamp, dismissAddedPopup])

  const product = lastAddedItem?.product
  const rawImg =
    (Array.isArray(product?.images) && product.images[0]) ||
    product?.image ||
    '/images/vedika-logo-dark.jpg'

  return (
    <AnimatePresence>
      {visible && product && (
        <motion.div
          key={lastAddedItem?.timestamp}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 22, scale: 0.97 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
          className="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[390px]"
        >
          <div className="relative overflow-hidden rounded-2xl border border-[#C69745]/40 bg-[#FFFCF8]/98 text-[#191614] shadow-[0_18px_48px_rgba(25,22,20,0.22)] backdrop-blur-md dark:border-[#C69745]/35 dark:bg-[#1C1815]/98 dark:text-[#FAF5EE]">
            {/* Gold hairline accent */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#87322A] via-[#C69745] to-[#87322A]" />

            <div className="flex items-center gap-3 p-3 sm:p-3.5">
              {/* Thumbnail */}
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E8DCC8] bg-[#FAF5EE] dark:border-gray-700">
                <img
                  src={rawImg}
                  alt={product.name}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/images/vedika-logo-dark.jpg'
                  }}
                />
                <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-[#FFFCF8] dark:ring-[#1C1815]">
                  <CheckCircle2 className="h-3 w-3" />
                </span>
              </div>

              {/* Copy */}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
                  Added to bag
                </p>
                <p className="truncate text-sm font-semibold text-[#191614] dark:text-[#FAF5EE]">
                  {product.name}
                </p>
                <p className="text-[11px] text-[#5C4E42] dark:text-white/65 tabular-nums">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} · ₹{Math.round(totalPrice).toLocaleString('en-IN')}
                </p>
              </div>

              {/* Close */}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={dismissAddedPopup}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8C7B6B] transition-colors hover:bg-[#FAF5EE] hover:text-[#191614] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Thumb-friendly Go to Cart CTA bar */}
            <div className="px-3 pb-3 sm:px-3.5 sm:pb-3.5">
              <button
                type="button"
                onClick={() => {
                  dismissAddedPopup()
                  navigate('/cart')
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#87322A] px-4 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(135,50,42,0.28)] transition-all hover:bg-[#72251F] active:scale-[0.98]"
              >
                <span>Go to Cart</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
