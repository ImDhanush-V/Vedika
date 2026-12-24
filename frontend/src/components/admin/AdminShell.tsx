import { useState, type ReactNode } from 'react'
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
} from 'lucide-react'

export type AdminTab = 'overview' | 'products' | 'orders' | 'users' | 'support' | 'settings'

interface AdminShellProps {
  activeTab: AdminTab
  onSelectTab: (tab: AdminTab) => void
  loading: boolean
  onRefresh: () => void
  onLogout: () => void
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

const TAB_META: Record<AdminTab, { label: string; group: 'workspace' | 'system' }> = {
  overview: { label: 'Overview', group: 'workspace' },
  products: { label: 'Products', group: 'workspace' },
  orders: { label: 'Orders', group: 'workspace' },
  users: { label: 'Customers', group: 'workspace' },
  support: { label: 'Support Inbox', group: 'workspace' },
  settings: { label: 'Settings', group: 'system' },
}

export function AdminShell({
  activeTab,
  onSelectTab,
  loading,
  onRefresh,
  onLogout,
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
    { id: 'products', label: 'Products', icon: ShoppingBag, badge: counts.products },
    {
      id: 'orders',
      label: 'Orders',
      icon: Package,
      badge: counts.orders,
      alert: counts.pendingUtrs > 0,
    },
    { id: 'users', label: 'Customers', icon: Users, badge: counts.users },
    {
      id: 'support',
      label: 'Support Inbox',
      icon: MessageSquare,
      badge: counts.openTickets > 0 ? counts.openTickets : undefined,
      alert: counts.openTickets > 0,
    },
  ]

  const selectAndClose = (tab: AdminTab) => {
    onSelectTab(tab)
    setMobileOpen(false)
  }

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const narrow = collapsed && !isMobile
    return (
      <div className="flex h-full flex-col bg-white text-zinc-900">
        {/* Brand Header */}
        <div
          className={`flex h-14 items-center border-b border-zinc-200 px-3 ${
            narrow ? 'justify-center' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-semibold text-[#d4af37] shadow-sm">
              V
            </div>
            {!narrow && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-semibold tracking-tight text-zinc-950">
                  Vedika Admin
                </p>
                <p className="truncate text-[11px] text-zinc-500">Commerce Console</p>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          <div>
            {!narrow && (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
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
                    onClick={() => selectAndClose(item.id)}
                    title={narrow ? item.label : undefined}
                    className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                    } ${narrow ? 'justify-center px-2' : ''}`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-900'
                      }`}
                    />
                    {!narrow && (
                      <>
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badge !== undefined && (
                          <span
                            className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-md px-1.5 text-[11px] font-semibold ${
                              active
                                ? 'bg-white/15 text-white'
                                : item.alert
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-zinc-100 text-zinc-600'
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
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                System
              </p>
            )}
            <button
              onClick={() => selectAndClose('settings')}
              title={narrow ? 'Settings' : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                activeTab === 'settings'
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
              } ${narrow ? 'justify-center px-2' : ''}`}
            >
              <Settings
                className={`h-4 w-4 shrink-0 ${
                  activeTab === 'settings'
                    ? 'text-white'
                    : 'text-zinc-500 group-hover:text-zinc-900'
                }`}
              />
              {!narrow && <span className="flex-1 truncate text-left">Settings</span>}
            </button>
          </div>
        </nav>

        {/* Footer Profile */}
        <div className="border-t border-zinc-200 p-2.5">
          {!narrow && (
            <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-zinc-50 px-2.5 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold uppercase text-white">
                {adminName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-900">{adminName}</p>
                <p className="truncate text-[11px] text-zinc-500">{adminEmail}</p>
              </div>
            </div>
          )}
          <button
            onClick={onLogout}
            title={narrow ? 'Sign Out' : undefined}
            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 ${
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

  return (
    <div
      className="admin-layout flex min-h-screen bg-[#fafafa] text-zinc-950"
      style={{ fontFamily: 'Plus Jakarta Sans, DM Sans, system-ui, sans-serif' }}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-zinc-200 transition-all duration-200 md:block ${
          collapsed ? 'w-[70px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-zinc-200 bg-white shadow-xl">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile menu */}
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Desktop collapse toggle */}
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 md:inline-flex"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <div className="hidden h-4 w-px bg-zinc-200 md:block" />
            {/* Breadcrumb */}
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-zinc-500 sm:inline">Vedika Admin</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-zinc-400 sm:inline" />
              <span className="truncate font-semibold text-zinc-950">
                {TAB_META[activeTab].label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 sm:inline-flex"
            >
              View Store
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              onClick={onRefresh}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
              title="Refresh data"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
