import React, { useState, useEffect, useRef } from 'react';

/**
 * Returns a [ref, isVisible] tuple. Attach `ref` to a DOM element and
 * `isVisible` will become true once the element enters the viewport.
 * Once visible it stays visible (one-shot by default).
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
                observer.disconnect(); // one-shot
            }
        }, { threshold: 0.1, rootMargin: '100px', ...options });

        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [isVisible, options]);

    return [ref, isVisible];
}

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    src: string;
    alt: string;
    className?: string;
}

export const LazyImage: React.FC<LazyImageProps> = ({ src, alt, className = '', ...props }) => {
    const [ref, isVisible] = useIntersectionObserver();
    const [loaded, setLoaded] = useState(false);
    const [errored, setErrored] = useState(false);

    return (
        <div ref={ref} className="relative w-full h-full">
            {/* Shimmer placeholder */}
            {(!loaded && !errored) && (
                <div className="absolute inset-0 bg-[#F5ECE0] dark:bg-gray-800 animate-pulse" />
            )}
            {isVisible && (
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
                        (e.target as HTMLImageElement).src =
                            'https://via.placeholder.com/400x400?text=Vedika+Ayurveda';
                    }}
                    {...props}
                />
            )}
        </div>
    );
};

export default LazyImage;
