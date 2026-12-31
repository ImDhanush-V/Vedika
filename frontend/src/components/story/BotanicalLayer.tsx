import React from 'react'

interface BotanicalLayerProps {
    className?: string
}

export const BotanicalLayer: React.FC<BotanicalLayerProps> = ({ className = '' }) => {
    return (
        <div className={`absolute inset-0 pointer-events-none overflow-hidden z-10 ${className}`}>
            {/* LAYER 2: Background blurred botanicals (moves slowly with scrub) */}
            <div
                id="botanical-bg"
                className="absolute inset-0 pointer-events-none will-change-transform"
            >
                {/* Soft botanical leaf top-left */}
                <svg
                    className="absolute -top-8 -left-10 w-36 h-36 sm:w-64 sm:h-64 sm:-top-12 sm:-left-16 text-[#304A2D]/10 filter blur-[2px] transform -rotate-12"
                    viewBox="0 0 100 100"
                    fill="currentColor"
                >
                    <path d="M10,90 Q50,10 90,10 Q90,50 10,90 Z" />
                    <path d="M10,90 Q40,60 90,10" stroke="currentColor" strokeWidth="1" fill="none" />
                </svg>

                {/* Soft floral silhouette bottom-right */}
                <svg
                    className="absolute -bottom-10 -right-10 w-44 h-44 sm:w-80 sm:h-80 sm:-bottom-16 sm:-right-16 text-[#A87528]/10 filter blur-[3px] transform rotate-45"
                    viewBox="0 0 100 100"
                    fill="currentColor"
                >
                    <circle cx="50" cy="50" r="30" />
                    <path d="M50,10 Q60,35 50,50 Q40,35 50,10 Z" />
                    <path d="M50,90 Q60,65 50,50 Q40,65 50,90 Z" />
                    <path d="M10,50 Q35,60 50,50 Q35,40 10,50 Z" />
                    <path d="M90,50 Q65,60 50,50 Q65,40 90,50 Z" />
                </svg>
            </div>

            {/* LAYER 3: Midground Ayurvedic ingredients (amla, sandalwood, saffron motifs) */}
            <div
                id="botanical-mid"
                className="absolute inset-0 pointer-events-none will-change-transform opacity-25 lg:opacity-30"
            >
                {/* Saffron thread motif top-right */}
                <svg
                    className="absolute top-20 right-4 sm:top-24 sm:right-1/4 w-24 h-24 sm:w-36 sm:h-36 text-[#87322A]/25 transform rotate-12"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                >
                    <path d="M20,80 Q45,20 80,30" />
                    <path d="M25,85 Q55,25 85,38" />
                    <path d="M18,75 Q40,15 72,25" />
                    <circle cx="80" cy="30" r="2.5" fill="currentColor" />
                    <circle cx="85" cy="38" r="2" fill="currentColor" />
                </svg>

                {/* Delicate Ayurvedic herb branch left */}
                <svg
                    className="absolute top-1/2 -left-10 sm:left-8 -translate-y-1/2 w-28 h-28 sm:w-48 sm:h-48 text-[#3E5732]/20 transform -rotate-45"
                    viewBox="0 0 120 120"
                    fill="currentColor"
                >
                    <path d="M10,110 Q60,60 110,10" stroke="currentColor" strokeWidth="2" fill="none" />
                    <ellipse cx="40" cy="80" rx="14" ry="7" transform="rotate(-30 40 80)" />
                    <ellipse cx="65" cy="55" rx="14" ry="7" transform="rotate(-30 65 55)" />
                    <ellipse cx="90" cy="30" rx="12" ry="6" transform="rotate(-30 90 30)" />
                    <ellipse cx="50" cy="65" rx="14" ry="7" transform="rotate(30 50 65)" />
                    <ellipse cx="75" cy="40" rx="12" ry="6" transform="rotate(30 75 40)" />
                </svg>
            </div>

            {/* LAYER 5: Foreground botanicals (moves slightly faster than product) */}
            <div
                id="botanical-fore"
                className="hidden sm:block absolute inset-0 pointer-events-none will-change-transform z-30 opacity-45"
            >
                {/* Floating gold leaf bottom-left */}
                <div className="absolute bottom-12 left-4 sm:bottom-16 sm:left-12 transform rotate-12 opacity-40">
                    <svg className="w-14 h-14 sm:w-20 sm:h-20 text-[#C69745]" viewBox="0 0 60 60" fill="currentColor">
                        <path d="M10,50 Q30,10 50,15 Q40,40 10,50 Z" />
                        <path d="M10,50 Q32,28 50,15" stroke="#FAF5EE" strokeWidth="1" fill="none" />
                    </svg>
                </div>

                {/* Saffron stamen floating bottom-right */}
                <div className="absolute bottom-16 right-4 sm:bottom-24 sm:right-20 transform -rotate-25 opacity-35">
                    <svg className="w-12 h-12 sm:w-16 sm:h-16 text-[#72251F]" viewBox="0 0 50 50" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M10,40 Q25,10 40,15" />
                        <circle cx="40" cy="15" r="3" fill="currentColor" />
                    </svg>
                </div>
            </div>
        </div>
    )
}
