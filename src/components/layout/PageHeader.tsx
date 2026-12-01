import type { ReactNode } from 'react';

interface PageHeaderProps {
    children: ReactNode;
    maxWidthClass?: string;
    innerClassName?: string;
}

/**
 * Floating iOS Liquid Glass top bar built purely with Tailwind utilities.
 * Safe-area top padding stays on the outer <header> so the inner h-13 capsule never clips.
 */
export function PageHeader({
    children,
    maxWidthClass = 'max-w-5xl',
    innerClassName = 'justify-between',
}: PageHeaderProps) {
    return (
        <header className="pointer-events-none sticky top-0 z-20 bg-gradient-to-b from-bg/90 via-bg/50 to-transparent px-3 pt-[calc(0.5rem+env(safe-area-inset-top,0px)+min(env(safe-area-inset-top,0px),0.25rem))] pb-2 sm:px-4">
            <div
                className={`pointer-events-auto mx-auto flex h-13 items-center gap-2 rounded-[26px] border border-border bg-surface/80 px-3.5 shadow-lg backdrop-blur-2xl backdrop-saturate-150 ${maxWidthClass} ${innerClassName}`}
            >
                {children}
            </div>
        </header>
    );
}
