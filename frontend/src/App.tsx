import { Suspense, lazy, memo } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { CartDrawer } from './components/CartDrawer'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import { WishlistProvider } from './context/WishlistContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './components/ui/toast'
import { Outlet } from 'react-router-dom'
import { ScrollToTop } from './components/ScrollToTop'
import './App.css'

// ─────────────────────────────────────────────────────────────────────────────
// LAZY-LOADED PAGES — each page becomes its own async chunk.
// The browser only downloads the JS for a page when the user navigates to it.
// ─────────────────────────────────────────────────────────────────────────────
const Home                = lazy(() => import('./pages/Home'))
const ProductDetail       = lazy(() => import('./pages/ProductDetail'))
const Cart                = lazy(() => import('./pages/Cart'))
const Checkout            = lazy(() => import('./pages/Checkout'))
const Orders              = lazy(() => import('./pages/Orders'))
const Collections         = lazy(() => import('./pages/Collections'))
const Profile             = lazy(() => import('./pages/Profile'))
const Contact             = lazy(() => import('./pages/Contact'))
const NotFound            = lazy(() => import('./pages/NotFound'))

// Auth pages
const Login               = lazy(() => import('./pages/Login'))
const Signup              = lazy(() => import('./pages/Signup'))
const VerifyEmail         = lazy(() => import('./pages/VerifyEmail'))
const ForgotPassword      = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword       = lazy(() => import('./pages/ResetPassword'))

// Admin pages (heaviest — 447 KB, never needed by regular users)
const AdminLogin          = lazy(() => import('./pages/AdminLogin'))
const AdminDashboard      = lazy(() => import('./pages/AdminDashboard'))
const AdminForgotPassword = lazy(() => import('./pages/AdminForgotPassword'))
const AdminResetPassword  = lazy(() => import('./pages/AdminResetPassword'))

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
const PublicLayout = memo(function PublicLayout() {
  return (
    <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] overflow-x-clip transition-colors duration-300">
      <Navbar />
      <CartDrawer />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
})

if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ToastProvider>
              <Router>
                <ScrollToTop />
                {/* Suspense wraps all routes — shows PageSkeleton while chunks load */}
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    {/* Admin Routes - No Navbar/Footer */}
                    <Route path="/admin"                  element={<AdminLogin />} />
                    <Route path="/admin/dashboard"        element={<AdminDashboard />} />
                    <Route path="/admin/forgot-password"  element={<AdminForgotPassword />} />
                    <Route path="/admin/reset-password"   element={<AdminResetPassword />} />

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
                      <Route path="/contact"       element={<Contact />} />
                    </Route>

                    {/* 404 Not Found */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </Router>
            </ToastProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
