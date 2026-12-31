import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB, { closeDB } from './config/db.js';
import Product from './models/Product.js';
import { Coupon } from './models/EcommerceModels.js';
import Admin from './models/Admin.js';
import bcrypt from 'bcryptjs';

const __seedDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
const rootNeonEnv = path.resolve(__seedDir, '../.env.local');
if (fs.existsSync(rootNeonEnv)) {
    dotenv.config({ path: rootNeonEnv, override: false });
}

const vedikaProducts = [
    {
        legacyId: 1,
        name: 'Vedika Hair Oil',
        theme: 'hair-oil',
        headline: 'NOURISH • STRENGTHEN • SHINE',
        subheadline: 'An authentic Ayurvedic blend crafted to nourish your scalp, strengthen roots and promote healthy, shiny hair.',
        category: 'Hair Care',
        price: 499,
        image: '/images/1000078466.jpg',
        images: ['/images/1000078466.jpg'],
        badge: 'Hair Care',
        volumeText: '210 ml',
        botanicalAccent: '#A87528',
        bgGradient: 'from-[#FAF5EE] via-[#F4E5C8] to-[#EAD3A8]',
        description: 'An authentic Ayurvedic blend crafted to nourish your scalp, strengthen roots and promote healthy, shiny hair.',
        detailedDescription: 'Formulated following traditional Taila Paka Vidhi, Vedika Hair Oil infuses cold-pressed black sesame and coconut oils with sacred Bhringraj, Indian Gooseberry (Amla), and tender herb roots. It deeply penetrates the scalp epithelium, restores follicular vitality, calms mind tensions, and imparts a natural mirror-like sheen without heaviness.',
        features: [
            'NOURISHES SCALP — Restores moisture and lipid balance to hair roots',
            'STRENGTHENS ROOTS — Enriched with active Bhringraj and Amla phytonutrients',
            'PROMOTES SHINE — Smooths cuticle scales for radiant, bouncy luster',
            '100% NATURAL AYURVEDIC — Handcrafted in copper vessels with zero mineral oils'
        ],
        scrollyFeatures: [
            {
                title: 'NOURISHES SCALP',
                desc: 'Penetrates deep into dermal follicles with cold-pressed botanical lipids.',
                icon: 'leaf'
            },
            {
                title: 'STRENGTHENS ROOTS',
                desc: 'Bhringraj and Amla reinforce keratin structure against seasonal breakage.',
                icon: 'shield'
            },
            {
                title: 'PROMOTES SHINE',
                desc: 'Smooths cuticle scales to reflect natural golden luminescence.',
                icon: 'sparkles'
            },
            {
                title: '100% AYURVEDIC CARE',
                desc: 'Handcrafted according to timeless Vedic texts with no synthetic fragrance.',
                icon: 'sun'
            }
        ],
        specifications: {
            volume: '210ml / 7.1 fl oz',
            keyIngredients: 'Bhringraj, Amla, Sesame Oil, Coconut Oil, Brahmi, Jatamansi',
            hairType: 'Suitable for all hair textures and sensitive scalps',
            ritual: 'Gently warm a few pumps in palms. Massage scalp with circular motions for 10 minutes. Leave overnight or for 1 hour before bathing.',
            certifications: '100% Natural, Ayush Certified, Cruelty-Free, Made in India'
        },
        inStock: true,
        stock: 100,
        rating: 4.9,
        reviews: 42
    },
    {
        legacyId: 2,
        name: 'Vedika Kumkumadi Face Brightening Oil',
        theme: 'kumkumadi',
        headline: 'RADIANT SKIN. NATURALLY.',
        subheadline: 'Authentic Ayurvedic beauty secrets. Pure saffron, red sandalwood and precious herbs infused to restore natural luminescence.',
        category: 'Skin Care',
        price: 449,
        image: '/images/1000078467.jpg',
        images: ['/images/1000078467.jpg'],
        badge: 'Skin Care',
        volumeText: '30 ml',
        botanicalAccent: '#87322A',
        bgGradient: 'from-[#FAF4EB] via-[#F6DEC2] to-[#E9C39B]',
        description: 'Pure authentic Ayurvedic Kumkumadi Tailam infused with handpicked Kashmiri Mogra saffron, red sandalwood and 26 Vedic botanicals.',
        detailedDescription: 'Kumkumadi is lauded in classical Ayurvedic treatises as the divine nectar for youthfulness. Handcrafted with genuine Kashmiri saffron (Kumkuma), pure Chandana (sandalwood), and lotus stamens, this golden elixir clarifies blemishes, balances uneven pigmentation, and bestows a petal-soft radiant complexion.',
        features: [
            'BRIGHTENS SKIN — Enhances natural glow and dewy morning radiance',
            'EVENS SKIN TONE — Helps visibly diminish dark spots, tan, and hyperpigmentation',
            'NOURISHES DEEPLY — Infused with 26 potent Ayurvedic herbs in goat milk & sesame base',
            '100% NATURAL — Pure, authentic, chemical-free and paraben-free'
        ],
        scrollyFeatures: [
            {
                title: 'BRIGHTENS SKIN',
                desc: 'Kashmiri Mogra saffron awakens inner luminescence and restores skin clarity.',
                icon: 'sparkles'
            },
            {
                title: 'EVENS SKIN TONE',
                desc: 'Red sandalwood and licorice systematically soften stubborn dark spots.',
                icon: 'droplet'
            },
            {
                title: 'NOURISHES DEEPLY',
                desc: 'Micronized herbal actives infuse cellular hydration without clogging pores.',
                icon: 'flower'
            },
            {
                title: 'TIMELESS VEDIC SECRET',
                desc: 'Slow-simmered according to the classical Ashtanga Hridayam formulation.',
                icon: 'heart'
            }
        ],
        specifications: {
            volume: '30ml / 1.0 fl oz',
            keyIngredients: 'Kashmiri Saffron (Crocus Sativus), Red Sandalwood, Manjistha, Blue Lotus, Licorice',
            skinType: 'Normal, Dry, Combination, Dull & Pigmented Skin',
            ritual: 'After evening cleansing, warm 2-3 drops on fingertips. Gently press into face and neck with upward sculpting strokes.',
            certifications: '100% Herbal, GMP Certified, Free from Preservatives & Mineral Oils'
        },
        inStock: true,
        stock: 75,
        rating: 4.9,
        reviews: 38
    },
    {
        legacyId: 3,
        name: 'Vedika Hair Cleanser',
        theme: 'hair-cleanser',
        headline: 'CLEANSE • NOURISH • STRENGTHEN',
        subheadline: 'Truly herbal shampoo with conditioner. A powerful blend of Ayurvedic herbs that cleanses gently while nourishing roots.',
        category: 'Hair Care',
        price: 299,
        image: '/images/1000078468.jpg',
        images: ['/images/1000078468.jpg'],
        badge: 'Hair Care',
        volumeText: '200 ml',
        botanicalAccent: '#304A2D',
        bgGradient: 'from-[#F7F9F5] via-[#E8F0E4] to-[#D5E4CE]',
        description: 'Truly Herbal Shampoo with built-in herbal conditioner, formulated with fresh Amla, Reetha, Shikakai, and Bhringraj extracts.',
        detailedDescription: 'Unlike harsh surfactant cleansers that strip essential sebum, Vedika Hair Cleanser uses naturally saponifying Reetha (soapnut) and Shikakai balanced with fresh Amla juice. It clarifies excess sebum and environmental grime while the Conditioning Herbal Complex leaves tresses silky, tangle-free, and full of natural volume.',
        features: [
            'GENTLE CLEANSING — Removes dirt and buildup without stripping natural scalp lipids',
            'NOURISHES & STRENGTHENS — Amla and Bhringraj reinforce hair follicles against fall',
            'SOFT & MANAGEABLE — Herbal conditioning extracts leave hair silky and easy to style',
            'AYURVEDIC GOODNESS — Enriched with 100% herbal decoctions with zero harsh sulfates'
        ],
        scrollyFeatures: [
            {
                title: 'GENTLE CLEANSING',
                desc: 'Natural Reetha and Shikakai lather softly to remove dirt without dryness.',
                icon: 'leaf'
            },
            {
                title: 'NOURISHES & STRENGTHENS',
                desc: 'Fresh Amla infuses high concentrations of Vitamin C directly to root fibers.',
                icon: 'shield'
            },
            {
                title: 'SOFT & MANAGEABLE',
                desc: 'Conditioning herbs leave hair fluid, detangled, and naturally glossy.',
                icon: 'sparkles'
            },
            {
                title: 'SULFATE & PARABEN FREE',
                desc: '100% biodegradable formula respectful of scalp microflora and waterways.',
                icon: 'droplet'
            }
        ],
        specifications: {
            volume: '200ml / 6.7 fl oz',
            keyIngredients: 'Amla (Indian Gooseberry), Shikakai, Reetha, Bhringraj, Hibiscus, Fenugreek',
            hairType: 'Suitable for fine, dry, color-treated, or chemically treated hair',
            ritual: 'Apply to wet scalp and massage gently until a rich herbal foam forms. Work through lengths and rinse thoroughly with cool water.',
            certifications: '100% Ayurvedic, SLS/SLES Free, Paraben Free, Cruelty-Free'
        },
        inStock: true,
        stock: 120,
        rating: 4.8,
        reviews: 29
    },
    {
        legacyId: 4,
        name: 'Vedika Saffron Face Pack',
        theme: 'saffron-pack',
        headline: 'PURE & PREMIUM — NATURE\'S GIFT',
        subheadline: 'Made with 100% natural saffron, this face pack nourishes your skin, enhances natural glow and reveals a smoother you.',
        category: 'Skin Care',
        price: 299,
        image: '/images/1000078476.jpg',
        images: ['/images/1000078476.jpg'],
        badge: 'Skin Care',
        volumeText: '100 gm',
        botanicalAccent: '#72251F',
        bgGradient: 'from-[#FAF5EE] via-[#F4DECD] to-[#E5C3AB]',
        description: 'Traditional Ubtan and saffron rejuvenation pack formulated for all skin types to draw out impurities and unveil porcelain radiance.',
        detailedDescription: 'Handcrafted according to timeless bridal and festive Ayurvedic rituals, this ultra-fine powdered face pack combines wild saffron threads, sweet almond meal, sandalwood, turmeric (Haldi), and Fuller’s Earth (Multani Mitti). It purifies congested pores, buffs micro-flakiness, and revives tired, fatigued skin.',
        features: [
            '100% NATURAL & AUTHENTIC — Sourced directly from certified organic growers',
            'BRIGHTENS & ENHANCES GLOW — Restores vibrant, sunlit luminosity to dull complexions',
            'NOURISHES & REJUVENATES — Mineral-rich clay gently tightens pores and refines skin texture',
            'PURE, SAFE & CHEMICAL FREE — Free from synthetic colors, preservatives, and bleaches'
        ],
        scrollyFeatures: [
            {
                title: '100% NATURAL AYURVEDA',
                desc: 'Authentic recipe crafted with handpicked organic botanicals and zero fillers.',
                icon: 'flower'
            },
            {
                title: 'BRIGHTENS & ENHANCES GLOW',
                desc: 'Saffron threads activate dermal circulation for an immediate radiant glow.',
                icon: 'sparkles'
            },
            {
                title: 'NOURISHES & REJUVENATES',
                desc: 'Clay minerals and sandalwood cool inflammation and refine epidermal texture.',
                icon: 'sun'
            },
            {
                title: 'PURE, SAFE & VEGAN',
                desc: 'No parabens, no artificial fragrances, dermatologically tested on sensitive skin.',
                icon: 'shield'
            }
        ],
        specifications: {
            volume: '100g / 3.5 oz',
            keyIngredients: 'Kashmiri Saffron, Sandalwood, Multani Mitti, Kasturi Manjal, Almond Flour, Rose Petals',
            skinType: 'All Skin Types (sensitive skin patch-test recommended)',
            ritual: 'Mix 1 teaspoon with rose water (for oily skin) or raw milk/aloe gel (for dry skin). Apply evenly, let rest for 15 minutes, rinse gently with lukewarm water.',
            certifications: '100% Pure, Zero Fillers, Cruelty-Free, Hand-packed'
        },
        inStock: true,
        stock: 90,
        rating: 4.9,
        reviews: 31
    },
    {
        legacyId: 5,
        name: 'Vedika Aloe Vera Saffron Gel',
        theme: 'aloe-gel',
        headline: 'NOURISH • HYDRATE • GLOW',
        subheadline: 'Pure soothing aloe vera infused with saffron that soothes, calms skin, hydrates deeply, and reveals your natural glow.',
        category: 'Skin Care',
        price: 436,
        image: '/images/1000078477.jpg',
        images: ['/images/1000078477.jpg'],
        badge: 'Skin Care',
        volumeText: '110 gm',
        botanicalAccent: '#3E5732',
        bgGradient: 'from-[#F8FAF4] via-[#E8F0E2] to-[#D3DEC9]',
        description: 'Ultra-lightweight hydrating gel combining freshly harvested inner-fillet Aloe Barbadensis with golden strands of saffron.',
        detailedDescription: 'A multi-purpose soothing elixir that balances cooling Aloe Vera with warming Saffron. Delivering intense non-comedogenic hydration, it instantly calms sunburns, irritation, and blemishes while sealing in moisture. Leaves skin feeling revitalized, supple, and radiant throughout the day.',
        features: [
            'SOOTHES & CALMS SKIN — Instantly relieves irritation, redness, and environmental stress',
            'DEEP HYDRATION — Locks in water content with pure botanical polysaccharidic gel',
            'NATURAL GLOW — Saffron infusion boosts skin translucence and healthy tone',
            '100% NATURAL AYURVEDIC — Non-sticky, fast absorbing, and free from synthetic polymers'
        ],
        scrollyFeatures: [
            {
                title: 'SOOTHES & CALMS',
                desc: 'Cold-extracted aloe cools inflamed skin and pacifies Pitta dosha heat.',
                icon: 'droplet'
            },
            {
                title: 'DEEP HYDRATION',
                desc: 'Lightweight botanical water-binding matrix plumps skin without oiliness.',
                icon: 'leaf'
            },
            {
                title: 'NATURAL RADIANT GLOW',
                desc: 'Saffron bioactives restore luminous clarity and even out surface tones.',
                icon: 'sparkles'
            },
            {
                title: 'ALL-DAY HYDRATION RITUAL',
                desc: 'Multi-functional: daily moisturizer, overnight mask, or soothing after-sun care.',
                icon: 'sun'
            }
        ],
        specifications: {
            volume: '110g / 3.8 oz',
            keyIngredients: 'Pure Aloe Vera Leaf Juice, Kashmiri Saffron Extract, Vitamin E, Vegetable Glycerin',
            skinType: 'All Skin Types including acne-prone and sensitive skin',
            ritual: 'Smooth a generous dab over cleansed face, neck, or body. Use twice daily as a hydrating veil, or chill in refrigerator for an intensely cooling eye and face mask.',
            certifications: '100% Natural, Ayush Certified, Alcohol-Free, Cruelty-Free'
        },
        inStock: true,
        stock: 85,
        rating: 4.8,
        reviews: 24
    }
];

const sampleCoupons = [
    {
        code: 'VEDIKA10',
        discountType: 'percentage',
        discountValue: 10,
        minimumOrder: 499,
        maximumDiscount: 200,
        usageLimit: 1000,
        active: true,
        description: '10% off on orders above ₹499'
    },
    {
        code: 'WELCOME100',
        discountType: 'fixed',
        discountValue: 100,
        minimumOrder: 799,
        usageLimit: 500,
        active: true,
        description: 'Flat ₹100 off on orders above ₹799'
    },
    {
        code: 'AYURVEDA',
        discountType: 'percentage',
        discountValue: 15,
        minimumOrder: 999,
        maximumDiscount: 300,
        usageLimit: 200,
        active: true,
        description: '15% off on orders above ₹999'
    }
];

export const seedDatabase = async () => {
    try {
        console.log('--- Checking & Seeding Vedika Database ---');

        // Upsert products by name
        for (const prod of vedikaProducts) {
            await Product.findOneAndUpdate(
                { name: prod.name },
                { $set: prod },
                { upsert: true, new: true }
            );
        }
        console.log(`✓ Seeded ${vedikaProducts.length} Vedika products`);

        // Upsert coupons
        for (const coupon of sampleCoupons) {
            await Coupon.findOneAndUpdate(
                { code: coupon.code },
                { $set: coupon },
                { upsert: true, new: true }
            );
        }
        console.log(`✓ Seeded ${sampleCoupons.length} initial coupons`);

        // Create default admin if none exists (NEVER hardcode default passwords)
        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const adminEmail = process.env.ADMIN_EMAIL || 'pureayurvedicvedika@gmail.com';
        const adminPassword = process.env.ADMIN_PASSWORD;

        const existingAdmin = await Admin.findOne({ username: adminUsername });
        if (!existingAdmin) {
            if (!adminPassword || adminPassword.length < 12) {
                console.warn('⚠️  Skipping default admin creation: set ADMIN_PASSWORD (min 12 chars) in environment variables.');
            } else {
                const hashedPassword = await bcrypt.hash(adminPassword, 12);
                await Admin.create({
                    username: adminUsername,
                    email: adminEmail,
                    password: hashedPassword,
                    role: 'super_admin',
                    permissions: {
                        manageProducts: true,
                        manageOrders: true,
                        manageUsers: true,
                        viewAnalytics: true,
                        manageAdmins: true,
                        manageSettings: true
                    }
                });
                console.log(`✓ Default admin created: ${adminUsername}`);
            }
        } else {
            console.log(`✓ Admin user exists: ${adminUsername}`);
        }

        console.log('--- Vedika Seeding Completed Successfully ---');
    } catch (err) {
        console.error('Seeding error:', err);
    }
};

// Allow direct CLI execution: node seedProducts.js
if (process.argv[1]?.endsWith('seedProducts.js')) {
    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL environment variable is missing.');
        process.exit(1);
    }
    connectDB()
        .then(async () => {
            await seedDatabase();
            await closeDB();
            process.exit(0);
        })
        .catch((err) => {
            console.error('DB connection error during seed:', err);
            process.exit(1);
        });
}
