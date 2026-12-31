import { useState, type ReactNode } from 'react'
import { SEOHead } from '@/components/SEOHead'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  MessageSquare,
  Settings,
  PanelLeft,
  RefreshCw,
  LogOut,
  ExternalLink,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  BarChart3,
  Tag,
} from 'lucide-react'

export type AdminTab = 'overview' | 'analytics' | 'products' | 'orders' | 'coupons' | 'users' | 'support' | 'settings'

interface AdminShellProps {
  activeTab: AdminTab
  onSelectTab: (tab: AdminTab) => void
  loading: boolean
  onRefresh: () => void
  onLogout: () => void
  lastSyncedAt?: Date | null
  counts: {
    products: number
    orders: number
    pendingUtrs: number
    users: number
    openTickets: number
  }
  adminName?: string
  adminEmail?: string
  children: ReactNode
}

const TAB_META: Record<AdminTab, { label: string; subtitle: string }> = {
  overview: {
    label: 'Overview',
    subtitle: 'Live revenue, pending approvals & pulse across Vedika',
  },
  analytics: {
    label: 'Live Insights',
    subtitle: 'Most viewed rituals, abandoned carts & Razorpay/Shiprocket status',
  },
  products: {
    label: 'Products',
    subtitle: 'Edit prices, stock & launch new Ayurvedic rituals instantly',
  },
  orders: {
    label: 'Orders',
    subtitle: 'Approve UPI payments, track customers & ship orders',
  },
  coupons: {
    label: 'Codes & Collabs',
    subtitle: 'Promo codes, creator partnerships & live sales tracking',
  },
  users: {
    label: 'Customers',
    subtitle: 'Real-time customer directory & order relationships',
  },
  support: {
    label: 'Support Inbox',
    subtitle: 'Reply to inquiries via email or WhatsApp in one click',
  },
  settings: {
    label: 'Settings',
    subtitle: 'Store charges, COD rules, Shiprocket pickup & security',
  },
}

interface SidebarNavItem {
  id: AdminTab
  label: string
  icon: typeof LayoutDashboard
  badge?: number
  alert?: boolean
}

interface SidebarContentProps {
  isMobile?: boolean
  collapsed: boolean
  activeTab: AdminTab
  workspaceItems: SidebarNavItem[]
  pendingUtrs: number
  adminName: string
  adminEmail: string
  onSelect: (tab: AdminTab) => void
  onCloseMobile: () => void
  onLogout: () => void
}

function SidebarContent({
  isMobile = false,
  collapsed,
  activeTab,
  workspaceItems,
  pendingUtrs,
  adminName,
  adminEmail,
  onSelect,
  onCloseMobile,
  onLogout,
}: SidebarContentProps) {
  const narrow = collapsed && !isMobile
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden text-[#FAF5EE]"
      style={{
        background:
          'radial-gradient(circle at 18% 8%, rgba(198,151,69,0.20) 0%, rgba(22,18,16,0) 42%), radial-gradient(circle at 85% 92%, rgba(135,50,42,0.22) 0%, rgba(22,18,16,0) 45%), #161210',
      }}
    >
      {/* Brand Header */}
      <div
        className={`flex h-16 items-center border-b border-[#C69745]/20 px-3 ${
          narrow ? 'justify-center' : 'justify-between px-4'
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <img
            src="/images/vedika-logo-dark.jpg"
            alt="VEDIKA"
            className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-[#C69745]/60 shadow-[0_0_20px_rgba(198,151,69,0.25)]"
          />
          {!narrow && (
            <div className="min-w-0 leading-tight">
              <p
                className="truncate text-base font-semibold tracking-[0.14em] text-[#FAF5EE]"
                style={{ fontFamily: 'Cinzel, Cormorant Garamond, Georgia, serif' }}
              >
                VEDIKA
              </p>
              <p className="truncate text-[10px] uppercase tracking-[0.22em] text-[#C69745]">
                Store Panel
              </p>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#FAF5EE]/60 hover:bg-white/10 hover:text-[#FAF5EE]"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-2.5 py-5">
        <div>
          {!narrow && (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#FAF5EE]/40">
              Workspace
            </p>
          )}
          <div className="space-y-1">
            {workspaceItems.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  title={narrow ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'text-[#191614]'
                      : 'text-[#FAF5EE]/70 hover:bg-white/5 hover:text-[#FAF5EE]'
                  } ${narrow ? 'justify-center px-2' : ''}`}
                >
                  {active && (
                    <motion.span
                      layoutId={isMobile ? 'vedika-nav-mobile' : 'vedika-nav-desktop'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl shadow-[0_6px_22px_rgba(198,151,69,0.35)]"
                      style={{
                        background: 'linear-gradient(135deg, #E2BE74 0%, #C69745 55%, #A87528 100%)',
                      }}
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 ${
                      active ? 'text-[#191614]' : 'text-[#C69745]/80 group-hover:text-[#E2BE74]'
                    }`}
                  />
                  {!narrow && (
                    <>
                      <span className="relative z-10 flex-1 truncate text-left">
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`relative z-10 inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                            active
                              ? 'bg-[#191614]/15 text-[#191614]'
                              : item.alert
                                ? 'bg-[#87322A] text-[#FAF5EE] shadow-[0_0_12px_rgba(135,50,42,0.65)]'
                                : 'bg-white/10 text-[#FAF5EE]/80'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          {!narrow && (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#FAF5EE]/40">
              System
            </p>
          )}
          <button
            onClick={() => onSelect('settings')}
            title={narrow ? 'Settings' : undefined}
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'settings'
                ? 'text-[#191614]'
                : 'text-[#FAF5EE]/70 hover:bg-white/5 hover:text-[#FAF5EE]'
            } ${narrow ? 'justify-center px-2' : ''}`}
          >
            {activeTab === 'settings' && (
              <motion.span
                layoutId={isMobile ? 'vedika-nav-mobile' : 'vedika-nav-desktop'}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl shadow-[0_6px_22px_rgba(198,151,69,0.35)]"
                style={{
                  background: 'linear-gradient(135deg, #E2BE74 0%, #C69745 55%, #A87528 100%)',
                }}
              />
            )}
            <Settings
              className={`relative z-10 h-4 w-4 shrink-0 ${
                activeTab === 'settings'
                  ? 'text-[#191614]'
                  : 'text-[#C69745]/80 group-hover:text-[#E2BE74]'
              }`}
            />
            {!narrow && <span className="relative z-10 flex-1 truncate text-left">Settings</span>}
          </button>
        </div>

        {!narrow && pendingUtrs > 0 && (
          <button
            onClick={() => onSelect('orders')}
            className="w-full rounded-xl border border-[#C69745]/35 bg-[#87322A]/25 p-3 text-left transition-colors hover:bg-[#87322A]/35"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E2BE74]">
              <Sparkles className="h-3.5 w-3.5" />
              {pendingUtrs} Pending Verification{pendingUtrs > 1 ? 's' : ''}
            </div>
            <p className="mt-1 text-[11px] text-[#FAF5EE]/70">
              Review incoming UPI orders in real time →
            </p>
          </button>
        )}
      </nav>

      {/* Footer Profile */}
      <div className="border-t border-[#C69745]/20 p-3">
        {!narrow && (
          <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 backdrop-blur-sm">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase text-[#191614]"
              style={{
                background: 'linear-gradient(135deg, #E2BE74 0%, #C69745 100%)',
              }}
            >
              {adminName.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#FAF5EE]">{adminName}</p>
              <p className="truncate text-[11px] text-[#FAF5EE]/55">{adminEmail}</p>
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          title={narrow ? 'Sign Out' : undefined}
          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#FAF5EE]/70 transition-colors hover:bg-[#87322A]/35 hover:text-white ${
            narrow ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!narrow && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  )
}

export function AdminShell({
  activeTab,
  onSelectTab,
  loading,
  onRefresh,
  onLogout,
  lastSyncedAt,
  counts,
  adminName = 'admin',
  adminEmail = 'pureayurvedicvedika@gmail.com',
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const workspaceItems: {
    id: AdminTab
    label: string
    icon: typeof LayoutDashboard
    badge?: number
    alert?: boolean
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'Live Insights', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: ShoppingBag, badge: counts.products },
    {
      id: 'orders',
      label: 'Orders',
      icon: Package,
      badge: counts.orders,
      alert: counts.pendingUtrs > 0,
    },
    { id: 'coupons', label: 'Codes & Collabs', icon: Tag },
    { id: 'users', label: 'Customers', icon: Users, badge: counts.users },
    {
      id: 'support',
      label: 'Support',
      icon: MessageSquare,
      badge: counts.openTickets > 0 ? counts.openTickets : undefined,
      alert: counts.openTickets > 0,
    },
  ]

  const selectAndClose = (tab: AdminTab) => {
    onSelectTab(tab)
    setMobileOpen(false)
  }

  const syncedLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Syncing…'

  return (
    <div
      className="admin-layout flex min-h-screen text-[#191614]"
      style={{
        fontFamily: 'Plus Jakarta Sans, DM Sans, system-ui, sans-serif',
        background:
          'radial-gradient(circle at 85% 0%, rgba(198,151,69,0.12) 0%, rgba(250,245,238,0) 36%), radial-gradient(circle at 12% 100%, rgba(135,50,42,0.08) 0%, rgba(250,245,238,0) 40%), #FAF5EE',
      }}
    >
      <SEOHead title="Store Panel — Vedika" noIndex />
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="hidden shrink-0 border-r border-[#C69745]/20 shadow-[4px_0_32px_rgba(25,22,20,0.08)] md:block"
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={collapsed}
            activeTab={activeTab}
            workspaceItems={workspaceItems}
            pendingUtrs={counts.pendingUtrs}
            adminName={adminName}
            adminEmail={adminEmail}
            onSelect={selectAndClose}
            onCloseMobile={() => setMobileOpen(false)}
            onLogout={onLogout}
          />
        </div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#191614]/60 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 h-full w-64 shadow-2xl"
            >
              <SidebarContent
                isMobile
                collapsed={collapsed}
                activeTab={activeTab}
                workspaceItems={workspaceItems}
                pendingUtrs={counts.pendingUtrs}
                adminName={adminName}
                adminEmail={adminEmail}
                onSelect={selectAndClose}
                onCloseMobile={() => setMobileOpen(false)}
                onLogout={onLogout}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Frosted Header */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-[#E8DCC8] bg-[#FAF5EE]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-[#29221D] hover:bg-[#C69745]/15 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-lg p-1.5 text-[#5c4f44] hover:bg-[#C69745]/15 hover:text-[#191614] md:inline-flex"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <div className="hidden h-5 w-px bg-[#E8DCC8] md:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#87322A]">
                <span className="hidden sm:inline">Vedika Studio</span>
                <ChevronRight className="hidden h-3 w-3 text-[#C69745] sm:inline" />
                <span className="truncate font-semibold">{TAB_META[activeTab].label}</span>
              </div>
              <p className="hidden truncate text-xs text-[#6B5B4E] lg:block">
                {TAB_META[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live real-time pulse indicator */}
            <div
              className="hidden items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3 py-1 text-[11px] font-medium text-emerald-800 sm:inline-flex"
              title="Live store updates"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live · {syncedLabel}
            </div>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-[#C69745]/40 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#191614] transition-all hover:border-[#87322A] hover:text-[#87322A] sm:inline-flex"
            >
              Storefront
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              onClick={onRefresh}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8DCC8] bg-white/80 text-[#5c4f44] transition-all hover:border-[#C69745] hover:text-[#87322A]"
              title="Sync live data now"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#191614] px-3.5 text-xs font-medium text-[#FAF5EE] transition-all hover:bg-[#87322A]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Animated Page Body */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
