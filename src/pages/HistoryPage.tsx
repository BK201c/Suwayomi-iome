import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { epochToDate, getDateString } from '@/base/utils/DateHelper.ts';
import { useLingui } from '@/i18n/index.ts';

export function HistoryPage() {
    const { t } = useLingui();
    const { data, loading } = requestManager.useGetRecentlyReadChapters(1);
    const chapters = data?.chapters.nodes ?? [];

    const groupedByDate = useMemo(() => {
        const groups = new Map<string, typeof chapters>();
        for (const ch of chapters) {
            const label = getDateString(epochToDate(Number(ch.lastReadAt)));
            const arr = groups.get(label);
            if (arr) arr.push(ch);
            else groups.set(label, [ch]);
        }
        return Array.from(groups.entries());
    }, [chapters]);

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center px-4">
                    <h1 className="text-lg font-bold tracking-tight text-fg">{t`History`}</h1>
                </div>
            </header>

            <div className="mx-auto max-w-4xl px-3 pt-3 sm:px-4">
                {loading && !chapters.length ? (
                    <LoadingPlaceholder label={t`Loading reading history...`} />
                ) : groupedByDate.length === 0 ? (
                    <div className="flex min-h-[45dvh] items-center justify-center text-sm text-muted">
                        {t`No reading history yet.`}
                    </div>
                ) : (
                    <div className="space-y-5">
                        {groupedByDate.map(([dateLabel, items]) => (
                            <section key={dateLabel} className="space-y-1.5">
                                <h2 className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">
                                    {dateLabel}
                                </h2>
                                <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                                    {items.map((ch) => (
                                        <div
                                            key={ch.id}
                                            className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-surface-hover"
                                        >
                                            <Link to={AppRoutes.manga.path(ch.mangaId)} className="shrink-0">
                                                <AuthenticatedImage
                                                    src={ch.manga?.thumbnailUrl}
                                                    alt={ch.manga?.title ?? ''}
                                                    compact
                                                    aspectClassName="h-12 w-9 rounded-lg"
                                                />
                                            </Link>
                                            <Link to={AppRoutes.manga.path(ch.mangaId)} className="min-w-0 flex-1">
                                                <div className="truncate text-sm font-semibold text-fg">
                                                    {ch.manga?.title}
                                                </div>
                                                <div className="truncate text-xs text-muted">
                                                    {ch.name} ·{' '}
                                                    {t`Page` === '第'
                                                        ? `第 ${ch.lastPageRead + 1} 页`
                                                        : `Page ${ch.lastPageRead + 1}`}
                                                </div>
                                            </Link>
                                            <Link
                                                to={AppRoutes.reader.path(ch.mangaId, ch.sourceOrder)}
                                                aria-label={t`Resume`}
                                                className="shrink-0 rounded-xl bg-accent-soft p-2.5 text-accent hover:bg-accent hover:text-white"
                                            >
                                                <Play className="h-4 w-4 fill-current" />
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
