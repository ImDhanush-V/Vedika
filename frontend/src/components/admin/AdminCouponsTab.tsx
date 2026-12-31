import { useCallback, useEffect, useState } from 'react'
import {
    Tag,
    Plus,
    Copy,
    Check,
    Trash2,
    Power,
    Users,
    IndianRupee,
    Sparkles,
    X,
    Info,
    Edit2,
} from 'lucide-react'
import { API_URL } from '@/config/api'

interface CouponStats {
    totalOrders: number
    paidOrders: number
    paidRevenue: number
    totalDiscount: number
    estimatedCommission: number
}

interface CouponItem {
    _id?: string
    id?: string
    code: string
    discountType: 'percentage' | 'fixed'
    discountValue: number
    minimumOrder: number
    maximumDiscount?: number | null
    usageLimit?: number | null
    perUserLimit?: number
    usedCount: number
    expiresAt?: string | null
    active: boolean
    description?: string
    partnerName?: string | null
    partnerEmail?: string | null
    commissionPercent?: number
    stats?: CouponStats
}

const fmtINR = (val: number) => `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`

export function AdminCouponsTab({
    onToast,
}: {
    onToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
}) {
    const [coupons, setCoupons] = useState<CouponItem[]>([])
    const [loading, setLoading] = useState(true)
    const [copiedCode, setCopiedCode] = useState<string | null>(null)
    const [modalOpen, setModalOpen] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const [form, setForm] = useState({
        code: '',
        discountType: 'percentage' as 'percentage' | 'fixed',
        discountValue: '10',
        minimumOrder: '0',
        maximumDiscount: '',
        usageLimit: '',
        perUserLimit: '1',
        expiresAt: '',
        description: '',
        partnerName: '',
        partnerEmail: '',
        commissionPercent: '0',
        active: true,
    })

    const load = useCallback(async () => {
        setLoading(true)
        try {
            const token = localStorage.getItem('adminToken')
            const res = await fetch(`${API_URL}/ecommerce/coupons`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            if (!res.ok) throw new Error('Could not load codes')
            const json = await res.json()
            setCoupons(json.coupons || [])
        } catch {
            onToast('Failed to load coupon codes', 'error')
        } finally {
            setLoading(false)
        }
    }, [onToast])

    useEffect(() => {
        load()
    }, [load])

    const resetForm = () => {
        setEditingId(null)
        setForm({
            code: '',
            discountType: 'percentage',
            discountValue: '10',
            minimumOrder: '0',
            maximumDiscount: '',
            usageLimit: '',
            perUserLimit: '1',
            expiresAt: '',
            description: '',
            partnerName: '',
            partnerEmail: '',
            commissionPercent: '0',
            active: true,
        })
    }

    const openEdit = (c: CouponItem) => {
        setEditingId(String(c._id || c.id))
        setForm({
            code: c.code,
            discountType: c.discountType,
            discountValue: String(c.discountValue),
            minimumOrder: String(c.minimumOrder || 0),
            maximumDiscount: c.maximumDiscount ? String(c.maximumDiscount) : '',
            usageLimit: c.usageLimit ? String(c.usageLimit) : '',
            perUserLimit: String(c.perUserLimit || 1),
            expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().split('T')[0] : '',
            description: c.description || '',
            partnerName: c.partnerName || '',
            partnerEmail: c.partnerEmail || '',
            commissionPercent: String(c.commissionPercent || 0),
            active: c.active !== false,
        })
        setModalOpen(true)
    }

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!form.code.trim()) {
            onToast('Please enter a promo or creator code.', 'error')
            return
        }
        setSaving(true)
        try {
            const token = localStorage.getItem('adminToken')
            const payload = {
                code: form.code.trim().toUpperCase(),
                discountType: form.discountType,
                discountValue: Number(form.discountValue) || 0,
                minimumOrder: Number(form.minimumOrder) || 0,
                maximumDiscount: form.maximumDiscount ? Number(form.maximumDiscount) : null,
                usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
                perUserLimit: Math.max(1, Number(form.perUserLimit) || 1),
                expiresAt: form.expiresAt || null,
                description: form.description.trim(),
                partnerName: form.partnerName.trim() || null,
                partnerEmail: form.partnerEmail.trim() || null,
                commissionPercent: Math.max(0, Math.min(50, Number(form.commissionPercent) || 0)),
                active: form.active,
            }

            const url = editingId
                ? `${API_URL}/ecommerce/coupons/${editingId}`
                : `${API_URL}/ecommerce/coupons`
            const res = await fetch(url, {
                method: editingId ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message || 'Could not save code')
            onToast(editingId ? `Updated ${payload.code}` : `Created ${payload.code}`, 'success')
            setModalOpen(false)
            resetForm()
            load()
        } catch (err) {
            onToast(err instanceof Error ? err.message : 'Save failed', 'error')
        } finally {
            setSaving(false)
        }
    }

    const handleToggle = async (c: CouponItem) => {
        const id = String(c._id || c.id)
        try {
            const token = localStorage.getItem('adminToken')
            const res = await fetch(`${API_URL}/ecommerce/coupons/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ active: !c.active }),
            })
            if (!res.ok) throw new Error()
            onToast(`${c.code} ${!c.active ? 'activated' : 'paused'}`, 'success')
            load()
        } catch {
            onToast('Failed to update code status', 'error')
        }
    }

    const handleDelete = async (c: CouponItem) => {
        if (!window.confirm(`Delete code ${c.code}? Existing order records will remain intact.`)) return
        const id = String(c._id || c.id)
        try {
            const token = localStorage.getItem('adminToken')
            const res = await fetch(`${API_URL}/ecommerce/coupons/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            })
            if (!res.ok) throw new Error()
            onToast(`Deleted ${c.code}`, 'success')
            load()
        } catch {
            onToast('Failed to delete code', 'error')
        }
    }

    const copyCode = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        onToast(`Copied ${code}`, 'info')
        window.setTimeout(() => setCopiedCode(null), 1800)
    }

    const totalRevenue = coupons.reduce((s, c) => s + (c.stats?.paidRevenue || 0), 0)
    const totalOrders = coupons.reduce((s, c) => s + (c.stats?.paidOrders || 0), 0)
    const totalCommission = coupons.reduce((s, c) => s + (c.stats?.estimatedCommission || 0), 0)
    const activeCount = coupons.filter((c) => c.active).length

    return (
        <div className="space-y-6">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2
                        className="text-3xl font-medium text-[#191614]"
                        style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                    >
                        Codes &amp; Creator Collaborations
                    </h2>
                    <p className="text-xs text-[#6B5B4E] mt-0.5">
                        Create storewide offers or unique creator referral codes and track live sales per partner
                    </p>
                </div>
                <button
                    onClick={() => {
                        resetForm()
                        setModalOpen(true)
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#87322A] hover:bg-[#72251F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#FAF5EE] shadow-md transition-all active:scale-[0.98]"
                >
                    <Plus className="h-4 w-4" />
                    New Code
                </button>
            </div>

            {/* Live KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-[#6B5B4E] mb-2">
                        <span>Active Codes</span>
                        <Tag className="h-4 w-4 text-[#C69745]" />
                    </div>
                    <p className="text-2xl font-semibold text-[#191614] tabular-nums">{activeCount}</p>
                </div>
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-[#6B5B4E] mb-2">
                        <span>Paid Orders Using Codes</span>
                        <Users className="h-4 w-4 text-[#87322A]" />
                    </div>
                    <p className="text-2xl font-semibold text-[#191614] tabular-nums">{totalOrders}</p>
                </div>
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-[#6B5B4E] mb-2">
                        <span>Revenue via Codes</span>
                        <IndianRupee className="h-4 w-4 text-emerald-700" />
                    </div>
                    <p className="text-2xl font-semibold text-[#191614] tabular-nums">{fmtINR(totalRevenue)}</p>
                </div>
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-[#6B5B4E] mb-2">
                        <span>Creator Commissions</span>
                        <Sparkles className="h-4 w-4 text-[#9A6E26]" />
                    </div>
                    <p className="text-2xl font-semibold text-[#191614] tabular-nums">{fmtINR(totalCommission)}</p>
                </div>
            </div>

            {/* Compact How Collaborations Work Guide */}
            <div className="rounded-2xl border border-[#C69745]/30 bg-[#FBF6EC] p-4 flex items-start gap-3">
                <Info className="h-4 w-4 text-[#9A6E26] shrink-0 mt-0.5" />
                <div className="text-xs text-[#4B3F35] leading-relaxed">
                    <strong>How Brand Collaborations Work:</strong> Create a code like{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[#87322A]">RIYA10</code>, add the
                    creator&apos;s name &amp; commission %, and share it with them. Every paid order using that code is
                    counted automatically below — and per-customer limits prevent coupon reuse.
                </div>
            </div>

            {/* Codes Grid */}
            {loading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 animate-pulse">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-44 rounded-2xl bg-[#EFE5D5]" />
                    ))}
                </div>
            ) : coupons.length === 0 ? (
                <div className="rounded-2xl border border-[#E8DCC8] bg-white p-10 text-center text-sm text-[#7A6A5C]">
                    No codes yet. Click <strong>New Code</strong> to create your first offer or influencer referral code.
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {coupons.map((c) => {
                        const id = String(c._id || c.id)
                        const isExpired = Boolean(c.expiresAt && new Date(c.expiresAt).getTime() < Date.now())
                        return (
                            <div
                                key={id}
                                className={`rounded-2xl border bg-white p-5 transition-shadow hover:shadow-md ${
                                    c.active && !isExpired ? 'border-[#E8DCC8]' : 'border-gray-200 opacity-75'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <button
                                            onClick={() => copyCode(c.code)}
                                            className="inline-flex items-center gap-1.5 rounded-full bg-[#191614] px-3 py-1 text-xs font-bold tracking-[0.12em] text-[#E8C574] hover:bg-[#87322A] transition-colors"
                                        >
                                            {c.code}
                                            {copiedCode === c.code ? (
                                                <Check className="h-3 w-3 text-emerald-300" />
                                            ) : (
                                                <Copy className="h-3 w-3 opacity-75" />
                                            )}
                                        </button>
                                        <p className="mt-2 text-sm font-semibold text-[#191614]">
                                            {c.discountType === 'percentage'
                                                ? `${c.discountValue}% Off${c.maximumDiscount ? ` (up to ${fmtINR(c.maximumDiscount)})` : ''}`
                                                : `${fmtINR(c.discountValue)} Flat Off`}
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                            isExpired
                                                ? 'bg-red-50 text-red-700'
                                                : c.active
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-gray-100 text-gray-600'
                                        }`}
                                    >
                                        {isExpired ? 'Expired' : c.active ? 'Active' : 'Paused'}
                                    </span>
                                </div>

                                {c.partnerName && (
                                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#C69745]/12 px-2.5 py-1 text-[11px] font-medium text-[#8A6118]">
                                        <Users className="h-3 w-3" />
                                        Partner: {c.partnerName}
                                        {(c.commissionPercent || 0) > 0 ? ` · ${c.commissionPercent}% comm.` : ''}
                                    </p>
                                )}

                                {c.description && (
                                    <p className="mt-2 text-xs text-[#6B5B4E] line-clamp-2">{c.description}</p>
                                )}

                                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF5EE] p-3 text-center">
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-[#8A7B6D]">Orders</p>
                                        <p className="text-sm font-bold text-[#191614] tabular-nums">
                                            {c.stats?.paidOrders || 0}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-[#8A7B6D]">Revenue</p>
                                        <p className="text-sm font-bold text-[#191614] tabular-nums">
                                            {fmtINR(c.stats?.paidRevenue || 0)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-[#8A7B6D]">Payout</p>
                                        <p className="text-sm font-bold text-[#87322A] tabular-nums">
                                            {fmtINR(c.stats?.estimatedCommission || 0)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex items-center justify-between text-[11px] text-[#7A6A5C]">
                                    <span>
                                        Min {fmtINR(c.minimumOrder || 0)} · {c.perUserLimit || 1}/user
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => openEdit(c)}
                                            className="p-1.5 rounded-lg hover:bg-[#F5ECE0] text-[#5C4F44]"
                                            title="Edit"
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleToggle(c)}
                                            className="p-1.5 rounded-lg hover:bg-[#F5ECE0] text-[#5C4F44]"
                                            title={c.active ? 'Pause code' : 'Activate code'}
                                        >
                                            <Power className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(c)}
                                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                            title="Delete code"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Create / Edit Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF5EE] border border-[#C69745]/35 shadow-2xl p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h3
                                className="text-2xl font-medium text-[#191614]"
                                style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                            >
                                {editingId ? 'Edit Code' : 'New Promo / Creator Code'}
                            </h3>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="rounded-full p-1.5 hover:bg-black/5"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Code *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.code}
                                        onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
                                        placeholder="RIYA10"
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2.5 text-sm uppercase tracking-wider font-semibold"
                                    />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Discount Type
                                    </label>
                                    <select
                                        value={form.discountType}
                                        onChange={(e) => setForm({ ...form, discountType: e.target.value as 'percentage' | 'fixed' })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2.5 text-sm"
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Flat Amount (₹)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Value *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={form.discountValue}
                                        onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Min Order (₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={form.minimumOrder}
                                        onChange={(e) => setForm({ ...form, minimumOrder: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Max Off (₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Optional"
                                        value={form.maximumDiscount}
                                        onChange={(e) => setForm({ ...form, maximumDiscount: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Total Uses
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Unlimited"
                                        value={form.usageLimit}
                                        onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Per Customer
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={form.perUserLimit}
                                        onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5B4E] mb-1">
                                        Expiry Date
                                    </label>
                                    <input
                                        type="date"
                                        value={form.expiresAt}
                                        onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                                        className="w-full rounded-xl border border-[#D8C7AC] bg-white px-2.5 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Collaboration Partner Section */}
                            <div className="rounded-xl border border-[#C69745]/30 bg-white/70 p-3.5 space-y-3">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A6E26]">
                                    Creator / Brand Collaboration (Optional)
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <input
                                        type="text"
                                        placeholder="Partner name"
                                        value={form.partnerName}
                                        onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
                                        className="rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                    <input
                                        type="email"
                                        placeholder="Partner email"
                                        value={form.partnerEmail}
                                        onChange={(e) => setForm({ ...form, partnerEmail: e.target.value })}
                                        className="rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        max="50"
                                        step="0.5"
                                        placeholder="Comm. %"
                                        value={form.commissionPercent}
                                        onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })}
                                        className="rounded-xl border border-[#D8C7AC] bg-white px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <input
                                type="text"
                                placeholder="Short note (e.g. Festive glow offer)"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="w-full rounded-xl border border-[#D8C7AC] bg-white px-3 py-2.5 text-sm"
                            />

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-full border border-[#D8C7AC] px-5 py-2.5 text-xs font-medium text-[#5C4F44]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-full bg-[#87322A] hover:bg-[#72251F] px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Code'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
