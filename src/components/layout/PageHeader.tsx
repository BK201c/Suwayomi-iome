import { useEffect, useState, type ReactNode } from 'react';
import { useThemeStore } from '@/state/themeStore.ts';

interface PageHeaderProps {
    children: ReactNode;
    maxWidthClass?: string;
    innerClassName?: string;
}

/**
 * Adaptive page top navigation bar:
 * - liquid-glass: edge-to-edge top bar whose progressive scroll-edge blur fades in on scroll.
 * - classic: docked translucent frosted bar with bottom hairline border.
 * - solid: crisp opaque docked bar without backdrop blur.
 * Safe-area top padding stays on the outer <header> so the inner h-14 row never clips.
 */
export function PageHeader({
    children,
    maxWidthClass = 'max-w-5xl',
    innerClassName = 'justify-between',
}: PageHeaderProps) {
    const uiStyle = useThemeStore((s) => s.uiStyle);
    const [scrolled, setScrolled] = useState(
        () => typeof window !== 'undefined' && window.scrollY > 8,
    );

    useEffect(() => {
        if (typeof window === 'undefined') return;
        let raf: number | null = null;
        const sync = () => setScrolled(window.scrollY > 8);
        sync();
        const onScroll = () => {
            if (raf !== null) return;
            raf = window.requestAnimationFrame(() => {
                raf = null;
                sync();
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (raf !== null) window.cancelAnimationFrame(raf);
        };
    }, []);

    const headerSurfaceClass =
        uiStyle === 'liquid-glass'
            ? ''
            : uiStyle === 'classic'
              ? `border-b border-border bg-surface/85 backdrop-blur-xl backdrop-saturate-150 transition-shadow duration-200 ${scrolled ? 'shadow-xs' : ''}`
              : `border-b border-border bg-surface transition-shadow duration-200 ${scrolled ? 'shadow-xs' : ''}`;

    return (
        <header
            className={`sticky top-0 z-20 pt-[calc(env(safe-area-inset-top,0px)+min(env(safe-area-inset-top,0px),1.25rem))] ${headerSurfaceClass}`}
        >
            {uiStyle === 'liquid-glass' && (
                <div
                    aria-hidden="true"
                    className={`scroll-edge-top pointer-events-none absolute inset-x-0 top-0 -bottom-4 -z-10 transition-opacity duration-250 ease-out ${
                        scrolled ? 'opacity-100' : 'opacity-0'
                    }`}
                />
            )}
            <div
                className={`relative z-10 mx-auto flex h-14 items-center gap-2.5 px-4 sm:px-5 ${maxWidthClass} ${innerClassName}`}
            >
                {children}
            </div>
        </header>
    );
}
