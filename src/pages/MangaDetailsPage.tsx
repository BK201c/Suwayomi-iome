import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowUpDown,
    Bookmark,
    Check,
    CheckCheck,
    ChevronDown,
    ChevronUp,
    Download,
    ExternalLink,
    Folder,
    Heart,
    Play,
    RefreshCw,
    SlidersHorizontal,
    Trash2,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_MANGA_SCREEN } from '@/lib/graphql/manga/MangaQuery.ts';
import { GET_CHAPTERS_MANGA } from '@/lib/graphql/chapter/ChapterQuery.ts';
import type {
    ChapterListFieldsFragment,
    GetChaptersMangaQuery,
    GetChaptersMangaQueryVariables,
    GetMangaScreenQuery,
    GetMangaScreenQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { MangaStatus } from '@/lib/graphql/generated/graphql-base.types.ts';
import { useManageMangaLibraryState } from '@/features/manga/hooks/useManageMangaLibraryState.tsx';
import { AwaitableComponent } from '@/base/AppAwaitableComponent.ts';
import { CategorySelect } from '@/features/category/components/CategorySelect.tsx';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { useAuthenticatedImage } from '@/hooks/useAuthenticatedImage.ts';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { getDateString } from '@/base/utils/DateHelper.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { useThemeStore } from '@/state/themeStore.ts';
import { useLingui } from '@/i18n/index.ts';

type ChapterSort = 'sourceOrder' | 'chapterNumber' | 'uploadDate';

const STATUS_LABEL: Record<MangaStatus, string> = {
    [MangaStatus.Ongoing]: 'Ongoing',
    [MangaStatus.Completed]: 'Completed',
    [MangaStatus.Licensed]: 'Licensed',
    [MangaStatus.PublishingFinished]: 'Publishing finished',
    [MangaStatus.Cancelled]: 'Cancelled',
    [MangaStatus.OnHiatus]: 'Hiatus',
    [MangaStatus.Unknown]: 'Unknown',
};

export function MangaDetailsPage() {
    const { mangaId } = useParams<{ mangaId: string }>();
    const navigate = useNavigate();
    const { t } = useLingui();
    const numericId = Number(mangaId ?? 0);
    const thumbnailBackdrop = useThemeStore((s) => s.thumbnailBackdrop);

    const { data: mangaData, loading: mangaLoading } = requestManager.useGetManga<
        GetMangaScreenQuery,
        GetMangaScreenQueryVariables
    >(GET_MANGA_SCREEN, numericId, { skip: !numericId });

    const { data: chaptersData, loading: chaptersLoading } = requestManager.useGetMangaChapters<
        GetChaptersMangaQuery,
        GetChaptersMangaQueryVariables
    >(GET_CHAPTERS_MANGA, numericId, { skip: !numericId });

    const manga = mangaData?.manga;
    const rawChapters: ChapterListFieldsFragment[] = chaptersData?.chapters.nodes ?? [];

    const { isInLibrary, updateLibraryState } = useManageMangaLibraryState(
        manga ?? { id: numericId, title: '', inLibrary: false },
        true,
    );

    const { src: backdropUrl } = useAuthenticatedImage(
        thumbnailBackdrop ? manga?.thumbnailUrl : null,
        { eager: true, priority: true },
    );

    const [isRefreshing, setIsRefreshing] = useState(false);
    const [descExpanded, setDescExpanded] = useState(false);
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);
    const [unreadOnly, setUnreadOnly] = useState<boolean | null>(null);
    const [downloadedOnly, setDownloadedOnly] = useState<boolean | null>(null);
    const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean | null>(null);
    const [sortBy, setSortBy] = useState<ChapterSort>('sourceOrder');
    const [sortDesc, setSortDesc] = useState(true);

    const visibleChapters = useMemo(() => {
        const filtered = rawChapters.filter((ch) => {
            if (unreadOnly === true && ch.isRead) return false;
            if (unreadOnly === false && !ch.isRead) return false;
            if (downloadedOnly === true && !ch.isDownloaded) return false;
            if (downloadedOnly === false && ch.isDownloaded) return false;
            if (bookmarkedOnly === true && !ch.isBookmarked) return false;
            if (bookmarkedOnly === false && ch.isBookmarked) return false;
            return true;
        });

        return [...filtered].sort((a, b) => {
            let cmp = 0;
            if (sortBy === 'chapterNumber') {
                cmp = a.chapterNumber - b.chapterNumber;
            } else if (sortBy === 'uploadDate') {
                cmp = Number(a.uploadDate) - Number(b.uploadDate);
            } else {
                cmp = a.sourceOrder - b.sourceOrder;
            }
            return sortDesc ? -cmp : cmp;
        });
    }, [rawChapters, unreadOnly, downloadedOnly, bookmarkedOnly, sortBy, sortDesc]);

    const resumeChapter = useMemo(() => {
        const asc = [...rawChapters].sort((a, b) => a.sourceOrder - b.sourceOrder);
        return asc.find((c) => !c.isRead) ?? asc[0] ?? null;
    }, [rawChapters]);

    const handleRefresh = async () => {
        if (!numericId || isRefreshing) return;
        setIsRefreshing(true);
        try {
            await requestManager.refreshManga(numericId).response;
            Notifications.success(t`Updated manga info & chapters`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleManageCategories = async () => {
        if (!manga) return;
        try {
            const { addToCategories, removeFromCategories } = await AwaitableComponent.show(CategorySelect, {
                mangaId: manga.id,
            });
            if (addToCategories.length || removeFromCategories.length) {
                await requestManager.updateMangasCategories([manga.id], {
                    addToCategories,
                    removeFromCategories,
                }).response;
                Notifications.success(t`Updated categories`);
            }
        } catch {
            // Cancelled
        }
    };

    const handleToggleRead = async (ch: ChapterListFieldsFragment) => {
        try {
            await requestManager.updateChapter(ch.id, { isRead: !ch.isRead }).response;
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    const handleToggleBookmark = async (ch: ChapterListFieldsFragment) => {
        try {
            await requestManager.updateChapter(ch.id, { isBookmarked: !ch.isBookmarked }).response;
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    const handleDownloadAction = async (ch: ChapterListFieldsFragment) => {
        try {
            if (ch.isDownloaded) {
                await requestManager.deleteDownloadedChapter(ch.id).response;
            } else {
                await requestManager.addChapterToDownloadQueue(ch.id).response;
                Notifications.info(t`Added to download queue`);
            }
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    if (mangaLoading && !manga) {
        return <LoadingPlaceholder label={t`Loading manga...`} />;
    }

    if (!manga) {
        return (
            <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 px-4 text-center">
                <p className="text-sm text-muted">{t`Manga not found.`}</p>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
                >
                    {t`Go back`}
                </button>
            </main>
        );
    }

    return (
        <div className="relative min-h-dvh pb-28">
            {/* Sticky frosted top bar */}
            <header className="frosted-bar sticky top-0 z-20 border-b border-border/60 pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center justify-between gap-2 px-3 sm:px-5">
                    <div className="flex min-w-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            aria-label={t`Back`}
                            className="rounded-xl p-2 text-fg hover:bg-surface-hover"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <h1 className="truncate text-sm font-semibold text-fg sm:text-base">{manga.title}</h1>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            aria-label={t`Refresh`}
                            className="rounded-xl p-2 text-muted hover:bg-surface-hover hover:text-fg"
                        >
                            <RefreshCw className={`h-4.5 w-4.5 ${isRefreshing ? 'animate-spin text-accent' : ''}`} />
                        </button>
                        {manga.realUrl && (
                            <a
                                href={manga.realUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={t`Open source URL`}
                                className="rounded-xl p-2 text-muted hover:bg-surface-hover hover:text-fg"
                            >
                                <ExternalLink className="h-4.5 w-4.5" />
                            </a>
                        )}
                    </div>
                </div>
            </header>

            <main>
                {/* Tsumiru-style blurred artwork hero */}
                <section className="relative overflow-hidden">
                    {thumbnailBackdrop && backdropUrl && (
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-hidden opacity-35"
                        >
                            <img
                                src={backdropUrl}
                                alt=""
                                className="h-full w-full scale-110 object-cover blur-2xl"
                            />
                            <div className="absolute inset-0 bg-gradient-to-b from-bg/20 via-bg/75 to-bg" />
                        </div>
                    )}

                    <div className="relative mx-auto max-w-4xl px-4 pt-5 pb-4">
                        <div className="flex gap-4 sm:gap-6">
                            <div className="w-28 shrink-0 sm:w-36">
                                <AuthenticatedImage
                                    src={manga.thumbnailUrl}
                                    alt={manga.title}
                                    priority
                                    aspectClassName="aspect-[2/3] rounded-2xl shadow-2xl ring-1 ring-white/10"
                                />
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col justify-end gap-1.5">
                                <h2 className="text-lg font-bold leading-snug text-fg sm:text-2xl">
                                    {manga.title}
                                </h2>
                                {(manga.author || manga.artist) && (
                                    <p className="truncate text-xs font-medium text-muted sm:text-sm">
                                        {[manga.author, manga.artist].filter(Boolean).join(' · ')}
                                    </p>
                                )}
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                                    <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-fg ring-1 ring-border">
                                        {t(STATUS_LABEL[manga.status] ?? 'Unknown')}
                                    </span>
                                    {manga.source?.displayName && (
                                        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-accent">
                                            {manga.source.displayName}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Quick actions */}
                        <div className="mt-4 space-y-2.5">
                            {resumeChapter && (
                                <Link
                                    to={AppRoutes.reader.path(manga.id, resumeChapter.sourceOrder)}
                                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:brightness-110 active:scale-[0.99]"
                                >
                                    <Play className="h-4 w-4 fill-white" />
                                    <span>
                                        {resumeChapter.lastPageRead > 0 ? t`Resume` : t`Start`} · {resumeChapter.name}
                                    </span>
                                </Link>
                            )}
                            <div className="grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={updateLibraryState}
                                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                                    isInLibrary
                                        ? 'border-accent/40 bg-accent-soft text-accent'
                                        : 'border-border bg-surface text-muted hover:text-fg'
                                }`}
                            >
                                <Heart className={`h-4.5 w-4.5 ${isInLibrary ? 'fill-accent' : ''}`} />
                                <span>{isInLibrary ? t`In Library` : t`Add to Library`}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleManageCategories}
                                className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-muted hover:text-fg"
                            >
                                <Folder className="h-4.5 w-4.5" />
                                <span>{t`Categories`}</span>
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    const ids = rawChapters.filter((c) => !c.isRead).map((c) => c.id);
                                    if (!ids.length) return;
                                    await requestManager.updateChapters(ids, { isRead: true }).response;
                                    Notifications.success(t`Marked all chapters read`);
                                }}
                                className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-muted hover:text-fg"
                            >
                                <CheckCheck className="h-4.5 w-4.5" />
                                <span>{t`Mark all read`}</span>
                            </button>
                        </div>
                        </div>

                        {/* Expandable synopsis & genres */}
                        {manga.description && (
                            <div className="mt-4 rounded-2xl border border-border/70 bg-surface/65 p-3.5">
                                <p
                                    className={`whitespace-pre-line text-xs leading-relaxed text-muted sm:text-sm ${
                                        descExpanded ? '' : 'line-clamp-3'
                                    }`}
                                >
                                    {manga.description}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setDescExpanded((v) => !v)}
                                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-accent"
                                >
                                    {descExpanded ? (
                                        <>
                                            {t`Show less`} <ChevronUp className="h-3.5 w-3.5" />
                                        </>
                                    ) : (
                                        <>
                                            {t`Read more`} <ChevronDown className="h-3.5 w-3.5" />
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        {!!manga.genre?.length && (
                            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
                                {manga.genre.map((g) => (
                                    <span
                                        key={g}
                                        className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted"
                                    >
                                        {g}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Chapters list */}
                <section className="mx-auto max-w-4xl px-4 pt-2 pb-16">
                    <div className="mb-2.5 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-fg">
                            {t`Chapters`} <span className="text-muted">({visibleChapters.length})</span>
                        </h3>
                        <button
                            type="button"
                            onClick={() => setFilterSheetOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-xs font-medium text-muted ring-1 ring-border hover:text-fg"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            {t`Filter`} & {t`Sort`}
                        </button>
                    </div>

                    {chaptersLoading && !visibleChapters.length ? (
                        <LoadingPlaceholder label={t`Loading chapters...`} />
                    ) : (
                        <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                            {visibleChapters.map((ch) => (
                                <div
                                    key={ch.id}
                                    className={`flex items-center gap-2 px-3.5 py-3 transition-colors hover:bg-surface-hover ${
                                        ch.isRead ? 'opacity-55' : ''
                                    }`}
                                >
                                    <Link
                                        to={AppRoutes.reader.path(manga.id, ch.sourceOrder)}
                                        className="min-w-0 flex-1"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            {ch.isBookmarked && (
                                                <Bookmark className="h-3.5 w-3.5 shrink-0 fill-accent text-accent" />
                                            )}
                                            <span className="truncate text-sm font-medium text-fg">
                                                {ch.name}
                                            </span>
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                                            <span>{getDateString(Number(ch.uploadDate ?? 0))}</span>
                                            {ch.scanlator && <span className="truncate">· {ch.scanlator}</span>}
                                            {!ch.isRead && ch.lastPageRead > 0 && (
                                                <span className="font-medium text-accent">
                                                    ·{' '}
                                                    {t`Page` === '第'
                                                        ? `第 ${ch.lastPageRead + 1} 页`
                                                        : `Page ${ch.lastPageRead + 1}`}
                                                </span>
                                            )}
                                        </div>
                                    </Link>

                                    <div className="flex shrink-0 items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleToggleBookmark(ch)}
                                            aria-label={t`Bookmark chapter`}
                                            className="rounded-lg p-2 text-muted hover:bg-surface-elevated hover:text-fg"
                                        >
                                            <Bookmark
                                                className={`h-4 w-4 ${ch.isBookmarked ? 'fill-accent text-accent' : ''}`}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleRead(ch)}
                                            aria-label={t`Toggle read`}
                                            className="rounded-lg p-2 text-muted hover:bg-surface-elevated hover:text-fg"
                                        >
                                            <Check className={`h-4 w-4 ${ch.isRead ? 'text-accent' : ''}`} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadAction(ch)}
                                            aria-label={ch.isDownloaded ? t`Delete download` : t`Download chapter`}
                                            className="rounded-lg p-2 text-muted hover:bg-surface-elevated hover:text-fg"
                                        >
                                            {ch.isDownloaded ? (
                                                <Trash2 className="h-4 w-4 text-emerald-400" />
                                            ) : (
                                                <Download className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>

            {/* Chapter filter / sort Vaul BottomSheet */}
            <BottomSheet
                open={filterSheetOpen}
                onOpenChange={setFilterSheetOpen}
                title={`${t`Chapters`} ${t`Filter`} & ${t`Sort`}`}
            >
                <div className="space-y-5">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { label: t`Unread`, state: unreadOnly, set: setUnreadOnly },
                            { label: t`Downloaded`, state: downloadedOnly, set: setDownloadedOnly },
                            { label: t`Bookmarked`, state: bookmarkedOnly, set: setBookmarkedOnly },
                        ].map((item) => (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() =>
                                    item.set(item.state === null ? true : item.state === true ? false : null)
                                }
                                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                                    item.state === true
                                        ? 'bg-accent text-white'
                                        : item.state === false
                                          ? 'bg-rose-500/20 text-rose-300'
                                          : 'bg-surface-elevated text-muted hover:text-fg'
                                }`}
                            >
                                {item.label}
                                {item.state === true ? ` · ${t`Only`}` : item.state === false ? ` · ${t`Excluded`}` : ''}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold tracking-wider text-muted uppercase">{t`Sort`}</span>
                            <button
                                type="button"
                                onClick={() => setSortDesc((v) => !v)}
                                className="inline-flex items-center gap-1 rounded-full bg-surface-elevated px-3 py-1 text-xs font-medium text-fg"
                            >
                                <ArrowUpDown className="h-3.5 w-3.5 text-accent" />
                                {sortDesc ? t`Descending` : t`Ascending`}
                            </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    ['sourceOrder', t`Source`],
                                    ['chapterNumber', t`Chapter #`],
                                    ['uploadDate', t`Upload date`],
                                ] as const
                            ).map(([val, label]) => (
                                <button
                                    key={val}
                                    type="button"
                                    onClick={() => setSortBy(val)}
                                    className={`rounded-xl px-3 py-2 text-xs font-medium ${
                                        sortBy === val
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted hover:text-fg'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </BottomSheet>
        </div>
    );
}
