import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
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

export function AppShell({ children }: { children: ReactNode }) {
    const { t } = useLingui();
    const uiStyle = useThemeStore((s) => s.uiStyle);
    const isLiquidGlass = uiStyle === 'liquid-glass';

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
                                    `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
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
                    <div className="liquid-glass pointer-events-auto mx-auto grid h-14 max-w-[23rem] grid-cols-4 items-center gap-1 rounded-full p-1">
                        {MOBILE_TABS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === AppRoutes.root.path}
                                    className={({ isActive }) =>
                                        `flex h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all duration-150 active:scale-95 ${
                                            isActive
                                                ? 'liquid-glass-active text-accent'
                                                : 'text-fg/70 hover:text-fg'
                                        }`
                                    }
                                >
                                    <Icon className="h-4.5 w-4.5" />
                                    <span className="truncate">{t(item.labelKey)}</span>
                                </NavLink>
                            );
                        })}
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
                    <div className="mx-auto grid h-14 max-w-lg grid-cols-4 items-center gap-1 px-2">
                        {MOBILE_TABS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === AppRoutes.root.path}
                                    className={({ isActive }) =>
                                        `flex h-11 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold transition-all active:scale-95 ${
                                            isActive
                                                ? 'bg-accent-soft text-accent'
                                                : 'text-muted hover:text-fg'
                                        }`
                                    }
                                >
                                    <Icon className="h-4.5 w-4.5" />
                                    <span className="truncate">{t(item.labelKey)}</span>
                                </NavLink>
                            );
                        })}
                    </div>
                </nav>
            )}
        </div>
    );
}
