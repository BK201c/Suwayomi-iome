import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    BookOpen,
    ChevronRight,
    Clock,
    Heart,
    Play,
    RefreshCw,
    Search,
    Sparkles,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_MANGAS_LIBRARY } from '@/lib/graphql/manga/MangaQuery.ts';
import type {
    GetMangasLibraryQuery,
    GetMangasLibraryQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { MangaOrderBy, SortOrder } from '@/lib/graphql/generated/graphql-base.types.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { PageHeader } from '@/components/layout/PageHeader.tsx';
import { useAuthenticatedImage } from '@/hooks/useAuthenticatedImage.ts';
import { MangaCoverCard } from '@/components/manga/MangaCoverCard.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { epochToDate, getDateString } from '@/base/utils/DateHelper.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

function SectionHeader({
    icon: Icon,
    title,
    to,
    actionLabel,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    to: string;
    actionLabel: string;
}) {
    return (
        <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface-elevated/85 text-accent backdrop-blur-md">
                    <Icon className="h-3.5 w-3.5" />
                </span>
                <h2 className="text-sm font-bold tracking-tight text-fg sm:text-base">{title}</h2>
            </div>
            <Link
                to={to}
                className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:bg-surface-hover hover:text-fg"
            >
                <span>{actionLabel}</span>
                <ChevronRight className="h-3.5 w-3.5" />
            </Link>
        </div>
    );
}

export function HomePage() {
    const { t } = useLingui();
    const [updating, setUpdating] = useState(false);

    const { data: historyData, loading: historyLoading } = requestManager.useGetRecentlyReadChapters(1);
    const { data: favData, loading: favLoading } = requestManager.useGetMangas<
        GetMangasLibraryQuery,
        GetMangasLibraryQueryVariables
    >(GET_MANGAS_LIBRARY, {
        condition: { inLibrary: true },
        order: [{ by: MangaOrderBy.InLibraryAt, byType: SortOrder.Desc }],
        first: 18,
    });
    const { data: updatesData, loading: updatesLoading } = requestManager.useGetRecentlyUpdatedChapters(1);

    // Deduplicate recent reading history by manga so each series shows its latest read chapter
    const recentItems = useMemo(() => {
        const nodes = historyData?.chapters.nodes ?? [];
        const seen = new Set<number>();
        const list: typeof nodes = [];
        for (const ch of nodes) {
            if (!seen.has(ch.mangaId)) {
                seen.add(ch.mangaId);
                list.push(ch);
                if (list.length >= 12) break;
            }
        }
        return list;
    }, [historyData]);

    const favoriteMangas = favData?.mangas.nodes ?? [];
    // Group recently updated chapters by manga so Home doesn't duplicate the chapter-level Updates page
    const recentUpdatedMangas = useMemo(() => {
        const nodes = updatesData?.chapters.nodes ?? [];
        const groups = new Map<
            number,
            {
                mangaId: number;
                manga: (typeof nodes)[number]['manga'];
                latestChapter: (typeof nodes)[number];
                chapterCount: number;
                unreadCount: number;
            }
        >();
        for (const ch of nodes) {
            const existing = groups.get(ch.mangaId);
            if (existing) {
                existing.chapterCount += 1;
                if (!ch.isRead) existing.unreadCount += 1;
            } else {
                if (groups.size >= 10) continue;
                groups.set(ch.mangaId, {
                    mangaId: ch.mangaId,
                    manga: ch.manga,
                    latestChapter: ch,
                    chapterCount: 1,
                    unreadCount: ch.isRead ? 0 : 1,
                });
            }
        }
        return Array.from(groups.values());
    }, [updatesData]);

    const heroChapter = recentItems[0] ?? null;
    const { src: heroBackdrop } = useAuthenticatedImage(heroChapter?.manga?.thumbnailUrl, {
        eager: true,
        priority: true,
    });

    const handleRefreshLibrary = async () => {
        if (updating) return;
        setUpdating(true);
        try {
            await requestManager.startGlobalUpdate().response;
            Notifications.info(t`Library update started`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setUpdating(false);
        }
    };

    const formatPageProgress = (lastPageRead: number) =>
        t`Page` === '第' ? `第 ${lastPageRead + 1} 页` : `Page ${lastPageRead + 1}`;

    const initialLoading =
        historyLoading && favLoading && updatesLoading && !recentItems.length && !favoriteMangas.length;

    return (
        <div className="min-h-dvh">
            <PageHeader>
                <div className="flex min-w-0 items-center gap-2.5">
                    <img
                        src="./favicon.svg"
                        alt="iome"
                        className="h-7 w-7 shrink-0 rounded-lg shadow-xs md:hidden"
                    />
                    <h1 className="truncate text-lg font-bold tracking-tight text-fg">{t`Home`}</h1>
                </div>
                <div className="flex items-center gap-1.5">
                    <Link
                        to={AppRoutes.sources.children.searchAll.path()}
                        aria-label={t`Global search`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-elevated/85 text-muted backdrop-blur-md transition-colors hover:text-fg"
                    >
                        <Search className="h-4 w-4" />
                    </Link>
                    <button
                        type="button"
                        onClick={handleRefreshLibrary}
                        disabled={updating}
                        aria-label={t`Refresh`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-elevated/85 text-muted backdrop-blur-md transition-colors hover:text-fg disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 ${updating ? 'animate-spin text-accent' : ''}`} />
                    </button>
                </div>
            </PageHeader>

            <div className="mx-auto max-w-5xl space-y-6 px-3 pt-2 pb-6 sm:px-4">
                {initialLoading ? (
                    <LoadingPlaceholder label={t`Loading...`} />
                ) : (
                    <>
                        {/* Hero Continue Reading spotlight */}
                        {heroChapter ? (
                            <section className="relative overflow-hidden rounded-3xl border border-border bg-surface/75 p-4 shadow-sm backdrop-blur-xl sm:p-5">
                                {heroBackdrop && (
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 overflow-hidden opacity-30"
                                    >
                                        <img
                                            src={heroBackdrop}
                                            alt=""
                                            className="h-full w-full scale-110 object-cover blur-2xl"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-r from-bg/85 via-bg/65 to-bg/40" />
                                    </div>
                                )}
                                <div className="relative flex items-center gap-4">
                                    <Link
                                        to={AppRoutes.manga.path(heroChapter.mangaId)}
                                        className="w-20 shrink-0 sm:w-24"
                                    >
                                        <AuthenticatedImage
                                            src={heroChapter.manga?.thumbnailUrl}
                                            alt={heroChapter.manga?.title ?? ''}
                                            priority
                                            aspectClassName="aspect-[2/3] rounded-2xl shadow-xl ring-1 ring-white/15"
                                        />
                                    </Link>
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated/85 px-2.5 py-0.5 text-[11px] font-semibold text-accent backdrop-blur-md">
                                            <BookOpen className="h-3 w-3" />
                                            {t`Continue reading`}
                                        </span>
                                        <h2 className="line-clamp-1 text-base font-bold text-fg sm:text-lg">
                                            {heroChapter.manga?.title}
                                        </h2>
                                        <p className="truncate text-xs text-muted sm:text-sm">
                                            {heroChapter.name} · {formatPageProgress(heroChapter.lastPageRead)}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            <Link
                                                to={AppRoutes.reader.path(heroChapter.mangaId, heroChapter.sourceOrder)}
                                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white shadow-md transition-transform hover:brightness-110 active:scale-[0.98]"
                                            >
                                                <Play className="h-3.5 w-3.5 fill-white" />
                                                <span>{t`Resume`}</span>
                                            </Link>
                                            <Link
                                                to={AppRoutes.manga.path(heroChapter.mangaId)}
                                                className="inline-flex min-h-[38px] items-center rounded-full border border-border bg-surface-elevated/85 px-3.5 py-1.5 text-xs font-semibold text-fg backdrop-blur-md transition-colors hover:bg-surface-hover"
                                            >
                                                {t`Details`}
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        ) : (
                            <section className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-border bg-surface/75 p-5 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center">
                                <div className="space-y-1">
                                    <h2 className="text-base font-bold text-fg">{t`Ready to read`}</h2>
                                    <p className="text-xs text-muted">
                                        {t`Pick a series from your favorites or browse sources to start reading.`}
                                    </p>
                                </div>
                                <Link
                                    to={AppRoutes.sources.path}
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white shadow-md hover:brightness-110"
                                >
                                    {t`Browse`}
                                </Link>
                            </section>
                        )}

                        {/* Recently Read shelf */}
                        <section>
                            <SectionHeader
                                icon={Clock}
                                title={t`Recently read`}
                                to={AppRoutes.history.path}
                                actionLabel={t`See all`}
                            />
                            {recentItems.length === 0 ? (
                                <div className="rounded-3xl border border-border bg-surface/75 px-4 py-6 text-center text-xs text-muted shadow-sm backdrop-blur-xl">
                                    {t`No reading history yet.`}
                                </div>
                            ) : (
                                <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:gap-3">
                                    {recentItems.map((ch) => (
                                        <Link
                                            key={ch.id}
                                            to={AppRoutes.reader.path(ch.mangaId, ch.sourceOrder)}
                                            className="group relative w-32 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface/75 p-2 shadow-sm backdrop-blur-xl transition-transform active:scale-[0.98] sm:w-36"
                                        >
                                            <div className="relative overflow-hidden rounded-xl">
                                                <AuthenticatedImage
                                                    src={ch.manga?.thumbnailUrl}
                                                    alt={ch.manga?.title ?? ''}
                                                    compact
                                                    aspectClassName="aspect-[2/3] w-full"
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                                <span className="absolute right-1.5 bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent/90 text-white shadow-md backdrop-blur-xs">
                                                    <Play className="h-3 w-3 fill-white" />
                                                </span>
                                            </div>
                                            <div className="mt-2 space-y-0.5 px-0.5">
                                                <div className="line-clamp-1 text-xs font-semibold text-fg">
                                                    {ch.manga?.title}
                                                </div>
                                                <div className="truncate text-[11px] text-muted">
                                                    {ch.name} · {formatPageProgress(ch.lastPageRead)}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Favorites (In Library) shelf */}
                        <section>
                            <SectionHeader
                                icon={Heart}
                                title={t`Favorites`}
                                to={AppRoutes.library.path()}
                                actionLabel={t`See all`}
                            />
                            {favoriteMangas.length === 0 ? (
                                <div className="rounded-3xl border border-border bg-surface/75 px-4 py-6 text-center text-xs text-muted shadow-sm backdrop-blur-xl">
                                    {t`Add manga from Browse to start building your collection.`}
                                </div>
                            ) : (
                                <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:gap-3">
                                    {favoriteMangas.map((manga, idx) => (
                                        <div key={manga.id} className="w-28 shrink-0 sm:w-32">
                                            <MangaCoverCard manga={manga} priority={idx < 6} />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Recently Updated list (grouped by manga) */}
                        <section>
                            <SectionHeader
                                icon={Sparkles}
                                title={t`Recently updated`}
                                to={AppRoutes.updates.path}
                                actionLabel={t`See all`}
                            />
                            {recentUpdatedMangas.length === 0 ? (
                                <div className="rounded-3xl border border-border bg-surface/75 px-4 py-6 text-center text-xs text-muted shadow-sm backdrop-blur-xl">
                                    {t`No recent chapter updates.`}
                                </div>
                            ) : (
                                <div className="divide-y divide-border/50 overflow-hidden rounded-3xl border border-border bg-surface/75 shadow-sm backdrop-blur-xl">
                                    {recentUpdatedMangas.map((item) => {
                                        const dateLabel = getDateString(
                                            epochToDate(Number(item.latestChapter.fetchedAt)),
                                        );
                                        const subtitle =
                                            item.chapterCount > 1
                                                ? `${item.latestChapter.name} · ${t('{count, plural, one {1 chapter updated} other {# chapters updated}}', { count: item.chapterCount })} · ${dateLabel}`
                                                : `${item.latestChapter.name} · ${dateLabel}`;

                                        return (
                                            <Link
                                                key={item.mangaId}
                                                to={AppRoutes.manga.path(item.mangaId)}
                                                className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-hover ${
                                                    item.unreadCount === 0 ? 'opacity-55' : ''
                                                }`}
                                            >
                                                <AuthenticatedImage
                                                    src={item.manga?.thumbnailUrl}
                                                    alt={item.manga?.title ?? ''}
                                                    compact
                                                    aspectClassName="h-12 w-9 shrink-0 rounded-xl"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5">
                                                        {item.unreadCount > 0 && (
                                                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                                                        )}
                                                        <span className="truncate text-sm font-semibold text-fg">
                                                            {item.manga?.title}
                                                        </span>
                                                    </div>
                                                    <div className="truncate text-xs text-muted">{subtitle}</div>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    {(item.manga?.unreadCount ?? item.unreadCount) > 0 && (
                                                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold tabular-nums text-accent">
                                                            {item.manga?.unreadCount ?? item.unreadCount}
                                                        </span>
                                                    )}
                                                    <ChevronRight className="h-4 w-4 text-muted" />
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>
        </div>
    );
}
