import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    CheckCircle2,
    ChevronRight,
    Compass,
    Download,
    FolderTree,
    Globe,
    HardDriveDownload,
    History,
    Info,
    LogOut,
    Palette,
    RefreshCw,
    RotateCw,
    Server,
    SlidersHorizontal,
    Trash2,
    Wrench,
} from 'lucide-react';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { PageHeader } from '@/components/layout/PageHeader.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { useThemeStore } from '@/state/themeStore.ts';
import { useLingui } from '@/i18n/index.ts';

interface SelfWebuiCheckState {
    supported: boolean | null;
    localMd5: string;
    remoteMd5: string;
    updateAvailable: boolean;
    updated: boolean;
}

interface SelfWebuiApiResponse {
    supported?: boolean;
    ok?: boolean;
    updated?: boolean;
    updating?: boolean;
    localMd5?: string;
    remoteMd5?: string;
    updateAvailable?: boolean;
    remoteError?: string;
    error?: string;
}

const shortMd5 = (hash: string) => (hash ? hash.slice(0, 8) : '-');

export function MorePage() {
    const { t } = useLingui();
    const { data } = requestManager.useGetAbout();
    const { data: downloadData } = requestManager.useGetDownloadStatus();
    const { data: webuiCheck } = requestManager.useCheckForWebUIUpdate();
    const { data: serverCheck } = requestManager.useCheckForServerUpdate();
    const [clearServerCache] = requestManager.useClearServerCache();
    const { isAuthRequired } = AuthManager.useSession();
    const uiStyle = useThemeStore((s) => s.uiStyle);

    const [updatingLibrary, setUpdatingLibrary] = useState(false);
    const [updatingWebui, setUpdatingWebui] = useState(false);
    const [clearingLocalCache, setClearingLocalCache] = useState(false);
    const [checkingSelfWebui, setCheckingSelfWebui] = useState(false);
    const [updatingSelfWebui, setUpdatingSelfWebui] = useState(false);
    const [selfWebuiState, setSelfWebuiState] = useState<SelfWebuiCheckState>({
        supported: null,
        localMd5: '',
        remoteMd5: '',
        updateAvailable: false,
        updated: false,
    });

    const about = data?.aboutServer;
    const aboutWebUI = data?.aboutWebUI;
    const downloadQueueCount = downloadData?.downloadStatus?.queue?.length ?? 0;

    const styleLabel =
        uiStyle === 'liquid-glass'
            ? t`Liquid Glass`
            : uiStyle === 'classic'
              ? t`Classic Frosted`
              : t`Minimal Solid`;

    const quickEntries = [
        {
            to: AppRoutes.sources.path,
            label: t`Browse`,
            subtitle: t`Sources & Extensions`,
            icon: Compass,
            badge: null as number | null,
        },
        {
            to: AppRoutes.sources.children.searchAll.path(),
            label: t`Global search`,
            subtitle: t`All sources`,
            icon: Globe,
            badge: null as number | null,
        },
        {
            to: AppRoutes.downloads.path,
            label: t`Downloads`,
            subtitle: t`Download queue`,
            icon: Download,
            badge: downloadQueueCount > 0 ? downloadQueueCount : null,
        },
        {
            to: AppRoutes.history.path,
            label: t`History`,
            subtitle: t`Recently read`,
            icon: History,
            badge: null as number | null,
        },
    ];

    const serverSettingLinks = [
        { to: `${AppRoutes.settings.path}?tab=categories`, label: t`Library & Categories`, icon: FolderTree },
        { to: `${AppRoutes.settings.path}?tab=downloads`, label: t`Downloads & Extensions`, icon: Download },
        { to: `${AppRoutes.settings.path}?tab=backup`, label: t`Backup & Restore`, icon: HardDriveDownload },
        { to: `${AppRoutes.settings.path}?tab=server`, label: t`Server & Network`, icon: Server },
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

    const handleClearLocalCacheAndReload = async () => {
        if (clearingLocalCache) return;
        setClearingLocalCache(true);
        try {
            await requestManager.graphQLClient.client.clearStore().catch(() => {});

            if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }

            if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((reg) => reg.unregister().catch(() => false)));
            }

            await fetch(window.location.pathname, { cache: 'reload' }).catch(() => {});

            const reloadUrl = new URL(window.location.href);
            reloadUrl.searchParams.set('_cb', String(Date.now()));
            window.location.replace(reloadUrl.toString());
        } catch {
            Notifications.error(t`Failed to update`);
            setClearingLocalCache(false);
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

    const callWebuiUpdater = async (
        path: '/_webui/check' | '/_webui/update',
        method: 'GET' | 'POST',
    ): Promise<SelfWebuiApiResponse | null> => {
        const res = await fetch(path, { method, cache: 'no-store' });
        const isJson = res.headers.get('content-type')?.includes('application/json') ?? false;
        if (!isJson) {
            setSelfWebuiState((prev) => ({ ...prev, supported: false }));
            Notifications.info(t`Container self-update unavailable`);
            return null;
        }
        const payload = (await res.json()) as SelfWebuiApiResponse;
        if (!payload.supported) {
            setSelfWebuiState((prev) => ({ ...prev, supported: false }));
            Notifications.info(t`Container self-update unavailable`);
            return null;
        }
        if (res.status === 409 || payload.updating) {
            Notifications.info(t`Update already in progress`);
            return null;
        }
        if (!res.ok) {
            Notifications.error(t`Failed to update`, payload.error ?? `HTTP ${res.status}`);
            return null;
        }
        return payload;
    };

    const handleCheckSelfWebUI = async () => {
        if (checkingSelfWebui || updatingSelfWebui) return;
        setCheckingSelfWebui(true);
        try {
            const payload = await callWebuiUpdater('/_webui/check', 'GET');
            if (!payload) return;
            const localMd5 = payload.localMd5 ?? '';
            const remoteMd5 = payload.remoteMd5 ?? '';
            const updateAvailable = Boolean(payload.updateAvailable);
            setSelfWebuiState({
                supported: true,
                localMd5,
                remoteMd5,
                updateAvailable,
                updated: false,
            });
            if (payload.remoteError) {
                Notifications.error(t`Failed to update`, payload.remoteError);
            } else if (updateAvailable) {
                Notifications.info(t`New WebUI version available`);
            } else {
                Notifications.success(t`WebUI is already up to date`);
            }
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setCheckingSelfWebui(false);
        }
    };

    const handleApplySelfWebUIUpdate = async () => {
        if (updatingSelfWebui || checkingSelfWebui) return;
        setUpdatingSelfWebui(true);
        try {
            const payload = await callWebuiUpdater('/_webui/update', 'POST');
            if (!payload) return;
            if (!payload.ok) {
                Notifications.error(t`Failed to update`, payload.error ?? t`Failed to update`);
                return;
            }
            const localMd5 = payload.localMd5 ?? '';
            const remoteMd5 = payload.remoteMd5 ?? localMd5;
            setSelfWebuiState({
                supported: true,
                localMd5,
                remoteMd5,
                updateAvailable: false,
                updated: Boolean(payload.updated),
            });
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker
                    .getRegistration()
                    .then((reg) => reg?.update())
                    .catch(() => undefined);
            }
            if (payload.updated) {
                Notifications.success(t`WebUI updated successfully`);
            } else {
                Notifications.info(t`WebUI is already up to date`);
            }
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setUpdatingSelfWebui(false);
        }
    };

    const webuiUpdateAvailable = Boolean(webuiCheck?.checkForWebUIUpdate?.updateAvailable);
    const serverUpdates = serverCheck?.checkForServerUpdates ?? [];

    return (
        <div className="min-h-dvh">
            <PageHeader maxWidthClass="max-w-2xl">
                <h1 className="text-lg font-bold tracking-tight text-fg">{t`More`}</h1>
            </PageHeader>

            <div className="mx-auto max-w-2xl space-y-6 px-4 pt-2 pb-8">
                {/* Core features & discovery (2x2 grid) */}
                <div className="grid grid-cols-2 gap-3">
                    {quickEntries.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-3.5 shadow-xs transition-transform duration-150 active:scale-[0.97]"
                            >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-accent-soft text-accent">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className="truncate text-sm font-bold text-fg">{item.label}</span>
                                        {item.badge !== null && (
                                            <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                                {item.badge}
                                            </span>
                                        )}
                                    </div>
                                    <p className="truncate text-[11px] text-muted">{item.subtitle}</p>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {/* Client / App Preferences */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Palette className="h-3.5 w-3.5 text-accent" />
                        <span>{t`App & Appearance`}</span>
                    </div>
                    <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
                        <Link
                            to={AppRoutes.settings.path}
                            className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-fg transition-colors hover:bg-surface-hover"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <Palette className="h-5 w-5 shrink-0 text-accent" />
                                <span className="truncate">{t`Appearance & Display`}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                                <span className="max-w-36 truncate text-xs text-muted">{styleLabel}</span>
                                <ChevronRight className="h-4 w-4 text-muted" />
                            </div>
                        </Link>
                    </div>
                </section>

                {/* Server Settings */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Server Management`}</span>
                    </div>
                    <div className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
                        {serverSettingLinks.map((item) => {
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

                {/* Cache & Maintenance (Library sync, queues, server & local caches together) */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Wrench className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Maintenance & Cache`}</span>
                    </div>
                    <div className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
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
                        <button
                            type="button"
                            onClick={handleClearLocalCacheAndReload}
                            disabled={clearingLocalCache}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover disabled:opacity-50"
                        >
                            <span>
                                {clearingLocalCache ? t`Clearing cache...` : t`Clear cache & force reload`}
                            </span>
                            <RotateCw
                                className={`h-4 w-4 text-muted ${clearingLocalCache ? 'animate-spin text-accent' : ''}`}
                            />
                        </button>
                    </div>
                </section>

                {/* About & Updates (Server info + WebUI update unified) */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Info className="h-3.5 w-3.5 text-accent" />
                        <span>{t`About & Updates`}</span>
                    </div>
                    <div className="space-y-4 rounded-3xl border border-border bg-surface p-4 shadow-xs">
                        {about && (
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
                                        <dd className="font-medium text-accent">{serverUpdates[0].tag}</dd>
                                    </div>
                                )}
                            </dl>
                        )}

                        {webuiUpdateAvailable && (
                            <button
                                type="button"
                                onClick={handleUpdateWebUI}
                                disabled={updatingWebui}
                                className="w-full rounded-2xl bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                            >
                                {t`Update WebUI`} ({webuiCheck?.checkForWebUIUpdate?.tag})
                            </button>
                        )}

                        <div className="space-y-3 border-t border-border/60 pt-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-fg">{t`WebUI Update`}</span>
                                {selfWebuiState.supported === true &&
                                    !selfWebuiState.updateAvailable &&
                                    !selfWebuiState.updated &&
                                    selfWebuiState.remoteMd5 && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                                            <CheckCircle2 className="h-3 w-3" />
                                            {t`Up to date`}
                                        </span>
                                    )}
                                {selfWebuiState.updateAvailable && (
                                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                                        {t`Update available`}
                                    </span>
                                )}
                            </div>

                            {selfWebuiState.supported === true && (
                                <dl className="space-y-1.5 text-xs">
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-muted">{t`Local version`}</dt>
                                        <dd className="font-mono font-medium text-fg">
                                            {shortMd5(selfWebuiState.localMd5)}
                                        </dd>
                                    </div>
                                    {selfWebuiState.remoteMd5 && (
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-muted">{t`Remote version`}</dt>
                                            <dd className="font-mono font-medium text-fg">
                                                {shortMd5(selfWebuiState.remoteMd5)}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            )}

                            {selfWebuiState.supported === false && (
                                <p className="text-xs text-muted">{t`Container self-update unavailable`}</p>
                            )}

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handleCheckSelfWebUI}
                                    disabled={checkingSelfWebui || updatingSelfWebui}
                                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:bg-surface-hover disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className={`h-3.5 w-3.5 text-accent ${checkingSelfWebui ? 'animate-spin' : ''}`}
                                    />
                                    <span>
                                        {checkingSelfWebui ? t`Checking...` : t`Check for updates`}
                                    </span>
                                </button>

                                {selfWebuiState.updateAvailable && (
                                    <button
                                        type="button"
                                        onClick={handleApplySelfWebUIUpdate}
                                        disabled={updatingSelfWebui || checkingSelfWebui}
                                        className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-xs font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50"
                                    >
                                        <Download
                                            className={`h-3.5 w-3.5 ${updatingSelfWebui ? 'animate-bounce' : ''}`}
                                        />
                                        <span>
                                            {updatingSelfWebui
                                                ? t`Downloading & updating...`
                                                : t`Download & update`}
                                        </span>
                                    </button>
                                )}

                                {selfWebuiState.updated && (
                                    <button
                                        type="button"
                                        onClick={() => window.location.reload()}
                                        className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:brightness-110"
                                    >
                                        <RotateCw className="h-3.5 w-3.5" />
                                        <span>{t`Reload page`}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Account session action */}
                {isAuthRequired && (
                    <button
                        type="button"
                        onClick={() => AuthManager.signOut()}
                        className="flex w-full items-center justify-center gap-2 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3.5 text-sm font-semibold text-rose-400 transition-colors hover:bg-rose-500/20 active:scale-[0.98]"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>{t`Sign out`}</span>
                    </button>
                )}
            </div>
        </div>
    );
}
