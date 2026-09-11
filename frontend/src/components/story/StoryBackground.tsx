import React from 'react'

interface StoryBackgroundProps {
    className?: string
}

export const StoryBackground: React.FC<StoryBackgroundProps> = ({ className = '' }) => {
    return (
        <div className={`absolute inset-0 pointer-events-none overflow-hidden transition-colors duration-700 ${className}`}>
            {/* Base warm ivory texture */}
            <div className="absolute inset-0 bg-[#FAF5EE]" />

            {/* Dynamic ambient color planes interpolated by GSAP */}
            <div
                id="bg-hair-oil"
                className="absolute inset-0 bg-gradient-to-b from-[#FAF5EE] via-[#F4E5C8] to-[#EAD3A8] opacity-100 transition-opacity duration-500"
            />
            <div
                id="bg-kumkumadi"
                className="absolute inset-0 bg-gradient-to-b from-[#FAF4EB] via-[#F5D8BA] to-[#E7BA94] opacity-0 transition-opacity duration-500"
            />
            <div
                id="bg-cleanser"
                className="absolute inset-0 bg-gradient-to-b from-[#F7F9F5] via-[#E4EFE0] to-[#CFE0C7] opacity-0 transition-opacity duration-500"
            />
            <div
                id="bg-saffron"
                className="absolute inset-0 bg-gradient-to-b from-[#FAF5EE] via-[#F3D7C5] to-[#E1B89E] opacity-0 transition-opacity duration-500"
            />
            <div
                id="bg-aloe"
                className="absolute inset-0 bg-gradient-to-b from-[#F8FAF4] via-[#E4EFE0] to-[#CCDCC4] opacity-0 transition-opacity duration-500"
            />

            {/* Subtle sacred geometry / Ayurvedic floral watermark aura */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full border border-amber-900/5 dark:border-amber-100/5 pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] rounded-full border border-amber-900/[0.03] pointer-events-none" />

            {/* Subtle soft ambient light glow behind product */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-amber-200/30 rounded-full blur-3xl pointer-events-none" />
        </div>
    )
}
