import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    Activity,
    CheckCircle2,
    AlertTriangle,
    Eye,
    ShoppingCart,
    CreditCard,
    Truck,
    Mail,
    Clock,
    MessageCircle,
    TrendingUp,
    PackageCheck,
    RefreshCw,
} from 'lucide-react'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import { API_URL } from '@/config/api'

interface FunnelSummary {
    productViews: number
    addToCarts: number
    checkoutsStarted: number
    paidOrders30d: number
    waitingPaymentCount: number
    abandonedCartsCount: number
    viewsToday: number
    cartsToday: number
    viewToCartRate: number
    cartToOrderRate: number
}

interface ProductFunnelRow {
    productId: string
    productName: string
    views: number
    addToCarts: number
    conversionRate: number
    lastSeenAt: string
}

interface ActiveSessionRow {
    id: string
    source: 'order' | 'session'
    status: 'utr_review' | 'waiting_payment' | 'checkout_started' | 'in_cart'
    customerName: string
    customerEmail: string
    customerPhone: string
    cartValue: number
    paymentMethod?: string
    items: Array<{ name: string; qty: number; price: number }>
    orderNumber?: string
    lastActivityAt: string
}

interface DailyPoint {
    date: string
    views: number
    carts: number
    orders: number
}

interface IntegrationHealth {
    razorpay: {
        configured: boolean
        mode: string
        webhookConfigured: boolean
        paidOrders: number
        pendingOrders: number
    }
    shiprocket: {
        configured: boolean
        webhookConfigured: boolean
        shipmentsCreated: number
        inTransit: number
        delivered: number
    }
    email: {
        configured: boolean
        provider: string
    }
}

interface FunnelResponse {
    summary: FunnelSummary
    mostViewed: ProductFunnelRow[]
    activeCartsAndCheckouts: ActiveSessionRow[]
    dailyTrend: DailyPoint[]
    integrations: IntegrationHealth
}

const fmtINR = (val: number) => `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`

const timeAgo = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime()
    const mins = Math.max(1, Math.floor(diffMs / 60000))
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
}

const STATUS_BADGE: Record<ActiveSessionRow['status'], { label: string; cls: string }> = {
    utr_review: { label: 'UTR Review', cls: 'bg-[#87322A]/12 text-[#87322A] border-[#87322A]/30' },
    waiting_payment: { label: 'Waiting Payment', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    checkout_started: { label: 'Left at Checkout', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
    in_cart: { label: 'Added to Cart', cls: 'bg-[#C69745]/12 text-[#8A6118] border-[#C69745]/30' },
}

export function AdminAnalyticsTab({
    onJumpToOrders,
}: {
    onJumpToOrders: () => void
}) {
    const [data, setData] = useState<FunnelResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [stageFilter, setStageFilter] = useState<'all' | ActiveSessionRow['status']>('all')

    const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true)
        setError('')
        try {
            const token = localStorage.getItem('adminToken')
            const res = await fetch(`${API_URL}/ecommerce/funnel-analytics`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            if (!res.ok) throw new Error('Unable to load live storefront analytics.')
            const json = await res.json()
            setData(json)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to load analytics.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        load()
        const id = window.setInterval(() => {
            if (!document.hidden) load(true)
        }, 15_000)
        return () => window.clearInterval(id)
    }, [load])

    if (loading && !data) {
        return (
            <div className="space-y-5 animate-pulse">
                <div className="grid gap-4 md:grid-cols-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-24 rounded-2xl bg-[#EFE5D5]" />
                    ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-28 rounded-2xl bg-[#EFE5D5]" />
                    ))}
                </div>
                <div className="h-72 rounded-2xl bg-[#EFE5D5]" />
            </div>
        )
    }

    if (error && !data) {
        return (
            <div className="rounded-2xl border border-[#87322A]/25 bg-white p-8 text-center">
                <AlertTriangle className="mx-auto h-8 w-8 text-[#87322A] mb-3" />
                <p className="text-sm font-medium text-[#191614]">{error}</p>
                <button
                    onClick={() => load()}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#191614] px-5 py-2 text-xs font-medium text-[#FAF5EE] hover:bg-[#87322A]"
                >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try Again
                </button>
            </div>
        )
    }

    if (!data) return null

    const { summary, mostViewed, activeCartsAndCheckouts, dailyTrend, integrations } = data
    const maxViews = Math.max(1, ...mostViewed.map((p) => p.views))
    const filteredQueue =
        stageFilter === 'all'
            ? activeCartsAndCheckouts
            : activeCartsAndCheckouts.filter((row) => row.status === stageFilter)

    const kpis = [
        {
            label: 'Product Views (30d)',
            value: summary.productViews.toLocaleString('en-IN'),
            sub: `${summary.viewsToday} today`,
            icon: Eye,
            accent: 'text-[#87322A] bg-[#87322A]/10',
        },
        {
            label: 'Added to Cart',
            value: summary.addToCarts.toLocaleString('en-IN'),
            sub: `${summary.viewToCartRate}% view → cart`,
            icon: ShoppingCart,
            accent: 'text-[#9A6E26] bg-[#C69745]/15',
        },
        {
            label: 'Waiting / Unpaid',
            value: summary.abandonedCartsCount.toLocaleString('en-IN'),
            sub: `${summary.waitingPaymentCount} pending orders`,
            icon: Clock,
            accent: 'text-amber-700 bg-amber-100',
        },
        {
            label: 'Paid Orders (30d)',
            value: summary.paidOrders30d.toLocaleString('en-IN'),
            sub: `${summary.cartToOrderRate}% cart → paid`,
            icon: PackageCheck,
            accent: 'text-emerald-700 bg-emerald-100',
        },
    ]

    return (
        <div className="space-y-6">
            {/* Live Integrations Strip — Razorpay, Shiprocket, Brevo */}
            <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4 shadow-[0_2px_14px_rgba(25,22,20,0.04)] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#87322A]/10 text-[#87322A]">
                                <CreditCard className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B5B4E]">
                                    Razorpay
                                </p>
                                <p className="text-sm font-semibold text-[#191614]">
                                    {integrations.razorpay.configured
                                        ? `Connected · ${integrations.razorpay.mode.toUpperCase()}`
                                        : 'Not Configured'}
                                </p>
                            </div>
                        </div>
                        <p className="mt-2.5 text-xs text-[#6B5B4E]">
                            <strong>{integrations.razorpay.paidOrders}</strong> paid ·{' '}
                            <strong>{integrations.razorpay.pendingOrders}</strong> awaiting ·{' '}
                            {integrations.razorpay.webhookConfigured ? 'Webhook active' : 'Webhook missing'}
                        </p>
                    </div>
                    {integrations.razorpay.configured ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                    )}
                </div>

                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4 shadow-[0_2px_14px_rgba(25,22,20,0.04)] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#C69745]/15 text-[#9A6E26]">
                                <Truck className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B5B4E]">
                                    Shiprocket
                                </p>
                                <p className="text-sm font-semibold text-[#191614]">
                                    {integrations.shiprocket.configured ? 'Connected · Auto-Dispatch' : 'Not Configured'}
                                </p>
                            </div>
                        </div>
                        <p className="mt-2.5 text-xs text-[#6B5B4E]">
                            <strong>{integrations.shiprocket.shipmentsCreated}</strong> shipments ·{' '}
                            <strong>{integrations.shiprocket.inTransit}</strong> active ·{' '}
                            <strong>{integrations.shiprocket.delivered}</strong> delivered
                        </p>
                    </div>
                    {integrations.shiprocket.configured ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                    )}
                </div>

                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4 shadow-[0_2px_14px_rgba(25,22,20,0.04)] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                <Mail className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B5B4E]">
                                    Email Receipts
                                </p>
                                <p className="text-sm font-semibold text-[#191614]">
                                    {integrations.email.configured ? integrations.email.provider : 'Not Configured'}
                                </p>
                            </div>
                        </div>
                        <p className="mt-2.5 text-xs text-[#6B5B4E]">
                            Auto-sends order confirmation, tracking &amp; password reset emails
                        </p>
                    </div>
                    {integrations.email.configured ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                    )}
                </div>
            </div>

            {/* 4 Funnel KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {kpis.map((card, i) => {
                    const Icon = card.icon
                    return (
                        <motion.div
                            key={card.label}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.04, duration: 0.25 }}
                            className="rounded-2xl border border-[#E8DCC8] bg-white p-5 shadow-[0_2px_14px_rgba(25,22,20,0.04)]"
                        >
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B5B4E]">
                                    {card.label}
                                </p>
                                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}>
                                    <Icon className="h-4 w-4" />
                                </span>
                            </div>
                            <p
                                className="text-3xl font-semibold text-[#191614] tabular-nums"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {card.value}
                            </p>
                            <p className="mt-1 text-xs text-[#8A7B6D]">{card.sub}</p>
                        </motion.div>
                    )
                })}
            </div>

            {/* Middle Row: 7-Day Funnel Chart + Most Viewed Products */}
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-2xl border border-[#E8DCC8] bg-white p-5 shadow-[0_2px_14px_rgba(25,22,20,0.04)]">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-[#191614] flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-[#C69745]" />
                                7-Day Shopper Funnel
                            </h3>
                            <p className="text-xs text-[#6B5B4E]">
                                Views vs. Add-to-Carts vs. Completed Paid Orders
                            </p>
                        </div>
                        <button
                            onClick={() => load()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC8] px-3 py-1.5 text-xs text-[#5C4F44] hover:border-[#C69745]"
                        >
                            <RefreshCw className="h-3 w-3" />
                            Refresh
                        </button>
                    </div>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={dailyTrend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="vedikaViewsGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#C69745" stopOpacity={0.32} />
                                        <stop offset="95%" stopColor="#C69745" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="vedikaCartsGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#87322A" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#87322A" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D8" />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B5B4E' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B5B4E' }} />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '12px',
                                        border: '1px solid #E8DCC8',
                                        fontSize: '12px',
                                    }}
                                />
                                <Area type="monotone" dataKey="views" name="Views" stroke="#C69745" strokeWidth={2} fill="url(#vedikaViewsGrad)" />
                                <Area type="monotone" dataKey="carts" name="Add to Cart" stroke="#87322A" strokeWidth={2} fill="url(#vedikaCartsGrad)" />
                                <Area type="monotone" dataKey="orders" name="Paid Orders" stroke="#15803d" strokeWidth={2} fill="none" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Most Viewed Products */}
                <div className="lg:col-span-5 rounded-2xl border border-[#E8DCC8] bg-white p-5 shadow-[0_2px_14px_rgba(25,22,20,0.04)]">
                    <h3 className="text-base font-semibold text-[#191614] flex items-center gap-2 mb-1">
                        <Activity className="h-4 w-4 text-[#87322A]" />
                        Most Viewed Products
                    </h3>
                    <p className="text-xs text-[#6B5B4E] mb-4">
                        Ranked by real product page visits (last 30 days)
                    </p>

                    {mostViewed.length === 0 ? (
                        <div className="py-12 text-center text-xs text-[#8A7B6D]">
                            No views logged yet. Visits will appear here live as customers browse your store.
                        </div>
                    ) : (
                        <div className="space-y-3.5">
                            {mostViewed.map((p, idx) => (
                                <div key={p.productName} className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-[#191614] truncate">
                                            <span className="mr-1.5 text-[#9A6E26] font-semibold">
                                                {idx + 1}.
                                            </span>
                                            {p.productName}
                                        </span>
                                        <span className="shrink-0 text-[#6B5B4E] tabular-nums">
                                            <strong>{p.views}</strong> views · {p.addToCarts} cart ({p.conversionRate}%)
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4ECE0]">
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{
                                                width: `${Math.max(6, Math.round((p.views / maxViews) * 100))}%`,
                                                background: 'linear-gradient(90deg, #87322A 0%, #C69745 100%)',
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Live Carts, Checkouts & Waiting-for-Payment Queue */}
            <div className="rounded-2xl border border-[#E8DCC8] bg-white p-5 shadow-[0_2px_14px_rgba(25,22,20,0.04)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                        <h3 className="text-base font-semibold text-[#191614]">
                            Carts &amp; Waiting for Payment
                        </h3>
                        <p className="text-xs text-[#6B5B4E]">
                            Shoppers who added items, started checkout, or initiated payment without completing yet
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {(
                            [
                                ['all', 'All'],
                                ['waiting_payment', 'Waiting Payment'],
                                ['utr_review', 'UTR Review'],
                                ['checkout_started', 'Checkout Left'],
                                ['in_cart', 'In Cart'],
                            ] as const
                        ).map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setStageFilter(key)}
                                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                                    stageFilter === key
                                        ? 'bg-[#191614] text-[#FAF5EE]'
                                        : 'bg-[#F5ECE0] text-[#5C4F44] hover:bg-[#EADBC6]'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredQueue.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#8A7B6D]">
                        No unpaid carts or waiting checkouts in this filter right now.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#EFE6D8] text-[10px] uppercase tracking-[0.16em] text-[#8A7B6D]">
                                    <th className="py-2.5 pr-4">Shopper</th>
                                    <th className="py-2.5 pr-4">Stage</th>
                                    <th className="py-2.5 pr-4">Items</th>
                                    <th className="py-2.5 pr-4 text-right">Value</th>
                                    <th className="py-2.5 pr-4">Last Active</th>
                                    <th className="py-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F4ECE0]">
                                {filteredQueue.map((row) => {
                                    const badge = STATUS_BADGE[row.status]
                                    const phoneDigits = (row.customerPhone || '').replace(/\D/g, '')
                                    const waUrl =
                                        phoneDigits.length >= 10
                                            ? `https://wa.me/91${phoneDigits.slice(-10)}?text=${encodeURIComponent(
                                                  `Hi ${row.customerName}, thank you for visiting Vedika Ayurveda! We noticed your order (${fmtINR(row.cartValue)}) is waiting. Need any help completing it?`
                                              )}`
                                            : null

                                    return (
                                        <tr key={row.id} className="hover:bg-[#FAF5EE]/60 transition-colors">
                                            <td className="py-3 pr-4">
                                                <p className="font-semibold text-[#191614]">{row.customerName}</p>
                                                <p className="text-[11px] text-[#7A6A5C]">
                                                    {row.customerPhone || row.customerEmail || row.orderNumber || 'Anonymous browser session'}
                                                </p>
                                            </td>
                                            <td className="py-3 pr-4">
                                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                                                    {badge.label}
                                                </span>
                                            </td>
                                            <td className="py-3 pr-4 max-w-[260px]">
                                                <p className="truncate text-[#3D3229]">
                                                    {row.items.length > 0
                                                        ? row.items.map((it) => `${it.name.replace(/^Vedika\s+/i, '')} ×${it.qty}`).join(', ')
                                                        : 'Cart items'}
                                                </p>
                                            </td>
                                            <td className="py-3 pr-4 text-right font-semibold text-[#191614] tabular-nums">
                                                {fmtINR(row.cartValue)}
                                            </td>
                                            <td className="py-3 pr-4 text-[#7A6A5C] whitespace-nowrap">
                                                {timeAgo(row.lastActivityAt)}
                                            </td>
                                            <td className="py-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {waUrl && (
                                                        <a
                                                            href={waUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                                                        >
                                                            <MessageCircle className="h-3 w-3" />
                                                            WhatsApp
                                                        </a>
                                                    )}
                                                    {row.source === 'order' && (
                                                        <button
                                                            onClick={onJumpToOrders}
                                                            className="rounded-full border border-[#C69745]/50 px-2.5 py-1 text-[10px] font-semibold text-[#87322A] hover:bg-[#87322A] hover:text-white transition-colors"
                                                        >
                                                            View Order
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}
