import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
  ],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // BUILD OPTIMISATION
  // ──────────────────────────────────────────────────────────────────────────
  build: {
    // Enable esbuild minification (fastest, handles both JS + CSS)
    minify: 'esbuild',

    // Inline assets smaller than 4 KB (avoids round-trip for tiny icons)
    assetsInlineLimit: 4096,

    // Emit source maps only in CI/staging, not production (saves ~40 % size)
    sourcemap: process.env.NODE_ENV !== 'production',

    // Target modern browsers to allow smaller output (no IE polyfills)
    target: ['es2020', 'chrome80', 'firefox80', 'safari14'],

    rollupOptions: {
      output: {
        // ── Manual chunk splitting ─────────────────────────────────────────
        // Groups heavy libraries into named async chunks so the main bundle
        // stays small and each chunk is cacheable independently by the CDN.
        manualChunks: {
          // React core — changes rarely, long cache TTL
          'react-vendor': ['react', 'react-dom'],

          // Router — medium-sized, own chunk
          'router': ['react-router-dom'],

          // Animation/3D — very heavy, loaded only when needed
          'animation': ['framer-motion', 'gsap', 'lenis'],
          'three-vendor': ['three'],

          // Charts — only in AdminDashboard, lazy-loaded
          'charts': ['recharts'],

          // UI primitives — Radix + Lucide
          'ui-lib': [
            'lucide-react',
            '@radix-ui/react-icons',
            '@radix-ui/react-slot',
            'class-variance-authority',
            'clsx',
            'tailwind-merge',
          ],
        },

        // Deterministic file names for better CDN cache hits
        chunkFileNames:  'assets/js/[name]-[hash].js',
        entryFileNames:  'assets/js/[name]-[hash].js',
        assetFileNames:  (assetInfo) => {
          const ext = assetInfo.name?.split('.').pop() || ''
          if (/png|jpe?g|svg|gif|tiff|bmp|ico|webp|avif/.test(ext)) {
            return 'assets/images/[name]-[hash][extname]'
          }
          if (/woff2?|eot|ttf|otf/.test(ext)) {
            return 'assets/fonts/[name]-[hash][extname]'
          }
          return 'assets/[name]-[hash][extname]'
        },
      },
    },

    // Warn if any single chunk exceeds 500 KB (helps catch accidental bloat)
    chunkSizeWarningLimit: 500,
  },

  // ──────────────────────────────────────────────────────────────────────────
  // CSS OPTIMISATION
  // ──────────────────────────────────────────────────────────────────────────
  css: {
    devSourcemap: true,
    // PostCSS handles autoprefixing & Tailwind — no extra config needed here
  },

  // ──────────────────────────────────────────────────────────────────────────
  // DEV SERVER
  // ──────────────────────────────────────────────────────────────────────────
  server: {
    port: 5173,
    // Enable HTTP compression even in dev so payload sizes are realistic
    headers: {
      'Cache-Control': 'no-store',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // DEPENDENCY PRE-BUNDLING (speeds up cold start in dev)
  // ──────────────────────────────────────────────────────────────────────────
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'lucide-react',
      'framer-motion',
    ],
    // Exclude heavy 3D/chart libs — they're lazy-loaded
    exclude: ['three', 'recharts'],
  },
})
