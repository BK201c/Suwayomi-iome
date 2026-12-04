import type { ReactNode } from 'react';

interface PageHeaderProps {
    children: ReactNode;
    maxWidthClass?: string;
    innerClassName?: string;
}

/**
 * Edge-to-edge iOS Liquid Glass navigation bar with a progressive top scroll-edge blur.
 * Safe-area top padding stays on the outer <header> so the inner h-14 row never clips.
 * Individual action controls inside use `.liquid-glass-pill` to float over scrolling content.
 */
export function PageHeader({
    children,
    maxWidthClass = 'max-w-5xl',
    innerClassName = 'justify-between',
}: PageHeaderProps) {
    return (
        <header className="sticky top-0 z-20 pt-[env(safe-area-inset-top,0px)]">
            <div
                aria-hidden="true"
                className="scroll-edge-top pointer-events-none absolute inset-x-0 top-0 -bottom-4 -z-10"
            />
            <div
                className={`mx-auto flex h-14 items-center gap-2.5 px-4 sm:px-5 ${maxWidthClass} ${innerClassName}`}
            >
                {children}
            </div>
        </header>
    );
}
