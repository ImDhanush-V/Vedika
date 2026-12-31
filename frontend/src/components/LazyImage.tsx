import React, { useState, useEffect, useRef } from 'react';

/**
 * Returns a [ref, isVisible] tuple. Attach `ref` to a DOM element and
 * `isVisible` will become true once the element enters the viewport.
 */
export function useIntersectionObserver(
    options?: IntersectionObserverInit,
): [React.RefObject<HTMLDivElement | null>, boolean] {
    const ref = useRef<HTMLDivElement | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (!ref.current || isVisible) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        }, { threshold: 0.1, rootMargin: '120px', ...options });

        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [isVisible, options]);

    return [ref, isVisible];
}

const getWebpCandidate = (src: string): string | null => {
    if (!src || !src.startsWith('/images/')) return null;
    if (!/\.(jpe?g|png)$/i.test(src)) return null;
    return src.replace(/\.(jpe?g|png)$/i, '.webp');
};

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    src: string;
    alt: string;
    className?: string;
    aspectClass?: string;
}

export const LazyImage: React.FC<LazyImageProps> = ({
    src,
    alt,
    className = '',
    aspectClass = '',
    ...props
}) => {
    const [ref, isVisible] = useIntersectionObserver();
    const [loaded, setLoaded] = useState(false);
    const [errored, setErrored] = useState(false);
    const webpSrc = getWebpCandidate(src);

    return (
        <div ref={ref} className={`relative w-full h-full overflow-hidden ${aspectClass}`}>
            {!loaded && !errored && (
                <div className="absolute inset-0 bg-[#F5ECE0] dark:bg-gray-800 animate-pulse" aria-hidden="true" />
            )}
            {isVisible && (
                <picture>
                    {webpSrc && !errored && <source srcSet={webpSrc} type="image/webp" />}
                    <img
                        src={src}
                        alt={alt}
                        loading="lazy"
                        decoding="async"
                        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
                        onLoad={() => setLoaded(true)}
                        onError={(e) => {
                            setErrored(true);
                            setLoaded(true);
                            (e.target as HTMLImageElement).src = '/images/vedika-logo-dark.jpg';
                        }}
                        {...props}
                    />
                </picture>
            )}
        </div>
    );
};

export default LazyImage;
