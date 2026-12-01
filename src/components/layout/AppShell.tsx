import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Bell, BookOpen, Compass, Download, Home, MoreHorizontal, Search, Settings } from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { useLingui } from '@/i18n/index.ts';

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

    return (
        <div className="flex min-h-dvh bg-bg text-fg">
            {/* Desktop slim Liquid Glass sidebar */}
            <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-border bg-surface/80 px-3 py-5 backdrop-blur-2xl backdrop-saturate-150 md:flex">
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
                                            ? 'border border-border bg-accent-soft text-accent shadow-xs'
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
            <main className="min-w-0 flex-1 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] md:pb-6">
                {children}
            </main>

            {/* Mobile floating Liquid Glass capsule dock with iPhone safe area */}
            <nav
                aria-label="Mobile navigation"
                className="pointer-events-none fixed inset-x-0 bottom-[calc(0.55rem+env(safe-area-inset-bottom,0px))] z-30 px-3 md:hidden"
            >
                <div className="pointer-events-auto mx-auto grid h-15 max-w-md grid-cols-4 items-center gap-1 rounded-[28px] border border-border bg-surface/80 px-1.5 shadow-xl backdrop-blur-2xl backdrop-saturate-150">
                    {MOBILE_TABS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === AppRoutes.root.path}
                                className={({ isActive }) =>
                                    `flex h-12 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[10px] font-semibold transition-all active:scale-95 ${
                                        isActive
                                            ? 'bg-accent-soft text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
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
        </div>
    );
}
