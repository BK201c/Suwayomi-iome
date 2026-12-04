import type { ReactNode } from 'react';
import { useThemeStore } from '@/state/themeStore.ts';

interface PageHeaderProps {
    children: ReactNode;
    maxWidthClass?: string;
    innerClassName?: string;
}

/**
 * Adaptive page top navigation bar:
 * - liquid-glass: edge-to-edge top bar with progressive scroll-edge blur & floating glass pills.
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

    const headerSurfaceClass =
        uiStyle === 'liquid-glass'
            ? ''
            : uiStyle === 'classic'
              ? 'border-b border-border bg-surface/85 backdrop-blur-xl backdrop-saturate-150'
              : 'border-b border-border bg-surface';

    return (
        <header className={`sticky top-0 z-20 pt-[env(safe-area-inset-top,0px)] ${headerSurfaceClass}`}>
            {uiStyle === 'liquid-glass' && (
                <div
                    aria-hidden="true"
                    className="scroll-edge-top pointer-events-none absolute inset-x-0 top-0 -bottom-4 -z-10"
                />
            )}
            <div
                className={`mx-auto flex h-14 items-center gap-2.5 px-4 sm:px-5 ${maxWidthClass} ${innerClassName}`}
            >
                {children}
            </div>
        </header>
    );
}
