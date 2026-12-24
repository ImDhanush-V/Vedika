import { useMemo, useState } from 'react'
import { Mail, Phone, Search, CheckCircle2, Clock, Inbox } from 'lucide-react'
import { API_URL } from '@/config/api'
import { useDebounce } from '@/lib/cache'

export interface ContactInquiry {
  _id: string
  id?: string
  name: string
  email: string
  phone?: string
  subject: string
  message: string
  status: 'new' | 'in_progress' | 'resolved'
  createdAt: string
}

interface AdminSupportTabProps {
  messages: ContactInquiry[]
  onUpdated: () => void
  onToast: (message: string, type: 'success' | 'error' | 'warning') => void
}

const STATUS_BADGE: Record<ContactInquiry['status'], { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  in_progress: { label: 'In Progress', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  resolved: { label: 'Resolved', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
}

export function AdminSupportTab({ messages, onUpdated, onToast }: AdminSupportTabProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | ContactInquiry['status']>('all')
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const debouncedSearch = useDebounce(search, 250)

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return messages.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      )
    })
  }, [messages, filter, debouncedSearch])

  const updateStatus = async (id: string, status: ContactInquiry['status']) => {
    const token = localStorage.getItem('adminToken')
    setUpdatingId(id)
    try {
      const res = await fetch(`${API_URL}/contact/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        onToast(`Marked inquiry as ${STATUS_BADGE[status].label}`, 'success')
        onUpdated()
      } else {
        const data = await res.json().catch(() => ({}))
        onToast(data.message || 'Failed to update inquiry status', 'error')
      }
    } catch {
      onToast('Network error updating inquiry', 'error')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-950">
            Customer Support Inbox
          </h2>
          <p className="text-sm text-zinc-500">
            Manage inquiries submitted from your Contact page and reply directly via email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'new', 'in_progress', 'resolved'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {key === 'all' ? 'All' : STATUS_BADGE[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer, email, or subject..."
          className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-zinc-400"
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white py-14 text-center">
          <Inbox className="mb-3 h-10 w-10 text-zinc-300" />
          <p className="text-sm font-medium text-zinc-900">No support messages found</p>
          <p className="mt-1 text-xs text-zinc-500">
            New Contact Us submissions will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg) => {
            const id = msg._id || msg.id || ''
            const badge = STATUS_BADGE[msg.status] || STATUS_BADGE.new
            return (
              <div
                key={id}
                className="rounded-xl border border-zinc-200 bg-white p-5 transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950">{msg.subject}</h3>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      <span className="font-medium text-zinc-800">{msg.name}</span> · {msg.email}
                      {msg.phone ? ` · ${msg.phone}` : ''} ·{' '}
                      {new Date(msg.createdAt).toLocaleString('en-IN')}
                    </p>
                    <p className="pt-2 text-sm leading-relaxed text-zinc-700 whitespace-pre-line">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent('Re: ' + msg.subject)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </a>
                    {msg.phone && (
                      <a
                        href={`tel:${msg.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    )}
                    {msg.status !== 'in_progress' && (
                      <button
                        disabled={updatingId === id}
                        onClick={() => updateStatus(id, 'in_progress')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        In Progress
                      </button>
                    )}
                    {msg.status !== 'resolved' && (
                      <button
                        disabled={updatingId === id}
                        onClick={() => updateStatus(id, 'resolved')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
