import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Bell, BookOpen, Compass, Download, MoreHorizontal, Search, Settings } from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { useLingui } from '@/i18n/index.ts';

interface NavTab {
    to: string;
    labelKey: string;
    icon: React.ComponentType<{ className?: string }>;
}

const MOBILE_TABS: NavTab[] = [
    { to: AppRoutes.library.path(), labelKey: 'Library', icon: BookOpen },
    { to: AppRoutes.updates.path, labelKey: 'Updates', icon: Bell },
    { to: AppRoutes.sources.path, labelKey: 'Browse', icon: Compass },
    { to: AppRoutes.downloads.path, labelKey: 'Downloads', icon: Download },
    { to: AppRoutes.more.path, labelKey: 'More', icon: MoreHorizontal },
];

const DESKTOP_LINKS: NavTab[] = [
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
            {/* Desktop slim sidebar */}
            <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-border bg-surface/80 px-3 py-5 backdrop-blur-xl md:flex">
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
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                                        isActive
                                            ? 'bg-accent-soft text-accent'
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
            <main className="min-w-0 flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-6">
                {children}
            </main>

            {/* Mobile frosted bottom tab bar with iPhone safe area */}
            <nav
                aria-label="Mobile navigation"
                className="frosted-bar fixed inset-x-0 bottom-0 z-30 border-t border-border pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                <div className="mx-auto grid h-14 max-w-lg grid-cols-5">
                    {MOBILE_TABS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                                        isActive ? 'text-accent' : 'text-muted'
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <span
                                            className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                                                isActive ? 'bg-accent-soft text-accent' : ''
                                            }`}
                                        >
                                            <Icon className="h-4.5 w-4.5" />
                                        </span>
                                        <span className="truncate">{t(item.labelKey)}</span>
                                    </>
                                )}
                            </NavLink>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
