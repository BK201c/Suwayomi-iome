import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    RotateCw,
    Settings2,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_MANGA_READER } from '@/lib/graphql/manga/MangaQuery.ts';
import { GET_CHAPTERS_READER } from '@/lib/graphql/chapter/ChapterQuery.ts';
import type {
    GetChaptersReaderQuery,
    GetChaptersReaderQueryVariables,
    GetMangaReaderQuery,
    GetMangaReaderQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { useAuthenticatedImage } from '@/hooks/useAuthenticatedImage.ts';
import { ReaderPageScaleMode } from '@/features/reader/Reader.types.ts';
import { AppStorage } from '@/lib/storage/AppStorage.ts';
import { Mangas } from '@/features/manga/services/Mangas.ts';
import { useLingui } from '@/i18n/index.ts';

interface LocalReaderPrefs {
    mode: 'webtoon' | 'vertical' | 'paged_ltr' | 'paged_rtl';
    scale: ReaderPageScaleMode;
    pageGap: number;
    bgMode: 'theme' | 'black' | 'white';
}

const DEFAULT_PREFS: LocalReaderPrefs = {
    mode: 'webtoon',
    scale: ReaderPageScaleMode.WIDTH,
    pageGap: 0,
    bgMode: 'black',
};

const READER_PREFS_KEY = 'iome_reader_prefs';

function loadReaderPrefs(mangaIsWebtoon: boolean): LocalReaderPrefs {
    const saved = AppStorage.local.getItemParsed<Partial<LocalReaderPrefs> | null>(READER_PREFS_KEY, null);
    if (saved) return { ...DEFAULT_PREFS, ...saved };
    return {
        ...DEFAULT_PREFS,
        mode: mangaIsWebtoon ? 'webtoon' : 'vertical',
    };
}

function ReaderPageImage({
    url,
    index,
    eager,
    scale,
    className,
}: {
    url: string;
    index: number;
    eager: boolean;
    scale: ReaderPageScaleMode;
    className?: string;
}) {
    const { targetRef, src, loading, errored, retry } = useAuthenticatedImage<HTMLDivElement>(url, {
        eager,
        priority: eager,
    });

    return (
        <div
            ref={targetRef}
            className="flex min-h-[240px] w-full items-center justify-center"
        >
            {src && !errored ? (
                <img
                    src={src}
                    alt={`Page ${index + 1}`}
                    decoding="async"
                    className={
                        className ??
                        `mx-auto block h-auto ${
                            scale === ReaderPageScaleMode.ORIGINAL ? 'max-w-full' : 'w-full'
                        }`
                    }
                />
            ) : loading ? (
                <div className="flex h-64 w-full items-center justify-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                </div>
            ) : (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        retry();
                    }}
                    className="my-8 inline-flex items-center gap-2 rounded-xl bg-surface px-4 py-2 text-xs font-semibold text-fg ring-1 ring-border"
                >
                    <RotateCw className="h-4 w-4" />
                    Page {index + 1} · Retry
                </button>
            )}
        </div>
    );
}

export function ReaderPage() {
    const { mangaId, chapterIndex } = useParams<{ mangaId: string; chapterIndex: string }>();
    const navigate = useNavigate();
    const { t } = useLingui();

    const numericMangaId = Number(mangaId ?? 0);
    const numericChapterOrder = Number(chapterIndex ?? 1);

    const { data: mangaData } = requestManager.useGetManga<GetMangaReaderQuery, GetMangaReaderQueryVariables>(
        GET_MANGA_READER,
        numericMangaId,
        { skip: !numericMangaId },
    );
    const { data: chaptersData, loading: chaptersLoading } = requestManager.useGetMangaChapters<
        GetChaptersReaderQuery,
        GetChaptersReaderQueryVariables
    >(GET_CHAPTERS_READER, numericMangaId, { skip: !numericMangaId });

    const manga = mangaData?.manga;
    const isLikelyWebtoon = useMemo(
        () => (manga ? Mangas.isLongStripType(manga) : true),
        [manga],
    );

    const [prefs, setPrefs] = useState<LocalReaderPrefs>(() => loadReaderPrefs(isLikelyWebtoon));
    const updatePrefs = (patch: Partial<LocalReaderPrefs>) => {
        setPrefs((prev) => {
            const next = { ...prev, ...patch };
            AppStorage.local.setItem(READER_PREFS_KEY, next);
            return next;
        });
    };

    const orderedChapters = useMemo(() => {
        const nodes = chaptersData?.chapters.nodes ?? [];
        return [...nodes].sort((a, b) => a.sourceOrder - b.sourceOrder);
    }, [chaptersData]);

    const currentIdx = useMemo(
        () => orderedChapters.findIndex((c) => c.sourceOrder === numericChapterOrder),
        [orderedChapters, numericChapterOrder],
    );
    const currentChapter = currentIdx >= 0 ? orderedChapters[currentIdx] : undefined;
    const prevChapter = currentIdx > 0 ? orderedChapters[currentIdx - 1] : undefined;
    const nextChapter =
        currentIdx >= 0 && currentIdx < orderedChapters.length - 1 ? orderedChapters[currentIdx + 1] : undefined;

    const [fetchPages, { data: pagesData, loading: pagesLoading, error: pagesError }] =
        requestManager.useGetChapterPagesFetch(currentChapter?.id ?? -1);

    const fetchedChapterIdRef = useRef<number | null>(null);
    useEffect(() => {
        if (!currentChapter?.id || fetchedChapterIdRef.current === currentChapter.id) return;
        fetchedChapterIdRef.current = currentChapter.id;
        fetchPages({ variables: { input: { chapterId: currentChapter.id } } }).catch(() => {});
    }, [currentChapter?.id, fetchPages]);

    const pages = pagesData?.fetchChapterPages?.pages ?? [];
    const totalPages = pages.length;

    const [currentPage, setCurrentPage] = useState(0);
    const [hudVisible, setHudVisible] = useState(true);
    const [settingsOpen, setSettingsOpen] = useState(false);

    useEffect(() => {
        if (!currentChapter) return;
        const startPage =
            currentChapter.isRead || currentChapter.lastPageRead >= totalPages
                ? 0
                : Math.max(0, currentChapter.lastPageRead);
        setCurrentPage(startPage);
        window.scrollTo({ top: 0 });
    }, [currentChapter?.id, totalPages]);

    const lastSavedRef = useRef<{ chapterId: number; page: number; isRead: boolean } | null>(null);
    useEffect(() => {
        if (!currentChapter?.id || totalPages === 0) return;
        const isLastPage = currentPage >= totalPages - 1;
        const alreadySame =
            lastSavedRef.current &&
            lastSavedRef.current.chapterId === currentChapter.id &&
            lastSavedRef.current.page === currentPage &&
            lastSavedRef.current.isRead === isLastPage;
        if (alreadySame) return;

        const timer = window.setTimeout(() => {
            lastSavedRef.current = { chapterId: currentChapter.id, page: currentPage, isRead: isLastPage };
            requestManager
                .updateChapter(currentChapter.id, {
                    lastPageRead: currentPage,
                    isRead: isLastPage ? true : undefined,
                })
                .response.catch(() => {});
        }, 350);

        return () => window.clearTimeout(timer);
    }, [currentChapter?.id, currentPage, totalPages]);

    const isContinuous = prefs.mode === 'webtoon' || prefs.mode === 'vertical';
    const isRtl = prefs.mode === 'paged_rtl';

    const pageImgRefs = useRef<(HTMLDivElement | null)[]>([]);
    useEffect(() => {
        if (!isContinuous || totalPages === 0) return;
        const observer = new IntersectionObserver(
            (entries) => {
                let bestIdx = -1;
                let bestRatio = 0;
                for (const entry of entries) {
                    const idx = Number((entry.target as HTMLElement).dataset.pageIndex ?? -1);
                    if (idx >= 0 && entry.intersectionRatio > bestRatio) {
                        bestRatio = entry.intersectionRatio;
                        bestIdx = idx;
                    }
                }
                if (bestIdx >= 0) {
                    setCurrentPage(bestIdx);
                }
            },
            { threshold: [0.15, 0.5, 0.85] },
        );

        pageImgRefs.current.forEach((el) => {
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [isContinuous, totalPages, pages]);

    const goToChapter = useCallback(
        (chapterOrder: number) => {
            navigate(AppRoutes.reader.path(numericMangaId, chapterOrder), { replace: true });
        },
        [navigate, numericMangaId],
    );

    const stepPage = useCallback(
        (delta: 1 | -1) => {
            if (totalPages === 0) return;
            const next = currentPage + delta;
            if (next < 0) {
                if (prevChapter) goToChapter(prevChapter.sourceOrder);
                return;
            }
            if (next >= totalPages) {
                if (nextChapter) goToChapter(nextChapter.sourceOrder);
                return;
            }
            setCurrentPage(next);
        },
        [currentPage, totalPages, prevChapter, nextChapter, goToChapter],
    );

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (isContinuous) return;
            if (e.key === 'ArrowRight') stepPage(isRtl ? -1 : 1);
            else if (e.key === 'ArrowLeft') stepPage(isRtl ? 1 : -1);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isContinuous, isRtl, stepPage]);

    // Preload upcoming pages through authenticated requestImage in paged mode
    useEffect(() => {
        if (isContinuous || !pages.length) return;
        const cleanups: (() => void)[] = [];
        for (let offset = 1; offset <= 2; offset++) {
            const url = pages[currentPage + offset];
            if (url) {
                requestManager
                    .requestImage(requestManager.getValidImgUrlFor(url))
                    .then((req) => cleanups.push(req.cleanup))
                    .catch(() => {});
            }
        }
        return () => cleanups.forEach((fn) => fn());
    }, [isContinuous, currentPage, pages]);

    const handleSliderChange = (pageIdx: number) => {
        setCurrentPage(pageIdx);
        if (isContinuous) {
            pageImgRefs.current[pageIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const bgClass =
        prefs.bgMode === 'black'
            ? 'bg-black text-white'
            : prefs.bgMode === 'white'
              ? 'bg-white text-black'
              : 'bg-bg text-fg';

    return (
        <div className={`relative min-h-dvh select-none ${bgClass}`}>
            {/* Auto-hiding Top HUD */}
            <header
                className={`frosted-bar fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 border-b border-border/60 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2.5 text-fg transition-transform duration-200 ${
                    hudVisible ? 'translate-y-0' : '-translate-y-full'
                }`}
            >
                <div className="flex min-w-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label={t`Back`}
                        className="rounded-xl p-2 hover:bg-surface-hover"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-muted">
                            {manga?.title ?? 'Reader'}
                        </div>
                        <div className="truncate text-sm font-semibold text-fg">
                            {currentChapter?.name ?? t`Loading chapter...`}
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label={t`Reader Settings`}
                    className="rounded-xl p-2 hover:bg-surface-hover"
                >
                    <Settings2 className="h-5 w-5" />
                </button>
            </header>

            <main>
                {chaptersLoading || (pagesLoading && !pages.length) ? (
                    <div className="flex min-h-dvh items-center justify-center">
                        <LoadingPlaceholder label={t`Loading pages...`} />
                    </div>
                ) : pagesError ? (
                    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
                        <p className="text-sm text-rose-400">{t`Failed to load chapter pages.`}</p>
                        <button
                            type="button"
                            onClick={() =>
                                currentChapter?.id &&
                                fetchPages({ variables: { input: { chapterId: currentChapter.id } } })
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
                        >
                            <RotateCw className="h-4 w-4" />
                            {t`Retry`}
                        </button>
                    </div>
                ) : isContinuous ? (
                    <div
                        onClick={() => setHudVisible((v) => !v)}
                        className="mx-auto flex max-w-3xl flex-col items-center pt-14 pb-20"
                        style={{
                            rowGap:
                                prefs.mode === 'vertical'
                                    ? `${Math.max(8, prefs.pageGap)}px`
                                    : `${prefs.pageGap}px`,
                        }}
                    >
                        {pages.map((url, idx) => (
                            <div
                                key={`${currentChapter?.id}-${idx}`}
                                ref={(el) => {
                                    pageImgRefs.current[idx] = el;
                                }}
                                data-page-index={idx}
                                className="w-full"
                            >
                                <ReaderPageImage
                                    url={url}
                                    index={idx}
                                    eager={idx < 3}
                                    scale={prefs.scale}
                                />
                            </div>
                        ))}

                        {/* End of chapter transition bar */}
                        <div className="mt-6 flex w-full max-w-md flex-col items-center gap-3 px-4 py-6 text-center">
                            <p className="text-xs text-muted">
                                {t`End of`} {currentChapter?.name}
                            </p>
                            <div className="flex w-full gap-2">
                                {prevChapter && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            goToChapter(prevChapter.sourceOrder);
                                        }}
                                        className="flex-1 rounded-2xl border border-border bg-surface px-4 py-3 text-xs font-semibold text-fg"
                                    >
                                        {t`Previous Chapter`}
                                    </button>
                                )}
                                {nextChapter && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            goToChapter(nextChapter.sourceOrder);
                                        }}
                                        className="flex-1 rounded-2xl bg-accent px-4 py-3 text-xs font-semibold text-white"
                                    >
                                        {t`Next Chapter`}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="relative flex min-h-dvh items-center justify-center px-1 pt-12 pb-16">
                        {pages[currentPage] && (
                            <ReaderPageImage
                                url={pages[currentPage]}
                                index={currentPage}
                                eager
                                scale={prefs.scale}
                                className={`max-h-[calc(100dvh-2rem)] max-w-full object-contain ${
                                    prefs.scale === ReaderPageScaleMode.WIDTH ? 'w-full' : ''
                                }`}
                            />
                        )}

                        <button
                            type="button"
                            aria-label={isRtl ? 'Next page' : 'Previous page'}
                            onClick={() => stepPage(isRtl ? 1 : -1)}
                            className="absolute inset-y-0 left-0 w-[30%] cursor-pointer bg-transparent"
                        />
                        <button
                            type="button"
                            aria-label="Toggle reader menu"
                            onClick={() => setHudVisible((v) => !v)}
                            className="absolute inset-y-0 left-[30%] w-[40%] cursor-pointer bg-transparent"
                        />
                        <button
                            type="button"
                            aria-label={isRtl ? 'Previous page' : 'Next page'}
                            onClick={() => stepPage(isRtl ? -1 : 1)}
                            className="absolute inset-y-0 right-0 w-[30%] cursor-pointer bg-transparent"
                        />
                    </div>
                )}
            </main>

            {/* Floating minimal page indicator when HUD is hidden */}
            {!hudVisible && totalPages > 0 && (
                <div className="pointer-events-none fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    {currentPage + 1} / {totalPages}
                </div>
            )}

            {/* Auto-hiding Bottom HUD */}
            <footer
                className={`frosted-bar fixed inset-x-0 bottom-0 z-30 border-t border-border/60 px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-fg transition-transform duration-200 ${
                    hudVisible ? 'translate-y-0' : 'translate-y-full'
                }`}
            >
                <div className="mx-auto flex max-w-2xl items-center gap-3">
                    <button
                        type="button"
                        disabled={!prevChapter}
                        onClick={() => prevChapter && goToChapter(prevChapter.sourceOrder)}
                        aria-label={t`Previous Chapter`}
                        className="rounded-xl p-2 hover:bg-surface-hover disabled:opacity-35"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>

                    <div className="flex flex-1 items-center gap-3">
                        <span className="w-14 shrink-0 text-center text-xs font-semibold tabular-nums text-muted">
                            {totalPages ? `${currentPage + 1}/${totalPages}` : '-'}
                        </span>
                        <input
                            type="range"
                            min={0}
                            max={Math.max(0, totalPages - 1)}
                            value={currentPage}
                            disabled={totalPages === 0}
                            onChange={(e) => handleSliderChange(Number(e.target.value))}
                            className="h-1.5 flex-1 cursor-pointer accent-accent"
                        />
                    </div>

                    <button
                        type="button"
                        disabled={!nextChapter}
                        onClick={() => nextChapter && goToChapter(nextChapter.sourceOrder)}
                        aria-label={t`Next Chapter`}
                        className="rounded-xl p-2 hover:bg-surface-hover disabled:opacity-35"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>
            </footer>

            {/* Reader Settings Vaul BottomSheet */}
            <BottomSheet open={settingsOpen} onOpenChange={setSettingsOpen} title={t`Reader Settings`}>
                <div className="space-y-5">
                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
                            {t`Reading mode`}
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    ['webtoon', t`Webtoon`],
                                    ['vertical', t`Continuous vertical`],
                                    ['paged_ltr', t`Single Page (LTR)`],
                                    ['paged_rtl', t`Single Page (RTL)`],
                                ] as const
                            ).map(([id, label]) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => updatePrefs({ mode: id })}
                                    className={`rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                                        prefs.mode === id
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted hover:text-fg'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
                            {t`Page background`}
                        </h3>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    ['black', t`Black`],
                                    ['theme', t`Theme`],
                                    ['white', t`White`],
                                ] as const
                            ).map(([id, label]) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => updatePrefs({ bgMode: id })}
                                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                                        prefs.bgMode === id
                                            ? 'bg-accent text-white'
                                            : 'bg-surface-elevated text-muted hover:text-fg'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
                            {t`Image sizing`}
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => updatePrefs({ scale: ReaderPageScaleMode.WIDTH })}
                                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                                    prefs.scale === ReaderPageScaleMode.WIDTH
                                        ? 'bg-accent text-white'
                                        : 'bg-surface-elevated text-muted hover:text-fg'
                                }`}
                            >
                                {t`Fit width`}
                            </button>
                            <button
                                type="button"
                                onClick={() => updatePrefs({ scale: ReaderPageScaleMode.ORIGINAL })}
                                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                                    prefs.scale === ReaderPageScaleMode.ORIGINAL
                                        ? 'bg-accent text-white'
                                        : 'bg-surface-elevated text-muted hover:text-fg'
                                }`}
                            >
                                {t`Original width`}
                            </button>
                        </div>
                    </div>
                </div>
            </BottomSheet>
        </div>
    );
}
