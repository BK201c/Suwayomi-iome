import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Compass,
    Download,
    Globe,
    Pin,
    PinOff,
    RefreshCw,
    Search,
    Trash2,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Sources } from '@/features/source/services/Sources.ts';
import { getSourceMetadata, updateSourceMetadata } from '@/features/source/services/SourceMetadata.ts';
import { updateExtension } from '@/features/extension/Extensions.utils.ts';
import { ExtensionAction } from '@/features/extension/Extensions.types.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { PageHeader } from '@/components/layout/PageHeader.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { languageCodeToName } from '@/base/utils/Languages.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

type BrowseTab = 'sources' | 'extensions';
const EXT_PAGE_SIZE = 60;

export function BrowsePage() {
    const { t } = useLingui();
    const [tab, setTab] = useState<BrowseTab>('sources');
    const [query, setQuery] = useState('');
    const [visibleExtCount, setVisibleExtCount] = useState(EXT_PAGE_SIZE);
    const [refreshingExts, setRefreshingExts] = useState(false);

    const { data: sourcesData, loading: sourcesLoading } = requestManager.useGetSourceList();
    const { data: extData, loading: extLoading, refetch: refetchExts } = requestManager.useGetExtensionList();

    const groupedSources = useMemo(() => {
        const list = sourcesData?.sources.nodes ?? [];
        const q = query.trim().toLowerCase();
        const filtered = q
            ? list.filter(
                  (s) =>
                      s.displayName.toLowerCase().includes(q) ||
                      s.lang.toLowerCase().includes(q),
              )
            : list;
        return Sources.groupByLanguage(filtered, { withPinnedGroup: true });
    }, [sourcesData, query]);

    const extensions = useMemo(() => {
        const list = extData?.extensions.nodes ?? [];
        const q = query.trim().toLowerCase();
        const filtered = q
            ? list.filter((e) => e.name.toLowerCase().includes(q) || e.lang.toLowerCase().includes(q))
            : list;
        return [...filtered].sort((a, b) => {
            if (a.hasUpdate !== b.hasUpdate) return a.hasUpdate ? -1 : 1;
            if (a.isInstalled !== b.isInstalled) return a.isInstalled ? -1 : 1;
            return a.name.localeCompare(b.name);
        });
    }, [extData, query]);

    const visibleExtensions = useMemo(
        () => extensions.slice(0, visibleExtCount),
        [extensions, visibleExtCount],
    );

    const handleRefreshExtensions = async () => {
        setRefreshingExts(true);
        try {
            await requestManager.getExtensionListFetch().response;
            await refetchExts();
            Notifications.success(t`Extension repository updated`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setRefreshingExts(false);
        }
    };

    const togglePinSource = async (
        source: NonNullable<typeof sourcesData>['sources']['nodes'][number],
    ) => {
        const currentPinned = getSourceMetadata(source).isPinned;
        try {
            await updateSourceMetadata(source, 'isPinned', !currentPinned);
        } catch (err) {
            Notifications.error(t`Failed to save changes`, getErrorMessage(err));
        }
    };

    return (
        <div className="min-h-dvh">
            <PageHeader maxWidthClass="max-w-4xl">
                <h1 className="text-lg font-bold tracking-tight text-fg">{t`Browse`}</h1>
                <div className="flex items-center gap-2">
                    <Link
                        to={AppRoutes.sources.children.searchAll.path()}
                        aria-label={t`Global search`}
                        className="liquid-glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-fg"
                    >
                        <Globe className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Global search`}</span>
                    </Link>
                    {tab === 'extensions' && (
                        <button
                            type="button"
                            onClick={handleRefreshExtensions}
                            disabled={refreshingExts}
                            aria-label={t`Refresh`}
                            className="liquid-glass-pill flex h-11 w-11 items-center justify-center rounded-full text-fg/80 hover:text-fg"
                        >
                            <RefreshCw
                                className={`h-4.5 w-4.5 ${refreshingExts ? 'animate-spin text-accent' : ''}`}
                            />
                        </button>
                    )}
                </div>
            </PageHeader>

            <div className="mx-auto max-w-4xl px-3 pt-1 sm:px-4">
                <div className="mb-3 space-y-2.5">
                    <div className="relative grid grid-cols-2 rounded-full border border-border bg-surface p-1">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-accent shadow-xs transition-transform duration-300 ease-[var(--ease-spring)]"
                            style={{
                                transform: tab === 'extensions' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
                            }}
                        />
                        {(
                            [
                                ['sources', t`Sources`],
                                ['extensions', t`Extensions`],
                            ] as const
                        ).map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setTab(id)}
                                className={`relative z-10 rounded-full py-1.5 text-xs font-semibold transition-colors duration-200 active:scale-[0.98] ${
                                    tab === id ? 'text-white' : 'text-muted hover:text-fg'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2">
                        <Search className="h-4 w-4 shrink-0 text-muted" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setVisibleExtCount(EXT_PAGE_SIZE);
                            }}
                            placeholder={tab === 'sources' ? t`Filter sources...` : t`Filter extensions...`}
                            className="w-full bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm"
                        />
                    </div>
                </div>
                {tab === 'sources' ? (
                    sourcesLoading && !sourcesData ? (
                        <LoadingPlaceholder label={t`Loading sources...`} />
                    ) : Object.keys(groupedSources).length === 0 ? (
                        <div className="flex min-h-[45dvh] flex-col items-center justify-center gap-2 text-center text-muted">
                            <Compass className="h-8 w-8 opacity-50" />
                            <p className="text-sm font-medium text-fg">{t`No sources available`}</p>
                            <p className="text-xs">{t`Install an extension in the Extensions tab first.`}</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {Object.entries(groupedSources).map(([lang, group]) => (
                                <div key={lang} className="space-y-1.5">
                                    <h2 className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">
                                        {languageCodeToName(lang)}
                                    </h2>
                                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                                        {group.map((source) => {
                                            const pinned = getSourceMetadata(source).isPinned;
                                            return (
                                                <div
                                                    key={source.id}
                                                    className="flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-hover"
                                                >
                                                    <Link
                                                        to={AppRoutes.sources.children.browse.path(source.id)}
                                                        className="flex min-w-0 flex-1 items-center gap-3"
                                                    >
                                                        <AuthenticatedImage
                                                            src={source.iconUrl}
                                                            alt={source.displayName}
                                                            compact
                                                            wrapperClassName="h-10 w-10 shrink-0 rounded-xl"
                                                        />
                                                        <div className="min-w-0">
                                                            <div className="truncate text-sm font-semibold text-fg">
                                                                {source.displayName}
                                                            </div>
                                                            <div className="text-[11px] text-muted">
                                                                {languageCodeToName(source.lang)}
                                                                {source.supportsLatest ? ` · ${t`Latest supported`}` : ''}
                                                            </div>
                                                        </div>
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => togglePinSource(source)}
                                                        aria-label={pinned ? 'Unpin source' : 'Pin source'}
                                                        className="rounded-xl p-2 text-muted hover:bg-surface-elevated hover:text-fg"
                                                    >
                                                        {pinned ? (
                                                            <PinOff className="h-4 w-4 text-accent" />
                                                        ) : (
                                                            <Pin className="h-4 w-4" />
                                                        )}
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                ) : extLoading && !extData ? (
                    <LoadingPlaceholder label={t`Loading extensions...`} />
                ) : (
                    <div className="space-y-4">
                        <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                            {visibleExtensions.map((ext) => (
                                <div
                                    key={ext.pkgName}
                                    className="flex items-center gap-3 px-3.5 py-2.5"
                                >
                                    <AuthenticatedImage
                                        src={ext.iconUrl}
                                        alt={ext.name}
                                        compact
                                        wrapperClassName="h-10 w-10 shrink-0 rounded-xl"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className="truncate text-sm font-semibold text-fg">{ext.name}</span>
                                            <span className="rounded-md bg-surface-elevated px-1.5 py-0.5 text-[10px] font-medium text-muted">
                                                v{ext.versionName}
                                            </span>
                                        </div>
                                        <div className="text-[11px] text-muted">
                                            {languageCodeToName(ext.lang)}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1">
                                        {ext.hasUpdate && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateExtension(ext.pkgName, ext.isObsolete, ExtensionAction.UPDATE)
                                                }
                                                className="rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                                            >
                                                {t`Update`}
                                            </button>
                                        )}
                                        {ext.isInstalled ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateExtension(ext.pkgName, ext.isObsolete, ExtensionAction.UNINSTALL)
                                                }
                                                aria-label={t`Uninstall`}
                                                className="rounded-xl bg-surface-elevated p-2 text-muted hover:text-rose-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateExtension(ext.pkgName, ext.isObsolete, ExtensionAction.INSTALL)
                                                }
                                                className="inline-flex items-center gap-1 rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
                                            >
                                                <Download className="h-3.5 w-3.5" />
                                                {t`Install`}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {extensions.length > visibleExtCount && (
                            <div className="flex justify-center pb-4">
                                <button
                                    type="button"
                                    onClick={() => setVisibleExtCount((c) => c + EXT_PAGE_SIZE)}
                                    className="rounded-full bg-surface-elevated px-5 py-2 text-xs font-semibold text-fg ring-1 ring-border hover:bg-surface-hover"
                                >
                                    {t`Show more`} ({visibleExtCount}/{extensions.length})
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
