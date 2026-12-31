import { Suspense, lazy, memo } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { motion, MotionConfig } from 'framer-motion'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { CartDrawer } from './components/CartDrawer'
import { AddedToCartPopup } from './components/AddedToCartPopup'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import { WishlistProvider } from './context/WishlistContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './components/ui/toast'
import { Outlet } from 'react-router-dom'
import { ScrollToTop } from './components/ScrollToTop'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ADMIN_ROUTES } from './config/admin'
import './App.css'

// ─────────────────────────────────────────────────────────────────────────────
// LAZY-LOADED PAGES WITH AUTO-RETRY ON STALE CHUNK DEPLOYMENTS
// ─────────────────────────────────────────────────────────────────────────────
function lazyWithRetry(importer: Parameters<typeof lazy>[0]) {
  return lazy(async () => {
    const key = 'vedika_lazy_reload_at'
    try {
      const mod = await importer()
      sessionStorage.removeItem(key)
      return mod
    } catch (err) {
      const last = Number(sessionStorage.getItem(key) || '0')
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(key, String(Date.now()))
        window.location.reload()
        return new Promise<Awaited<ReturnType<Parameters<typeof lazy>[0]>>>(() => {})
      }
      throw err
    }
  })
}

const Home                = lazyWithRetry(() => import('./pages/Home'))
const ProductDetail       = lazyWithRetry(() => import('./pages/ProductDetail'))
const Cart                = lazyWithRetry(() => import('./pages/Cart'))
const Checkout            = lazyWithRetry(() => import('./pages/Checkout'))
const Orders              = lazyWithRetry(() => import('./pages/Orders'))
const Collections         = lazyWithRetry(() => import('./pages/Collections'))
const Profile             = lazyWithRetry(() => import('./pages/Profile'))
const Contact             = lazyWithRetry(() => import('./pages/Contact'))
const PolicyPage          = lazyWithRetry(() => import('./pages/PolicyPage'))
const NotFound            = lazyWithRetry(() => import('./pages/NotFound'))

// Auth pages
const Login               = lazyWithRetry(() => import('./pages/Login'))
const Signup              = lazyWithRetry(() => import('./pages/Signup'))
const VerifyEmail         = lazyWithRetry(() => import('./pages/VerifyEmail'))
const ForgotPassword      = lazyWithRetry(() => import('./pages/ForgotPassword'))
const ResetPassword       = lazyWithRetry(() => import('./pages/ResetPassword'))

// Admin pages (heaviest — never needed by regular users)
const AdminLogin          = lazyWithRetry(() => import('./pages/AdminLogin'))
const AdminDashboard      = lazyWithRetry(() => import('./pages/AdminDashboard'))
const AdminForgotPassword = lazyWithRetry(() => import('./pages/AdminForgotPassword'))
const AdminResetPassword  = lazyWithRetry(() => import('./pages/AdminResetPassword'))

// ─────────────────────────────────────────────────────────────────────────────
// LOADING SKELETON — shown while lazy chunk is downloading
// ─────────────────────────────────────────────────────────────────────────────
function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] animate-pulse">
      {/* Nav skeleton */}
      <div className="h-16 bg-white/80 dark:bg-[#1A1715]/80 border-b border-[#E8DCC8] dark:border-gray-800 w-full" />

      {/* Hero skeleton */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="h-10 w-1/3 rounded-xl bg-[#E8DCC8] dark:bg-gray-800 mb-4" />
        <div className="h-6  w-2/3 rounded-xl bg-[#E8DCC8] dark:bg-gray-800 mb-8" />

        {/* Card grid skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden border border-[#E8DCC8] dark:border-gray-800 bg-white dark:bg-[#1A1715]">
              <div className="aspect-square bg-[#F5ECE0] dark:bg-gray-700" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-3/4 rounded bg-[#E8DCC8] dark:bg-gray-700" />
                <div className="h-4 w-full rounded bg-[#E8DCC8] dark:bg-gray-700" />
                <div className="h-3 w-1/2 rounded bg-[#E8DCC8] dark:bg-gray-700" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Memoized layout prevents re-renders when child routes change
// and adds smooth, lightweight fade-in transitions between routes.
const PublicLayout = memo(function PublicLayout() {
  const location = useLocation()
  const hasBottomNav =
    !location.pathname.startsWith('/cart') &&
    !location.pathname.startsWith('/checkout')
  return (
    <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] overflow-x-clip transition-colors duration-300">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <CartDrawer />
      <AddedToCartPopup />
      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <ErrorBoundary>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </ErrorBoundary>
      </main>
      <div className={hasBottomNav ? 'pb-[calc(60px+env(safe-area-inset-bottom))] lg:pb-0' : ''}>
        <Footer />
      </div>
    </div>
  )
})

if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ToastProvider>
              <Router>
                <ScrollToTop />
                {/* ErrorBoundary + Suspense protect all routes */}
                <ErrorBoundary fallbackTitle="Vedika encountered a display issue">
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    {/* Admin Routes - Non-default hidden path, no Navbar/Footer */}
                    <Route path={ADMIN_ROUTES.login}          element={<AdminLogin />} />
                    <Route path={ADMIN_ROUTES.dashboard}      element={<AdminDashboard />} />
                    <Route path={ADMIN_ROUTES.forgotPassword} element={<AdminForgotPassword />} />
                    <Route path={ADMIN_ROUTES.resetPassword}  element={<AdminResetPassword />} />

                    {/* Auth Routes - No Navbar/Footer */}
                    <Route path="/login"           element={<Login />} />
                    <Route path="/signup"          element={<Signup />} />
                    <Route path="/verify-email"    element={<VerifyEmail />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password"  element={<ResetPassword />} />

                    {/* Public Routes - With Navbar/Footer */}
                    <Route element={<PublicLayout />}>
                      <Route path="/"              element={<Home />} />
                      <Route path="/product/:id"   element={<ProductDetail />} />
                      <Route path="/cart"          element={<Cart />} />
                      <Route path="/checkout"      element={<Checkout />} />
                      <Route path="/orders"        element={<Orders />} />
                      <Route path="/collections"   element={<Collections />} />
                      <Route path="/profile"       element={<Profile />} />
                      <Route path="/contact"          element={<Contact />} />
                      <Route path="/privacy-policy"   element={<PolicyPage type="privacy" />} />
                      <Route path="/terms"            element={<PolicyPage type="terms" />} />
                      <Route path="/shipping-policy"  element={<PolicyPage type="shipping" />} />
                      <Route path="/refund-policy"    element={<PolicyPage type="refund" />} />
                    </Route>

                    {/* 404 Not Found */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
                </ErrorBoundary>
              </Router>
            </ToastProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
    </MotionConfig>
  )
}

export default App
