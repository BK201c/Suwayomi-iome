import { Link } from 'react-router-dom';
import { ChevronRight, Globe, History, Info, Settings } from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { useLingui } from '@/i18n/index.ts';

export function MorePage() {
    const { t } = useLingui();
    const { data } = requestManager.useGetAbout();
    const about = data?.aboutServer;

    const links = [
        { to: AppRoutes.history.path, label: t`History`, icon: History },
        { to: AppRoutes.sources.children.searchAll.path(), label: t`Global search`, icon: Globe },
        { to: AppRoutes.settings.path, label: t`Settings`, icon: Settings },
    ];

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center px-4">
                    <h1 className="text-lg font-bold tracking-tight text-fg">{t`More`}</h1>
                </div>
            </header>

            <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
                <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                    {links.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className="flex items-center justify-between px-4 py-3.5 text-sm font-medium text-fg transition-colors hover:bg-surface-hover"
                            >
                                <div className="flex items-center gap-3">
                                    <Icon className="h-5 w-5 text-accent" />
                                    <span>{item.label}</span>
                                </div>
                                <ChevronRight className="h-4 w-4 text-muted" />
                            </Link>
                        );
                    })}
                </div>

                {about && (
                    <div className="rounded-2xl border border-border/70 bg-surface p-4">
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                            <Info className="h-3.5 w-3.5 text-accent" />
                            <span>{t`Server Info`}</span>
                        </div>
                        <dl className="space-y-1 text-xs">
                            <div className="flex justify-between">
                                <dt className="text-muted">{t`Server`}</dt>
                                <dd className="font-medium text-fg">{about.name}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-muted">{t`Version`}</dt>
                                <dd className="font-medium text-fg">
                                    {about.version} ({about.buildType})
                                </dd>
                            </div>
                        </dl>
                    </div>
                )}
            </div>
        </div>
    );
}
