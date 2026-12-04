import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { Bell, BookOpen, Compass, Download, Home, MoreHorizontal, Search, Settings } from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { useLingui } from '@/i18n/index.ts';
import { useThemeStore } from '@/state/themeStore.ts';

interface NavTab {
    to: string;
    labelKey: string;
    icon: React.ComponentType<{ className?: string }>;
}

const MOBILE_TABS: NavTab[] = [
    { to: AppRoutes.root.path, labelKey: 'Home', icon: Home },
    { to: AppRoutes.library.path(), labelKey: 'Library', icon: BookOpen },
    { to: AppRoutes.updates.path, labelKey: 'Updates', icon: Bell },
    { to: AppRoutes.more.path, labelKey: 'More', icon: MoreHorizontal },
];

const DESKTOP_LINKS: NavTab[] = [
    { to: AppRoutes.root.path, labelKey: 'Home', icon: Home },
    { to: AppRoutes.library.path(), labelKey: 'Library', icon: BookOpen },
    { to: AppRoutes.updates.path, labelKey: 'Updates', icon: Bell },
    { to: AppRoutes.sources.path, labelKey: 'Browse', icon: Compass },
    { to: AppRoutes.sources.children.searchAll.path(), labelKey: 'Global search', icon: Search },
    { to: AppRoutes.downloads.path, labelKey: 'Downloads', icon: Download },
    { to: AppRoutes.more.path, labelKey: 'More', icon: MoreHorizontal },
    { to: AppRoutes.settings.path, labelKey: 'Settings', icon: Settings },
];

/**
 * Mirrors iOS 26 `tabBarMinimizeBehavior(.onScrollDown)`:
 * condenses the floating Liquid Glass dock on downward scroll and springs back on upward scroll.
 */
function useScrollMinimize(enabled: boolean, routeKey: string): [boolean, () => void] {
    const [minimized, setMinimized] = useState(false);
    const lastYRef = useRef(0);
    const rafRef = useRef<number | null>(null);

    useEffect(() => {
        setMinimized(false);
        lastYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    }, [enabled, routeKey]);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') {
            setMinimized(false);
            return;
        }

        lastYRef.current = window.scrollY;

        const onScroll = () => {
            if (rafRef.current !== null) return;
            rafRef.current = window.requestAnimationFrame(() => {
                rafRef.current = null;
                const y = window.scrollY;
                const delta = y - lastYRef.current;
                lastYRef.current = y;

                const nearTop = y <= 32;
                const nearBottom =
                    window.innerHeight + y >= document.documentElement.scrollHeight - 40;

                if (nearTop || nearBottom) {
                    setMinimized(false);
                } else if (delta > 10 && y > 72) {
                    setMinimized(true);
                } else if (delta < -6) {
                    setMinimized(false);
                }
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };
    }, [enabled]);

    return [minimized, () => setMinimized(false)];
}

export function AppShell({ children }: { children: ReactNode }) {
    const { t } = useLingui();
    const location = useLocation();
    const uiStyle = useThemeStore((s) => s.uiStyle);
    const isLiquidGlass = uiStyle === 'liquid-glass';

    const [dockMinimized, expandDock] = useScrollMinimize(isLiquidGlass, location.pathname);

    const activeTabIndex = useMemo(
        () =>
            MOBILE_TABS.findIndex((item) =>
                Boolean(
                    matchPath(
                        { path: item.to, end: item.to === AppRoutes.root.path },
                        location.pathname,
                    ),
                ),
            ),
        [location.pathname],
    );

    // Trigger subtle Liquid Glass surface-tension swell when the active lens slides between tabs
    const prevTabRef = useRef(activeTabIndex);
    const [isSliding, setIsSliding] = useState(false);
    useEffect(() => {
        if (prevTabRef.current !== activeTabIndex && prevTabRef.current >= 0 && activeTabIndex >= 0) {
            setIsSliding(true);
            const timer = window.setTimeout(() => setIsSliding(false), 200);
            prevTabRef.current = activeTabIndex;
            return () => window.clearTimeout(timer);
        }
        prevTabRef.current = activeTabIndex;
    }, [activeTabIndex]);

    const sidebarClass =
        uiStyle === 'solid'
            ? 'border-r border-border bg-surface'
            : 'border-r border-border bg-surface/85 backdrop-blur-2xl backdrop-saturate-150';

    return (
        <div className="flex min-h-dvh bg-bg text-fg">
            {/* Desktop sidebar */}
            <aside className={`sticky top-0 hidden h-dvh w-56 shrink-0 flex-col px-3 py-5 md:flex ${sidebarClass}`}>
                <div className="mb-6 flex items-center gap-2.5 px-3">
                    <img
                        src="./favicon.svg"
                        alt="Suwayomi iome"
                        className="h-8 w-8 shrink-0 rounded-xl shadow-sm"
                    />
                    <div className="min-w-0">
                        <div className="truncate text-sm font-bold tracking-tight text-fg">Suwayomi</div>
                        <div className="text-[11px] text-muted">iome UI</div>
                    </div>
                </div>

                <nav className="flex flex-1 flex-col gap-1" aria-label="Main navigation">
                    {DESKTOP_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === AppRoutes.root.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
                                        isActive
                                            ? 'liquid-glass-active border border-border/60 text-accent'
                                            : 'text-muted hover:bg-surface-hover hover:text-fg'
                                    }`
                                }
                            >
                                <Icon className="h-4.5 w-4.5 shrink-0" />
                                <span className="truncate">{t(item.labelKey)}</span>
                            </NavLink>
                        );
                    })}
                </nav>
            </aside>

            {/* Main content area — scrolls in normal window document flow for instant iOS Safari swipe-back */}
            <main className="min-w-0 flex-1 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-6">
                {children}
            </main>

            {/* Mobile navigation: floating Liquid Glass capsule dock or full-width docked bar */}
            {isLiquidGlass ? (
                <nav
                    aria-label="Mobile navigation"
                    className="pointer-events-none fixed inset-x-0 bottom-[max(0.625rem,calc(env(safe-area-inset-bottom,0px)*0.6))] z-30 px-4 md:hidden"
                >
                    <div
                        onPointerDown={expandDock}
                        className={`liquid-glass pointer-events-auto mx-auto rounded-full p-1 transition-[max-width,height,transform] duration-350 ease-[var(--ease-spring-snappy)] ${
                            dockMinimized
                                ? 'h-11 max-w-[14.5rem] translate-y-1'
                                : 'h-14 max-w-[23rem] translate-y-0'
                        }`}
                    >
                        <div className="relative grid h-full w-full grid-cols-4 items-center">
                            {activeTabIndex >= 0 && (
                                <div
                                    aria-hidden="true"
                                    className={`liquid-glass-active pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-full transition-[transform,scale] duration-380 ease-[var(--ease-spring)] ${
                                        isSliding ? 'scale-[1.06]' : 'scale-100'
                                    }`}
                                    style={{
                                        transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
                                    }}
                                />
                            )}

                            {MOBILE_TABS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.to === AppRoutes.root.path}
                                        className={({ isActive }) =>
                                            `relative z-10 flex h-full flex-col items-center justify-center rounded-full text-[10px] font-semibold transition-transform duration-150 ease-[var(--ease-spring-snappy)] active:scale-92 ${
                                                isActive ? 'text-accent' : 'text-fg/72 hover:text-fg'
                                            }`
                                        }
                                    >
                                        {({ isActive }) => (
                                            <>
                                                <Icon
                                                    className={`h-4.5 w-4.5 shrink-0 transition-transform duration-300 ease-[var(--ease-spring)] ${
                                                        isActive ? 'scale-110' : 'scale-100'
                                                    }`}
                                                />
                                                <span
                                                    className={`truncate transition-all duration-200 ${
                                                        dockMinimized
                                                            ? 'mt-0 max-h-0 opacity-0'
                                                            : 'mt-0.5 max-h-4 opacity-100'
                                                    }`}
                                                >
                                                    {t(item.labelKey)}
                                                </span>
                                            </>
                                        )}
                                    </NavLink>
                                );
                            })}
                        </div>
                    </div>
                </nav>
            ) : (
                <nav
                    aria-label="Mobile navigation"
                    className={`fixed inset-x-0 bottom-0 z-30 border-t border-border pb-[env(safe-area-inset-bottom,0px)] md:hidden ${
                        uiStyle === 'classic'
                            ? 'bg-surface/85 backdrop-blur-xl backdrop-saturate-150'
                            : 'bg-surface'
                    }`}
                >
                    <div className="mx-auto flex h-14 max-w-lg items-center px-2">
                        <div className="relative grid h-11 w-full grid-cols-4 items-center">
                            {activeTabIndex >= 0 && (
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-2xl bg-accent-soft transition-transform duration-320 ease-[var(--ease-spring)]"
                                    style={{
                                        transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
                                    }}
                                />
                            )}
                            {MOBILE_TABS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.to === AppRoutes.root.path}
                                        className={({ isActive }) =>
                                            `relative z-10 flex h-full flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold transition-all duration-150 active:scale-95 ${
                                                isActive ? 'text-accent' : 'text-muted hover:text-fg'
                                            }`
                                        }
                                    >
                                        <Icon className="h-4.5 w-4.5" />
                                        <span className="truncate">{t(item.labelKey)}</span>
                                    </NavLink>
                                );
                            })}
                        </div>
                    </div>
                </nav>
            )}
        </div>
    );
}
