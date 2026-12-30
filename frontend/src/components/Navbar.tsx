import { useState, useEffect, useRef } from 'react'
import { ShoppingBag, Menu, X, User, LogOut, ChevronDown, Home, LayoutGrid, Sparkles } from 'lucide-react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useCart } from '@/context/CartContext'
import { useAuth } from '@/context/AuthContext'

export const Navbar = () => {
    const [isScrolled, setIsScrolled] = useState(false)
    const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null)
    const [userMenuPath, setUserMenuPath] = useState<string | null>(null)
    const userMenuRef = useRef<HTMLDivElement>(null)
    const navigate = useNavigate()
    const location = useLocation()
    const { totalItems } = useCart()
    const { user, isAuthenticated, logout } = useAuth()

    // Menus automatically close whenever route changes without cascading setState in useEffect
    const isMobileMenuOpen = mobileMenuPath === location.pathname
    const showUserMenu = userMenuPath === location.pathname
    const setIsMobileMenuOpen = (open: boolean) => setMobileMenuPath(open ? location.pathname : null)
    const setShowUserMenu = (open: boolean) => setUserMenuPath(open ? location.pathname : null)

    // Scroll detection for desktop frosting
    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 12)
        handleScroll()
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // Close menus with Escape key for keyboard accessibility
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuPath(null)
                setUserMenuPath(null)
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Close user menu on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
                setUserMenuPath(null)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Lock body scroll when mobile menu is open
    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => { document.body.style.overflow = '' }
    }, [isMobileMenuOpen])

    const handleLogout = () => {
        logout()
        setShowUserMenu(false)
        setIsMobileMenuOpen(false)
        navigate('/')
    }

    const handleLogoClick = () => {
        navigate('/')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleHashLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        setIsMobileMenuOpen(false)
        if (location.pathname === '/' && href.startsWith('/#')) {
            const targetId = href.slice(2)
            const targetEl = document.getElementById(targetId)
            if (targetEl) {
                e.preventDefault()
                targetEl.scrollIntoView({ behavior: 'smooth' })
            }
        }
    }

    const handleMobileRitualsClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (location.pathname === '/') {
            const targetEl = document.getElementById('rituals')
            if (targetEl) {
                e.preventDefault()
                targetEl.scrollIntoView({ behavior: 'smooth' })
            }
        }
    }

    const navLinks = [
        { label: 'Shop', to: '/collections' },
        { label: 'Rituals', href: '/#rituals' },
        { label: 'About', href: '/#philosophy' },
        { label: 'Contact', to: '/contact' },
    ]

    const hideBottomBar =
        location.pathname.startsWith('/cart') ||
        location.pathname.startsWith('/checkout')

    const isHome = location.pathname === '/'
    const isShop = location.pathname.startsWith('/collections') || location.pathname.startsWith('/product')
    const isAccount = location.pathname.startsWith('/profile') || location.pathname.startsWith('/orders')

    return (
        <>
            {/* ── Main Top Navbar ── */}
            {/* Solid opaque on mobile so OS dark mode / translucency never dims icons */}
            <nav
                aria-label="Main navigation"
                className={cn(
                    'fixed top-0 left-0 right-0 z-50 pt-[env(safe-area-inset-top)] transition-all duration-300',
                    'bg-[#FAF5EE] dark:bg-[#1C1815] border-b border-[#C69745]/30 shadow-[0_2px_14px_rgba(25,22,20,0.06)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.4)]',
                    isScrolled
                        ? 'lg:bg-[#FAF5EE]/96 lg:dark:bg-[#1C1815]/96 lg:backdrop-blur-md'
                        : 'lg:bg-[#FAF5EE]/90 lg:dark:bg-[#1C1815]/90 lg:border-[#C69745]/18 lg:shadow-none'
                )}
            >
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10">

                    {/* ══════════════ DESKTOP LAYOUT ══════════════ */}
                    <div className="hidden lg:grid lg:grid-cols-3 items-center h-[64px]">

                        {/* Left — nav links */}
                        <nav className="flex items-center gap-6 justify-self-start" aria-label="Primary links">
                            {navLinks.map((link) =>
                                link.to ? (
                                    <Link
                                        key={link.label}
                                        to={link.to}
                                        className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#191614]/75 dark:text-[#FAF5EE]/75 hover:text-[#87322A] dark:hover:text-[#C69745] transition-colors duration-300 relative group"
                                    >
                                        {link.label}
                                        <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-[#C69745] group-hover:w-full transition-all duration-300" />
                                    </Link>
                                ) : (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        onClick={(e) => handleHashLinkClick(e, link.href!)}
                                        className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#191614]/75 dark:text-[#FAF5EE]/75 hover:text-[#87322A] dark:hover:text-[#C69745] transition-colors duration-300 relative group"
                                    >
                                        {link.label}
                                        <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-[#C69745] group-hover:w-full transition-all duration-300" />
                                    </a>
                                )
                            )}
                        </nav>

                        {/* Center — Logo (mathematically centered regardless of side link widths) */}
                        <button
                            type="button"
                            onClick={handleLogoClick}
                            aria-label="Go to home"
                            className="justify-self-center flex items-center justify-center"
                        >
                            <picture>
                                <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                                <img
                                    src="/images/vedika-logo-dark.jpg"
                                    alt="Vedika Pure Ayurveda"
                                    className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C69745]/60 shadow-sm hover:ring-[#C69745] hover:scale-105 transition-all duration-300"
                                />
                            </picture>
                        </button>

                        {/* Right — actions */}
                        <div className="flex items-center gap-1 justify-self-end">

                            {/* User menu / Login */}
                            {isAuthenticated ? (
                                <div className="relative" ref={userMenuRef}>
                                    <button
                                        type="button"
                                        onClick={() => setShowUserMenu(!showUserMenu)}
                                        aria-label="Account menu"
                                        aria-expanded={showUserMenu}
                                        className="flex items-center gap-1.5 h-9 px-3 rounded-full text-[11px] font-medium tracking-[0.1em] uppercase text-[#191614]/75 dark:text-[#FAF5EE]/75 hover:text-[#87322A] dark:hover:text-[#C69745] hover:bg-[#C69745]/10 transition-all duration-200"
                                    >
                                        <User className="h-4 w-4" />
                                        <span className="hidden xl:block max-w-[80px] truncate">{user?.name?.split(' ')[0]}</span>
                                        <ChevronDown className={cn("h-3 w-3 transition-transform duration-200", showUserMenu && "rotate-180")} />
                                    </button>

                                    {showUserMenu && (
                                        <div className="absolute right-0 top-full mt-2 w-52 bg-[#FAF5EE] dark:bg-[#1A1815] rounded-xl border border-[#C69745]/20 shadow-lg py-1.5 z-50 animate-scale-in">
                                            <div className="px-4 py-2.5 border-b border-[#C69745]/15">
                                                <p className="text-xs font-semibold text-[#191614] dark:text-[#FAF5EE] truncate">{user?.name}</p>
                                                <p className="text-[10px] text-[#191614]/50 dark:text-[#FAF5EE]/50 truncate mt-0.5">{user?.email}</p>
                                            </div>
                                            <button
                                                onClick={() => { navigate('/profile'); setShowUserMenu(false) }}
                                                className="w-full text-left px-4 py-2.5 text-xs text-[#191614]/80 dark:text-[#FAF5EE]/80 hover:bg-[#C69745]/10 hover:text-[#87322A] transition-colors"
                                            >
                                                My Profile
                                            </button>
                                            <button
                                                onClick={() => { navigate('/orders'); setShowUserMenu(false) }}
                                                className="w-full text-left px-4 py-2.5 text-xs text-[#191614]/80 dark:text-[#FAF5EE]/80 hover:bg-[#C69745]/10 hover:text-[#87322A] transition-colors"
                                            >
                                                My Orders
                                            </button>
                                            <div className="border-t border-[#C69745]/15 mt-1 pt-1">
                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full text-left px-4 py-2.5 text-xs text-[#87322A] dark:text-[#C69745] hover:bg-[#87322A]/10 flex items-center gap-2 transition-colors"
                                                >
                                                    <LogOut className="h-3.5 w-3.5" />
                                                    Sign Out
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link
                                    to="/login"
                                    className="flex items-center gap-1.5 h-9 px-3 rounded-full text-[11px] font-medium tracking-[0.1em] uppercase text-[#191614]/75 dark:text-[#FAF5EE]/75 hover:text-[#87322A] dark:hover:text-[#C69745] hover:bg-[#C69745]/10 transition-all duration-200"
                                >
                                    <User className="h-4 w-4" />
                                    <span>Login</span>
                                </Link>
                            )}

                            {/* Cart */}
                            <button
                                type="button"
                                onClick={() => navigate('/cart')}
                                aria-label={`Cart, ${totalItems} item${totalItems !== 1 ? 's' : ''}`}
                                className="relative flex items-center h-9 w-9 justify-center rounded-full text-[#191614]/75 dark:text-[#FAF5EE]/75 hover:text-[#87322A] dark:hover:text-[#C69745] hover:bg-[#C69745]/10 transition-all duration-200"
                            >
                                <ShoppingBag className="h-[18px] w-[18px]" />
                                {totalItems > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#87322A] text-[#FAF5EE] text-[9px] flex items-center justify-center font-semibold">
                                        {totalItems > 9 ? '9+' : totalItems}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* ══════════════ MOBILE TOP BAR (ALWAYS VISIBLE & DEAD-CENTERED) ══════════════ */}
                    <div className="lg:hidden grid grid-cols-3 items-center h-[56px]">

                        {/* Left — Hamburger */}
                        <button
                            type="button"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                            aria-expanded={isMobileMenuOpen}
                            className="justify-self-start flex items-center justify-center h-10 w-10 -ml-2 rounded-full text-[#191614] dark:text-[#FAF5EE] hover:bg-[#C69745]/10 hover:text-[#87322A] transition-colors active:scale-95"
                        >
                            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>

                        {/* Center — Mathematically Centered Vedika Seal + Wordmark */}
                        <button
                            type="button"
                            onClick={handleLogoClick}
                            aria-label="Go to home"
                            className="justify-self-center inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                            <picture className="shrink-0">
                                <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                                <img
                                    src="/images/vedika-logo-dark.jpg"
                                    alt="Vedika"
                                    className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C69745]/65 shadow-sm"
                                />
                            </picture>
                            <span
                                className="text-[12px] font-medium tracking-[0.2em] text-[#191614] dark:text-[#FAF5EE] leading-none"
                                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                            >
                                VEDIKA
                            </span>
                        </button>

                        {/* Right — Login/Profile + Cart */}
                        <div className="justify-self-end flex items-center">
                            <Link
                                to={isAuthenticated ? '/profile' : '/login'}
                                aria-label={isAuthenticated ? 'Profile' : 'Sign in'}
                                className="flex items-center justify-center h-9 w-9 rounded-full text-[#191614]/80 dark:text-[#FAF5EE]/80 hover:text-[#87322A] hover:bg-[#C69745]/10 transition-colors active:scale-95"
                            >
                                <User className="h-[18px] w-[18px]" />
                            </Link>
                            <button
                                type="button"
                                onClick={() => navigate('/cart')}
                                aria-label={`Cart, ${totalItems} items`}
                                className="relative flex items-center justify-center h-9 w-9 -mr-1 rounded-full text-[#191614]/80 dark:text-[#FAF5EE]/80 hover:text-[#87322A] hover:bg-[#C69745]/10 transition-colors active:scale-95"
                            >
                                <ShoppingBag className="h-[18px] w-[18px]" />
                                {totalItems > 0 && (
                                    <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#87322A] text-[#FAF5EE] text-[9px] flex items-center justify-center font-semibold">
                                        {totalItems > 9 ? '9+' : totalItems}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                </div>
            </nav>

            {/* ══════════════ MOBILE STICKY BOTTOM TAB DOCK (SOLID, HIGH-CONTRAST IN LIGHT & DARK) ══════════════ */}
            {!hideBottomBar && (
                <nav
                    aria-label="Quick mobile navigation"
                    className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF5EE] dark:bg-[#1C1815] border-t border-[#C69745]/45 shadow-[0_-4px_20px_rgba(25,22,20,0.12)] dark:shadow-[0_-4px_22px_rgba(0,0,0,0.55)] pb-[env(safe-area-inset-bottom)]"
                >
                    <div className="grid grid-cols-5 h-[60px]">
                        <Link
                            to="/"
                            onClick={() => isHome && window.scrollTo({ top: 0, behavior: 'smooth' })}
                            className={cn(
                                'relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.06em] transition-colors active:scale-95',
                                isHome ? 'text-[#87322A] dark:text-[#E2BE74]' : 'text-[#4A3C31] dark:text-[#EFE3CF]'
                            )}
                        >
                            {isHome && <span className="absolute top-0 h-[2px] w-7 rounded-full bg-[#87322A] dark:bg-[#E2BE74]" />}
                            <Home className={cn('h-[19px] w-[19px]', isHome && 'stroke-[2.2]')} />
                            <span>Home</span>
                        </Link>

                        <Link
                            to="/collections"
                            className={cn(
                                'relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.06em] transition-colors active:scale-95',
                                isShop ? 'text-[#87322A] dark:text-[#E2BE74]' : 'text-[#4A3C31] dark:text-[#EFE3CF]'
                            )}
                        >
                            {isShop && <span className="absolute top-0 h-[2px] w-7 rounded-full bg-[#87322A] dark:bg-[#E2BE74]" />}
                            <LayoutGrid className={cn('h-[19px] w-[19px]', isShop && 'stroke-[2.2]')} />
                            <span>Shop</span>
                        </Link>

                        <a
                            href="/#rituals"
                            onClick={handleMobileRitualsClick}
                            className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#4A3C31] dark:text-[#EFE3CF] hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors active:scale-95"
                        >
                            <Sparkles className="h-[19px] w-[19px]" />
                            <span>Rituals</span>
                        </a>

                        <Link
                            to="/cart"
                            className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#4A3C31] dark:text-[#EFE3CF] hover:text-[#87322A] dark:hover:text-[#E2BE74] transition-colors active:scale-95"
                        >
                            <span className="relative">
                                <ShoppingBag className="h-[19px] w-[19px]" />
                                {totalItems > 0 && (
                                    <span className="absolute -top-1.5 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-[#87322A] text-[#FAF5EE] text-[9px] flex items-center justify-center font-semibold">
                                        {totalItems > 9 ? '9+' : totalItems}
                                    </span>
                                )}
                            </span>
                            <span>Bag</span>
                        </Link>

                        <Link
                            to={isAuthenticated ? '/profile' : '/login'}
                            className={cn(
                                'relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.06em] transition-colors active:scale-95',
                                isAccount ? 'text-[#87322A] dark:text-[#E2BE74]' : 'text-[#4A3C31] dark:text-[#EFE3CF]'
                            )}
                        >
                            {isAccount && <span className="absolute top-0 h-[2px] w-7 rounded-full bg-[#87322A] dark:bg-[#E2BE74]" />}
                            <User className={cn('h-[19px] w-[19px]', isAccount && 'stroke-[2.2]')} />
                            <span>{isAuthenticated ? 'Account' : 'Login'}</span>
                        </Link>
                    </div>
                </nav>
            )}

            {/* ══════════════ MOBILE MENU DRAWER ══════════════ */}
            <div
                className={cn(
                    'lg:hidden fixed inset-0 z-50 bg-[#191614]/40 backdrop-blur-sm transition-opacity duration-300',
                    isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                )}
                onClick={() => setIsMobileMenuOpen(false)}
                aria-hidden="true"
            />

            <div
                className={cn(
                    'lg:hidden fixed top-0 left-0 bottom-0 z-[60] w-[285px] max-w-[85vw] bg-[#FAF5EE] dark:bg-[#12100E] shadow-2xl transition-transform duration-300 ease-out flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
                    isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                )}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
            >
                <div className="flex items-center justify-between px-5 h-[56px] border-b border-[#C69745]/20 flex-shrink-0">
                    <button
                        type="button"
                        onClick={handleLogoClick}
                        className="flex items-center gap-2.5"
                    >
                        <picture>
                            <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                            <img
                                src="/images/vedika-logo-dark.jpg"
                                alt="Vedika"
                                className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C69745]/60"
                            />
                        </picture>
                        <span
                            className="text-[12px] font-medium tracking-[0.24em] uppercase text-[#191614] dark:text-[#FAF5EE]"
                            style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
                        >
                            Vedika
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(false)}
                        aria-label="Close menu"
                        className="h-9 w-9 rounded-full flex items-center justify-center text-[#191614]/60 dark:text-[#FAF5EE]/60 hover:text-[#87322A] hover:bg-[#C69745]/10 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 px-2" aria-label="Mobile navigation">
                    {navLinks.map((link) =>
                        link.to ? (
                            <Link
                                key={link.label}
                                to={link.to}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center px-4 py-3.5 text-lg font-serif text-[#191614] dark:text-[#FAF5EE] hover:text-[#87322A] dark:hover:text-[#C69745] hover:pl-6 border-b border-[#C69745]/15 transition-all duration-300"
                            >
                                {link.label}
                            </Link>
                        ) : (
                            <a
                                key={link.label}
                                href={link.href}
                                onClick={(e) => handleHashLinkClick(e, link.href!)}
                                className="flex items-center px-4 py-3.5 text-lg font-serif text-[#191614] dark:text-[#FAF5EE] hover:text-[#87322A] dark:hover:text-[#C69745] hover:pl-6 border-b border-[#C69745]/15 transition-all duration-300"
                            >
                                {link.label}
                            </a>
                        )
                    )}

                    <Link
                        to="/orders"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center px-4 py-3.5 text-lg font-serif text-[#191614] dark:text-[#FAF5EE] hover:text-[#87322A] dark:hover:text-[#C69745] hover:pl-6 border-b border-[#C69745]/15 transition-all duration-300"
                    >
                        Track Order
                    </Link>
                </nav>

                <div className="flex-shrink-0 border-t border-[#C69745]/20 p-4">
                    {isAuthenticated ? (
                        <div className="space-y-1">
                            <div className="px-2 py-2 mb-2">
                                <p className="text-sm font-medium text-[#191614] dark:text-[#FAF5EE]">{user?.name}</p>
                                <p className="text-xs text-[#191614]/50 dark:text-[#FAF5EE]/50 mt-0.5">{user?.email}</p>
                            </div>
                            <button
                                onClick={() => { navigate('/profile'); setIsMobileMenuOpen(false) }}
                                className="w-full text-left px-3 py-2.5 text-sm text-[#191614]/80 dark:text-[#FAF5EE]/80 hover:bg-[#C69745]/10 hover:text-[#87322A] rounded-lg transition-colors"
                            >
                                My Profile &amp; Addresses
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full text-left px-3 py-2.5 text-sm text-[#87322A] dark:text-[#C69745] hover:bg-[#87322A]/10 flex items-center gap-2 rounded-lg transition-colors"
                            >
                                <LogOut className="h-4 w-4" />
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <Link
                                to="/login"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center justify-center gap-2 w-full py-3 text-sm font-medium tracking-wider border border-[#C69745] text-[#87322A] dark:text-[#C69745] hover:bg-[#C69745] hover:text-[#FAF5EE] rounded-full transition-all duration-300"
                            >
                                <User className="h-4 w-4" />
                                Sign In
                            </Link>
                            <Link
                                to="/cart"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center justify-center gap-2 w-full py-3 text-sm font-medium tracking-wider bg-[#87322A] text-[#FAF5EE] hover:bg-[#72251F] rounded-full transition-all duration-300"
                            >
                                <ShoppingBag className="h-4 w-4" />
                                {totalItems > 0 ? `My Bag (${totalItems})` : 'View Bag'}
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}
