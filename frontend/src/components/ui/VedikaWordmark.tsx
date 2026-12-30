import React from 'react'

interface VedikaWordmarkProps {
    className?: string
    leafClassName?: string
    /** Visual variant — adjusts leaf shade for light vs dark surfaces */
    tone?: 'dark' | 'light'
    /** Semantic element tag */
    as?: 'span' | 'h1' | 'p'
}

/**
 * Iconic bottle-label "Vedika" wordmark in Playfair Display with the
 * signature golden botanical leaf replacing the dot of the "i".
 */
export const VedikaWordmark: React.FC<VedikaWordmarkProps> = ({
    className = '',
    leafClassName = '',
    tone = 'dark',
    as: Tag = 'span',
}) => {
    const leafFill = tone === 'light' ? '#E2BE74' : '#B58529'
    const leafVein = tone === 'light' ? '#FAF0D1' : '#F3DCA1'

    return (
        <Tag
            className={`inline-flex items-baseline font-medium tracking-[-0.015em] leading-none select-none ${
                tone === 'light' ? 'text-[#FAF5EE]' : 'text-[#1E1A16]'
            } ${className}`}
            style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", Georgia, serif' }}
            aria-label="Vedika"
        >
            <span>Ved</span>
            {/* Dotless i with signature tilted golden leaf */}
            <span className="relative inline-block" aria-hidden="true">
                <span>ı</span>
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`pointer-events-none absolute left-[52%] -top-[0.06em] -translate-x-1/2 w-[0.44em] h-[0.44em] ${leafClassName}`}
                >
                    <path
                        d="M5 19.5C5.2 12.2 10.6 5.4 19.8 3.6C18.7 12.4 12.7 18.6 5 19.5Z"
                        fill={leafFill}
                    />
                    <path
                        d="M6.4 18.4C9.5 14.3 13.4 10.1 17.6 6.2"
                        stroke={leafVein}
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        opacity="0.7"
                    />
                </svg>
            </span>
            <span>ka</span>
        </Tag>
    )
}
