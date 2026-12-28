import { useState } from 'react'
import { MapPin, Truck, CheckCircle2, Banknote, AlertCircle } from 'lucide-react'

const STORAGE_KEY = 'vedika_last_pincode'

interface DeliveryEstimate {
    pincode: string
    zoneLabel: string
    days: string
    codAvailable: boolean
}

const METRO_PREFIXES = ['110', '122', '201', '380', '400', '401', '411', '500', '600', '700']

function estimateDelivery(pin: string): DeliveryEstimate | null {
    if (!/^[1-9]\d{5}$/.test(pin)) return null

    if (pin.startsWith('560')) {
        return {
            pincode: pin,
            zoneLabel: 'Bengaluru Express Zone',
            days: '1–2 business days',
            codAvailable: true,
        }
    }
    if (pin.startsWith('56') || pin.startsWith('57') || pin.startsWith('58') || pin.startsWith('59')) {
        return {
            pincode: pin,
            zoneLabel: 'Karnataka Priority',
            days: '2–3 business days',
            codAvailable: true,
        }
    }
    if (METRO_PREFIXES.some((prefix) => pin.startsWith(prefix))) {
        return {
            pincode: pin,
            zoneLabel: 'Metro Express',
            days: '3–4 business days',
            codAvailable: true,
        }
    }
    return {
        pincode: pin,
        zoneLabel: 'Standard Pan-India',
        days: '4–6 business days',
        codAvailable: true,
    }
}

export function PincodeChecker() {
    const [pincode, setPincode] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_KEY) || ''
        } catch {
            return ''
        }
    })
    const [result, setResult] = useState<DeliveryEstimate | null>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY) || ''
            return saved ? estimateDelivery(saved) : null
        } catch {
            return null
        }
    })
    const [error, setError] = useState('')

    const handleCheck = (e: React.FormEvent) => {
        e.preventDefault()
        const clean = pincode.trim()
        const est = estimateDelivery(clean)
        if (!est) {
            setResult(null)
            setError('Please enter a valid 6-digit Indian pincode.')
            return
        }
        setError('')
        setResult(est)
        try {
            localStorage.setItem(STORAGE_KEY, clean)
        } catch {
            // Ignore storage errors
        }
    }

    return (
        <div className="rounded-2xl border border-[#E5D8C3] dark:border-amber-900/30 bg-[#FAF5EE]/70 dark:bg-[#1A1715] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#8A6118] dark:text-[#E2BE74] mb-3">
                <MapPin className="h-3.5 w-3.5" />
                Check Delivery Estimate
            </div>

            <form onSubmit={handleCheck} className="flex gap-2">
                <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                        setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                        if (error) setError('')
                    }}
                    placeholder="Enter 6-digit pincode (e.g. 560029)"
                    aria-label="Enter 6-digit delivery pincode"
                    className="flex-1 min-w-0 rounded-xl border border-[#E5D8C3] dark:border-white/15 bg-white dark:bg-[#12100E] px-3.5 py-2.5 text-sm text-[#191614] dark:text-white placeholder:text-[#8C7B6B] focus:border-[#C69745] focus:outline-none focus:ring-2 focus:ring-[#C69745]/25"
                />
                <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-[#191614] dark:bg-[#C69745] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF5EE] dark:text-[#191614] transition-all duration-150 hover:bg-[#87322A] dark:hover:bg-[#E2BE74] active:scale-[0.98]"
                >
                    Check
                </button>
            </form>

            {error && (
                <p role="alert" className="mt-2.5 flex items-center gap-1.5 text-xs text-[#87322A] dark:text-[#F2A69E]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {error}
                </p>
            )}

            {result && (
                <div className="mt-3.5 space-y-2 rounded-xl border border-emerald-600/20 bg-white dark:bg-[#12100E] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            Delivering to {result.pincode}
                        </span>
                        <span className="rounded-full bg-[#FAF5EE] dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#8A6118] dark:text-[#E2BE74]">
                            {result.zoneLabel}
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#5C4E42] dark:text-white/75 pt-0.5">
                        <span className="inline-flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5 text-[#8A6118] dark:text-[#E2BE74]" />
                            Est. delivery: <strong className="text-[#191614] dark:text-white">{result.days}</strong> (FREE)
                        </span>
                        {result.codAvailable && (
                            <span className="inline-flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                COD available up to ₹5,000
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
