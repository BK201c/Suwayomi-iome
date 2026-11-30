import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Trash2, X } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { DownloaderState } from '@/lib/graphql/generated/graphql-base.types.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { useLingui } from '@/i18n/index.ts';

export function DownloadsPage() {
    const { t } = useLingui();
    const { data, loading } = requestManager.useGetDownloadStatus();

    useEffect(() => {
        const sub = requestManager.downloadSubscription().subscribe();
        return () => sub.unsubscribe();
    }, []);

    const status = data?.downloadStatus;
    const isRunning = status?.state === DownloaderState.Started;
    const queue = status?.queue ?? [];

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center justify-between px-4">
                    <div className="flex items-baseline gap-2">
                        <h1 className="text-lg font-bold tracking-tight text-fg">{t`Downloads`}</h1>
                        <span className="text-xs font-medium text-muted">{queue.length}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {queue.length > 0 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        isRunning
                                            ? requestManager.stopDownloads()
                                            : requestManager.startDownloads()
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                    {isRunning ? (
                                        <>
                                            <Pause className="h-3.5 w-3.5" />
                                            {t`Pause`}
                                        </>
                                    ) : (
                                        <>
                                            <Play className="h-3.5 w-3.5" />
                                            {t`Resume`}
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => requestManager.clearDownloads()}
                                    aria-label="Clear queue"
                                    className="rounded-xl bg-surface-elevated p-2 text-muted hover:text-rose-400"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-4xl px-3 pt-3 sm:px-4">
                {loading && !status ? (
                    <LoadingPlaceholder label={t`Loading download queue...`} />
                ) : queue.length === 0 ? (
                    <div className="flex min-h-[45dvh] items-center justify-center text-sm text-muted">
                        {t`Download queue is empty.`}
                    </div>
                ) : (
                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                        {queue.map((item) => {
                            const pct = Math.round(item.progress * 100);
                            return (
                                <div key={item.chapter.id} className="flex items-center gap-3 px-3.5 py-3">
                                    <Link to={AppRoutes.manga.path(item.manga.id)} className="shrink-0">
                                        <AuthenticatedImage
                                            src={item.manga.thumbnailUrl}
                                            alt={item.manga.title}
                                            compact
                                            aspectClassName="h-12 w-9 rounded-lg"
                                        />
                                    </Link>
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-semibold text-fg">
                                                {item.manga.title}
                                            </span>
                                            <span className="shrink-0 text-[11px] font-medium text-accent">
                                                {pct}%
                                            </span>
                                        </div>
                                        <div className="truncate text-xs text-muted">{item.chapter.name}</div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                                            <div
                                                className="h-full rounded-full bg-accent transition-all duration-300"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            requestManager.removeChapterFromDownloadQueue(item.chapter.id)
                                        }
                                        aria-label="Remove from queue"
                                        className="shrink-0 rounded-xl p-2 text-muted hover:bg-surface-elevated hover:text-rose-400"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
