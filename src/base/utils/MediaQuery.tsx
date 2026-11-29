import type { CSSProperties } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useResizeObserver } from '@/base/hooks/useResizeObserver.tsx';
import { ThemeMode } from '@/features/theme/AppTheme.types.ts';

type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

const BREAKPOINT_PX: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number> = {
    xs: 0,
    sm: 600,
    md: 900,
    lg: 1200,
    xl: 1536,
};

function useNativeMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState<boolean>(() =>
        typeof window !== 'undefined' && 'matchMedia' in window ? window.matchMedia(query).matches : false,
    );

    useEffect(() => {
        if (typeof window === 'undefined' || !('matchMedia' in window)) return;
        const mql = window.matchMedia(query);
        setMatches(mql.matches);
        const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, [query]);

    return matches;
}

export class MediaQuery {
    static readonly MOBILE_WIDTH: Breakpoint = 'sm';

    static readonly TABLET_WIDTH: Breakpoint = 1025;

    static isTouchDevice(): boolean {
        return typeof window !== 'undefined' && window.matchMedia('not (pointer: fine)').matches;
    }

    static useIsTouchDevice(): boolean {
        return useNativeMediaQuery('not (pointer: fine)');
    }

    static useIsBelowWidth(breakpoint: Breakpoint): boolean {
        const px = typeof breakpoint === 'number' ? breakpoint : BREAKPOINT_PX[breakpoint];
        return useNativeMediaQuery(`(max-width: ${Math.max(0, px - 0.05)}px)`);
    }

    static useIsMobileWidth(): boolean {
        return this.useIsBelowWidth(this.MOBILE_WIDTH);
    }

    static useIsTabletWidth(): boolean {
        return this.useIsBelowWidth(this.TABLET_WIDTH);
    }

    static useIsDesktopWidth(): boolean {
        return !MediaQuery.useIsBelowWidth(this.TABLET_WIDTH);
    }

    private static getScrollbarSize(type: 'X' | 'Y'): number {
        const outer = document.createElement('div');
        outer.style.position = 'absolute';
        outer.style.top = '-9999px';
        outer.style.visibility = 'hidden';
        outer.style.overflow = 'scroll';
        document.body.appendChild(outer);

        const inner = document.createElement('div');
        inner.style.width = '100%';
        inner.style.height = '100%';
        outer.appendChild(inner);

        const y = outer.offsetWidth - inner.offsetWidth;
        const x = outer.offsetHeight - inner.offsetHeight;

        document.body.removeChild(outer);

        return type === 'X' ? x : y;
    }

    static useGetScrollbarSize(type: 'X' | 'Y', element: HTMLElement | null = document.documentElement): number {
        const [scrollbarSize, setScrollbarSize] = useState(0);

        useResizeObserver(
            element,
            useCallback(() => {
                if (!element) return;
                const hasYScrollbar = !!(element.scrollHeight - element.clientHeight);
                const hasXScrollbar = !!(element.scrollWidth - element.clientWidth);

                const hasScrollbar = (type === 'X' && hasXScrollbar) || (type === 'Y' && hasYScrollbar);
                if (hasScrollbar) {
                    setScrollbarSize(this.getScrollbarSize(type));
                    return;
                }

                setScrollbarSize(0);
            }, [element, type]),
        );

        return scrollbarSize;
    }

    static getSystemThemeMode(): Exclude<ThemeMode, 'system'> {
        const prefersDarkMode =
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches;
        return prefersDarkMode ? ThemeMode.DARK : ThemeMode.LIGHT;
    }

    static getThemeMode(themeMode: ThemeMode): Exclude<ThemeMode, 'system'> {
        if (themeMode === ThemeMode.SYSTEM) {
            return this.getSystemThemeMode();
        }
        return themeMode;
    }

    static listenToSystemThemeChange(onChange: (themeMode: Exclude<ThemeMode, 'system'>) => void): () => void {
        const handleSystemThemeModeChange = (e: MediaQueryListEvent) => {
            onChange(e.matches ? ThemeMode.DARK : ThemeMode.LIGHT);
        };

        const matchSystemThemeMode = window.matchMedia('(prefers-color-scheme: dark)');
        matchSystemThemeMode.addEventListener('change', handleSystemThemeModeChange);
        return () => matchSystemThemeMode.removeEventListener('change', handleSystemThemeModeChange);
    }

    static usePreventMobileContextMenu() {
        const isTouchDevice = MediaQuery.useIsTouchDevice();
        return useCallback(
            (e: React.MouseEvent<any, MouseEvent>) => {
                if (isTouchDevice) {
                    e.preventDefault();
                }
            },
            [isTouchDevice],
        );
    }

    static preventMobileContextMenuSx(): CSSProperties {
        return {
            userSelect: 'none',
            WebkitTouchCallout: 'none',
        };
    }
}
