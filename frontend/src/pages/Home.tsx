import React from 'react'
import { VedikaHero } from '@/components/VedikaHero'
import { ProductStage } from '@/components/story/ProductStage'
import { PhilosophySection } from '@/components/PhilosophySection'
import { Testimonials } from '@/components/Testimonials'
import { FinalCTA } from '@/components/FinalCTA'
import { useSmoothScroll } from '@/lib/smoothScroll'

export const Home: React.FC = () => {
    useSmoothScroll()

    return (
        <div className="min-h-screen bg-[#FAF5EE] text-[#191614] overflow-x-hidden transition-colors duration-300">
            {/* Hero — product image + scroll-driven values */}
            <VedikaHero />

            {/* Acts 1–5: Pinned product journey */}
            <div id="rituals">
                <ProductStage />
            </div>

            {/* Founder story + Why Vedika (saffron animated) + Vision */}
            <PhilosophySection />

            {/* Reviews */}
            <Testimonials />

            {/* Final CTA */}
            <FinalCTA />
        </div>
    )
}

export default Home
