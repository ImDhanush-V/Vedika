import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, ShoppingBag, ArrowLeft, Compass } from 'lucide-react'
import { Button } from '@/components/ui/button'

const NotFound = () => {
    const navigate = useNavigate()

    return (
        <div className="min-h-screen bg-[#FAF5EE] dark:bg-[#12100E] text-[#191614] dark:text-[#FAF5EE] flex items-center justify-center px-4 py-16 relative overflow-hidden">
            {/* Subtle botanical radial glow */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        'radial-gradient(circle at 50% 25%, rgba(198,151,69,0.16) 0%, rgba(135,50,42,0.04) 35%, transparent 65%)',
                }}
            />

            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-full max-w-xl text-center"
            >
                <picture className="mx-auto mb-6 block w-fit">
                    <source srcSet="/images/vedika-logo-dark.webp" type="image/webp" />
                    <img
                        src="/images/vedika-logo-dark.jpg"
                        alt="VEDIKA Ayurveda"
                        className="h-16 w-16 rounded-full object-cover ring-2 ring-[#C69745]/60 shadow-lg"
                    />
                </picture>

                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9A6E26] dark:text-[#E2BE74] mb-2">
                    Page Not Found
                </p>

                <h1
                    className="text-7xl sm:text-9xl font-semibold text-[#87322A] dark:text-[#E2BE74] leading-none mb-4"
                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                >
                    404
                </h1>

                <h2
                    className="text-2xl sm:text-4xl font-semibold text-[#191614] dark:text-white mb-3"
                    style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                >
                    This page seems to have wandered off.
                </h2>
                <p className="text-sm sm:text-base text-[#5C4E42] dark:text-white/65 max-w-md mx-auto mb-8">
                    Let&rsquo;s get you back to our Ayurvedic skincare and hair care collection.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center mb-10">
                    <Button
                        onClick={() => navigate('/collections')}
                        className="min-h-[48px] px-7 bg-[#87322A] hover:bg-[#72251F] text-white rounded-xl text-sm font-semibold shadow-md"
                    >
                        <Compass className="w-4 h-4 mr-2" />
                        Browse Shop
                    </Button>
                    <Button
                        onClick={() => navigate('/')}
                        variant="outline"
                        className="min-h-[48px] px-7 border-[#E5D5B9] dark:border-gray-700 hover:bg-[#F3EAD9] dark:hover:bg-white/5 rounded-xl text-sm font-semibold"
                    >
                        <Home className="w-4 h-4 mr-2" />
                        Back to Home
                    </Button>
                    <Button
                        onClick={() => navigate(-1)}
                        variant="ghost"
                        className="min-h-[48px] px-5 text-[#5C4E42] dark:text-white/70 hover:text-[#87322A] rounded-xl text-sm"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Go Back
                    </Button>
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/cart')}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#87322A] dark:text-[#E2BE74] hover:underline"
                >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Go to My Bag
                </button>
            </motion.div>
        </div>
    )
}

export default NotFound
