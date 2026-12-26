import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Mail, Phone, Search, CheckCircle2, Clock, Inbox, MessageCircle } from 'lucide-react'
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
  new: { label: 'New', cls: 'bg-[#C69745]/15 text-[#87322A] border-[#C69745]/40' },
  in_progress: { label: 'In Progress', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
  resolved: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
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
      onToast('Could not update inquiry. Please try again.', 'error')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            className="text-3xl font-light text-[#191614]"
            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
          >
            Customer Support Inbox
          </h2>
          <p className="text-sm text-[#6B5B4E]">
            Live messages from your Contact page — reply via email or WhatsApp in one tap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'new', 'in_progress', 'resolved'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                filter === key
                  ? 'border-[#191614] bg-[#191614] text-[#FAF5EE]'
                  : 'border-[#E8DCC8] bg-white/80 text-[#5c4f44] hover:border-[#C69745]'
              }`}
            >
              {key === 'all' ? 'All' : STATUS_BADGE[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A87528]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer, email, or subject..."
          className="w-full rounded-full border border-[#E8DCC8] bg-white/90 py-2.5 pl-10 pr-4 text-sm text-[#191614] outline-none transition-all focus:border-[#C69745] focus:ring-2 focus:ring-[#C69745]/20"
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C69745]/40 bg-white/70 py-14 text-center">
          <Inbox className="mb-3 h-10 w-10 text-[#C69745]/60" />
          <p className="text-sm font-semibold text-[#191614]">All quiet in the apothecary</p>
          <p className="mt-1 text-xs text-[#6B5B4E]">
            New Contact Us submissions will appear here live.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg, idx) => {
            const id = msg._id || msg.id || ''
            const badge = STATUS_BADGE[msg.status] || STATUS_BADGE.new
            const waDigits = (msg.phone || '').replace(/\D/g, '').slice(-10)
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                className="rounded-2xl border border-[#E8DCC8] bg-white/90 p-5 shadow-[0_2px_14px_rgba(25,22,20,0.04)] backdrop-blur-sm transition-all hover:border-[#C69745]/60 hover:shadow-[0_8px_28px_rgba(198,151,69,0.12)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#191614]">{msg.subject}</h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B5B4E]">
                      <span className="font-semibold text-[#191614]">{msg.name}</span> · {msg.email}
                      {msg.phone ? ` · ${msg.phone}` : ''} ·{' '}
                      {new Date(msg.createdAt).toLocaleString('en-IN')}
                    </p>
                    <p className="whitespace-pre-line pt-2 text-sm leading-relaxed text-[#29221D]">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent('Re: ' + msg.subject)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC8] bg-[#FAF5EE] px-3 py-1.5 text-xs font-medium text-[#191614] hover:border-[#C69745]"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#87322A]" />
                      Reply
                    </a>
                    {waDigits.length === 10 && (
                      <a
                        href={`https://wa.me/91${waDigits}?text=${encodeURIComponent(`Hi ${msg.name}, reaching out from VEDIKA Ayurveda regarding "${msg.subject}" ✨`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    {msg.phone && (
                      <a
                        href={`tel:${msg.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC8] bg-[#FAF5EE] px-3 py-1.5 text-xs font-medium text-[#191614] hover:border-[#C69745]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    )}
                    {msg.status !== 'in_progress' && (
                      <button
                        disabled={updatingId === id}
                        onClick={() => updateStatus(id, 'in_progress')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        In Progress
                      </button>
                    )}
                    {msg.status !== 'resolved' && (
                      <button
                        disabled={updatingId === id}
                        onClick={() => updateStatus(id, 'resolved')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#191614] px-3 py-1.5 text-xs font-medium text-[#FAF5EE] hover:bg-[#87322A] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
