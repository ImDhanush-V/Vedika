import { useEffect } from 'react'

interface SEOHeadProps {
    title?: string
    description?: string
    canonicalPath?: string
    image?: string
    noIndex?: boolean
    jsonLd?: Record<string, unknown> | null
}

const SITE_URL = 'https://vedikaayurveda.in'
const DEFAULT_TITLE = 'Vedika Pure Ayurveda — Cold-Pressed Ayurvedic Hair & Skin Care'
const DEFAULT_DESC =
    'Shop Vedika Pure Ayurveda — small-batch cold-pressed Hair Oil, Kumkumadi Face Brightening Oil, Herbal Hair Cleanser, Saffron Face Pack & Aloe Vera Saffron Gel.'
const DEFAULT_IMAGE = `${SITE_URL}/images/hero.jpg`

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`)
    if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
    }
    el.setAttribute('content', content)
}

export function SEOHead({
    title = DEFAULT_TITLE,
    description = DEFAULT_DESC,
    canonicalPath = '/',
    image = DEFAULT_IMAGE,
    noIndex = false,
    jsonLd = null,
}: SEOHeadProps) {
    useEffect(() => {
        document.title = title

        const canonicalUrl = `${SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
        const resolvedImage = image.startsWith('http') ? image : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`

        upsertMeta('name', 'description', description)
        upsertMeta(
            'name',
            'robots',
            noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'
        )
        upsertMeta('property', 'og:title', title)
        upsertMeta('property', 'og:description', description)
        upsertMeta('property', 'og:url', canonicalUrl)
        upsertMeta('property', 'og:image', resolvedImage)
        upsertMeta('name', 'twitter:title', title)
        upsertMeta('name', 'twitter:description', description)
        upsertMeta('name', 'twitter:image', resolvedImage)

        let link = document.head.querySelector('link[rel="canonical"]')
        if (!link) {
            link = document.createElement('link')
            link.setAttribute('rel', 'canonical')
            document.head.appendChild(link)
        }
        link.setAttribute('href', canonicalUrl)

        const scriptId = 'vedika-dynamic-jsonld'
        document.getElementById(scriptId)?.remove()
        if (jsonLd) {
            const script = document.createElement('script')
            script.id = scriptId
            script.type = 'application/ld+json'
            script.textContent = JSON.stringify(jsonLd)
            document.head.appendChild(script)
        }

        return () => {
            document.getElementById(scriptId)?.remove()
        }
    }, [title, description, canonicalPath, image, noIndex, jsonLd])

    return null
}
