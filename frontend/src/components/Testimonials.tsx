import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'

const testimonials = [
    {
        name: 'Dr. Chaitra',
        ritual: 'Aloe Vera Saffron Gel',
        text: 'The combination of aloe vera and saffron is very nice! Using it consistently for the past 15 days, the gel is making my skin visibly soft, smooth, and naturally hydrated. Thank you for such an authentic product.',
        location: 'Bengaluru',
        rating: 5,
    },
    {
        name: 'Samyuktha R.',
        ritual: 'Vedika Herbal Hair Oil',
        text: 'It is a very good product. My hairfall has reduced a lot since I started using it! I am eagerly waiting for my hair to get back to its fuller, healthier original texture. Thank you so much, Vedika!',
        location: 'Hyderabad',
        rating: 5,
    },
    {
        name: 'Aishwarya M.',
        ritual: 'Kumkumadi Brightening Elixir',
        text: 'The Kumkumadi Oil has completely transformed my evening skincare into a sacred ritual. After just two weeks, the persistent dullness has softened into a healthy, lit-from-within glow.',
        location: 'Bengaluru',
        rating: 5,
    },
    {
        name: 'Ananya Deshmukh',
        ritual: 'Saffron Face Pack (Ubtan)',
        text: 'This is authentic royal Ubtan at its finest. When you mix it with rose water, you can smell the pure Kashmiri saffron threads. It draws out impurities without that tight, stripped feeling.',
        location: 'New Delhi',
        rating: 5,
    },
]

export const Testimonials = () => {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [direction, setDirection] = useState(0)

    const handlePrev = () => {
        setDirection(-1)
        setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)
    }

    const handleNext = () => {
        setDirection(1)
        setCurrentIndex((prev) => (prev + 1) % testimonials.length)
    }

    const current = testimonials[currentIndex]

    return (
        <section className="py-16 sm:py-32 bg-[#FAF5EE] border-t border-[#EAD3A8]/40 overflow-hidden">
            <div className="max-w-5xl mx-auto px-4 sm:px-12">
                <div className="text-center mb-10 sm:mb-16">
                    <span className="text-[11px] uppercase tracking-[0.25em] text-[#87322A] font-semibold block mb-3">
                        Patron Stories
                    </span>
                    <h2 className="text-3xl sm:text-5xl font-light font-serif text-[#191614]">
                        Words From The Ritual
                    </h2>
                </div>

                <div className="relative bg-white/70 backdrop-blur-md rounded-3xl p-6 sm:p-14 border border-[#EAD3A8]/60 shadow-lg overflow-hidden">
                    <Quote className="w-10 h-10 sm:w-12 sm:h-12 text-[#C69745]/20 mb-4 sm:mb-6 mx-auto sm:mx-0" />

                    <div className="min-h-[210px] sm:min-h-[160px] flex items-center">
                        <AnimatePresence mode="wait" custom={direction}>
                            <motion.div
                                key={currentIndex}
                                initial={{ opacity: 0, x: direction * 40 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -direction * 40 }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                                className="space-y-6 text-center sm:text-left"
                            >
                                <div className="flex justify-center sm:justify-start gap-1 text-[#C69745]">
                                    {[...Array(current.rating)].map((_, i) => (
                                        <Star key={i} className="w-4 h-4 fill-current" />
                                    ))}
                                </div>

                                <p className="text-base sm:text-xl font-serif text-[#191614] leading-relaxed italic">
                                    "{current.text}"
                                </p>

                                <div>
                                    <h4 className="font-semibold text-sm text-[#191614]">
                                        {current.name}
                                    </h4>
                                    <p className="text-xs text-[#87322A] tracking-wider uppercase">
                                        {current.ritual} • {current.location}
                                    </p>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-center sm:justify-end gap-3 mt-8 pt-6 border-t border-amber-900/10">
                        <button
                            onClick={handlePrev}
                            className="w-10 h-10 rounded-full border border-amber-900/20 flex items-center justify-center text-[#191614] hover:border-[#C69745] hover:text-[#C69745] transition-colors"
                            aria-label="Previous testimonial"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <span className="text-xs text-[#29221D]/50 font-serif px-2">
                            0{currentIndex + 1} / 0{testimonials.length}
                        </span>
                        <button
                            onClick={handleNext}
                            className="w-10 h-10 rounded-full border border-amber-900/20 flex items-center justify-center text-[#191614] hover:border-[#C69745] hover:text-[#C69745] transition-colors"
                            aria-label="Next testimonial"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    )
}
