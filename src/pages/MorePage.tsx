import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ChevronRight,
    Download,
    FolderTree,
    Globe,
    HardDriveDownload,
    History,
    Info,
    Palette,
    RefreshCw,
    Server,
    Settings,
    Trash2,
} from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

export function MorePage() {
    const { t } = useLingui();
    const { data } = requestManager.useGetAbout();
    const { data: webuiCheck } = requestManager.useCheckForWebUIUpdate();
    const { data: serverCheck } = requestManager.useCheckForServerUpdate();
    const [clearServerCache] = requestManager.useClearServerCache();
    const [updatingLibrary, setUpdatingLibrary] = useState(false);
    const [updatingWebui, setUpdatingWebui] = useState(false);

    const about = data?.aboutServer;
    const aboutWebUI = data?.aboutWebUI;

    const primaryLinks = [
        { to: AppRoutes.history.path, label: t`History`, icon: History },
        { to: AppRoutes.sources.children.searchAll.path(), label: t`Global search`, icon: Globe },
    ];

    const managementLinks = [
        { to: `${AppRoutes.settings.path}?tab=categories`, label: t`Library & Categories`, icon: FolderTree },
        { to: `${AppRoutes.settings.path}?tab=downloads`, label: t`Downloads & Extensions`, icon: Download },
        { to: `${AppRoutes.settings.path}?tab=backup`, label: t`Backup & Restore`, icon: HardDriveDownload },
        { to: `${AppRoutes.settings.path}?tab=server`, label: t`Server & Network`, icon: Server },
        { to: AppRoutes.settings.path, label: t`Appearance & Local`, icon: Palette },
    ];

    const handleGlobalUpdate = async () => {
        if (updatingLibrary) return;
        setUpdatingLibrary(true);
        try {
            await requestManager.startGlobalUpdate().response;
            Notifications.info(t`Library update started`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setUpdatingLibrary(false);
        }
    };

    const handleClearDownloads = async () => {
        try {
            await requestManager.clearDownloads().response;
            Notifications.success(t`Cleared download queue`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    const handleClearServerCache = async () => {
        try {
            await clearServerCache({
                variables: {
                    input: { cachedPages: true, cachedThumbnails: true, downloadedThumbnails: false },
                },
            });
            Notifications.success(t`Cleared server cache`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    const handleUpdateWebUI = async () => {
        if (updatingWebui) return;
        setUpdatingWebui(true);
        try {
            await requestManager.updateWebUI().response;
            Notifications.info(t`Updating`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setUpdatingWebui(false);
        }
    };

    const webuiUpdateAvailable = Boolean(webuiCheck?.checkForWebUIUpdate?.updateAvailable);
    const serverUpdates = serverCheck?.checkForServerUpdates ?? [];

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center px-4">
                    <h1 className="text-lg font-bold tracking-tight text-fg">{t`More`}</h1>
                </div>
            </header>

            <div className="mx-auto max-w-2xl space-y-6 px-4 pt-4 pb-8">
                {/* Discovery & History */}
                <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                    {primaryLinks.map((item) => {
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

                {/* Server Management & Settings */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Settings className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Server Management`}</span>
                    </div>
                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                        {managementLinks.map((item) => {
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
                </section>

                {/* Quick Server Actions */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Server className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Server Actions`}</span>
                    </div>
                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                        <button
                            type="button"
                            onClick={handleGlobalUpdate}
                            disabled={updatingLibrary}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover disabled:opacity-50"
                        >
                            <span>{t`Update entire library`}</span>
                            <RefreshCw
                                className={`h-4 w-4 text-accent ${updatingLibrary ? 'animate-spin' : ''}`}
                            />
                        </button>
                        <button
                            type="button"
                            onClick={handleClearDownloads}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover"
                        >
                            <span>{t`Clear download queue`}</span>
                            <Trash2 className="h-4 w-4 text-muted" />
                        </button>
                        <button
                            type="button"
                            onClick={handleClearServerCache}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover"
                        >
                            <span>{t`Clear server cache`}</span>
                            <Trash2 className="h-4 w-4 text-muted" />
                        </button>
                    </div>
                </section>

                {/* Server Info & Updates */}
                {about && (
                    <div className="space-y-3 rounded-2xl border border-border/70 bg-surface p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                            <Info className="h-3.5 w-3.5 text-accent" />
                            <span>{t`Server Info`}</span>
                        </div>
                        <dl className="space-y-1.5 text-xs">
                            <div className="flex justify-between gap-2">
                                <dt className="text-muted">{t`Server`}</dt>
                                <dd className="font-medium text-fg">{about.name}</dd>
                            </div>
                            <div className="flex justify-between gap-2">
                                <dt className="text-muted">{t`Version`}</dt>
                                <dd className="font-medium text-fg">
                                    {about.version} ({about.buildType})
                                </dd>
                            </div>
                            {about.platformInfo && (
                                <div className="flex justify-between gap-2">
                                    <dt className="text-muted">{t`Platform`}</dt>
                                    <dd className="font-medium text-fg">
                                        {about.platformInfo.os.name} ({about.platformInfo.arch}) · Java{' '}
                                        {about.platformInfo.jvm.javaVersion}
                                    </dd>
                                </div>
                            )}
                            {aboutWebUI && (
                                <div className="flex justify-between gap-2">
                                    <dt className="text-muted">{t`WebUI`}</dt>
                                    <dd className="font-medium text-fg">
                                        {aboutWebUI.tag} ({aboutWebUI.channel})
                                    </dd>
                                </div>
                            )}
                            {serverUpdates.length > 0 && (
                                <div className="flex justify-between gap-2">
                                    <dt className="text-muted">{t`Check Server update`}</dt>
                                    <dd className="font-medium text-accent">
                                        {serverUpdates[0].tag}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        {webuiUpdateAvailable && (
                            <button
                                type="button"
                                onClick={handleUpdateWebUI}
                                disabled={updatingWebui}
                                className="w-full rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                            >
                                {t`Update WebUI`} ({webuiCheck?.checkForWebUIUpdate?.tag})
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
