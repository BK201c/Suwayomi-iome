import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_MANGA_READER } from '@/lib/graphql/manga/MangaQuery.ts';
import { GET_CHAPTERS_READER } from '@/lib/graphql/chapter/ChapterQuery.ts';
import type {
    ChapterReaderFieldsFragment,
    GetChaptersReaderQuery,
    GetChaptersReaderQueryVariables,
    GetMangaReaderQuery,
    GetMangaReaderQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { Confirmation } from '@/base/AppAwaitableComponent.ts';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { useWakeLock } from '@/base/hooks/useWakeLock.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { ReaderChrome } from '@/features/reader/components/ReaderChrome.tsx';
import {
    ReaderColorOverlays,
    ReaderFlashOverlay,
} from '@/features/reader/components/ReaderOverlays.tsx';
import { TapZonesOverlay } from '@/features/reader/components/TapZonesOverlay.tsx';
import { ReaderChapterListSheet } from '@/features/reader/components/ReaderChapterListSheet.tsx';
import { ReaderModeQuickSheet } from '@/features/reader/components/ReaderModeQuickSheet.tsx';
import {
    ReaderPageActionsSheet,
    type PageActionTarget,
} from '@/features/reader/components/ReaderPageActionsSheet.tsx';
import { ReaderSettingsSheet } from '@/features/reader/components/ReaderSettingsSheet.tsx';
import {
    ContinuousViewport,
    type ContinuousViewportHandle,
} from '@/features/reader/components/ContinuousViewport.tsx';
import {
    PagedViewport,
    type PagedViewportHandle,
} from '@/features/reader/components/PagedViewport.tsx';
import {
    getChapterGapCount,
    isPagedReaderMode,
    isRtlReaderMode,
    isVerticalReaderMode,
    resolveEffectiveReadingMode,
    showsDoublePages,
    useReaderSettingsStore,
} from '@/features/reader/settings/readerSettingsStore.ts';
import {
    resolveEffectiveTapInvert,
    resolveEffectiveTapZoneLayout,
} from '@/features/reader/tap-zones/tapZones.ts';
import { useThemeStore } from '@/state/themeStore.ts';
import { useLingui } from '@/i18n/index.ts';

function useIsLandscape() {
    const [isLandscape, setIsLandscape] = useState(
        typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false,
    );
    useEffect(() => {
        const update = () => setIsLandscape(window.innerWidth > window.innerHeight);
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return isLandscape;
}

export function ReaderPage() {
    const { mangaId, chapterIndex } = useParams<{ mangaId: string; chapterIndex: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useLingui();
    const isLandscape = useIsLandscape();
    const themePreset = useThemeStore((s) => s.preset);

    const numericMangaId = Number(mangaId ?? 0);
    const numericChapterOrder = Number(chapterIndex ?? 1);
    const routeState = (location.state as { openAtEnd?: boolean } | null) ?? null;

    const global = useReaderSettingsStore((s) => s.global);
    const series = useReaderSettingsStore((s) => s.series[numericMangaId]);
    const sessionHudVisible = useReaderSettingsStore((s) => s.sessionHudVisible);
    const setSessionHudVisible = useReaderSettingsStore((s) => s.setSessionHudVisible);
    const autoScrollActive = useReaderSettingsStore((s) => s.autoScrollActive);
    const setAutoScrollActive = useReaderSettingsStore((s) => s.setAutoScrollActive);
    const updateGlobal = useReaderSettingsStore((s) => s.updateGlobal);
    const updateSeries = useReaderSettingsStore((s) => s.updateSeries);

    useWakeLock(global.keepScreenOn);

    // Clear auto-scroll when leaving reader completely
    useEffect(() => {
        return () => {
            useReaderSettingsStore.getState().setAutoScrollActive(false);
            useReaderSettingsStore.getState().setFilterPreviewActive(false);
        };
    }, []);

    const { data: mangaData } = requestManager.useGetManga<
        GetMangaReaderQuery,
        GetMangaReaderQueryVariables
    >(GET_MANGA_READER, numericMangaId, { skip: !numericMangaId });

    const { data: chaptersData, loading: chaptersLoading } = requestManager.useGetMangaChapters<
        GetChaptersReaderQuery,
        GetChaptersReaderQueryVariables
    >(GET_CHAPTERS_READER, numericMangaId, { skip: !numericMangaId });

    const manga = mangaData?.manga;
    const resolvedMode = useMemo(
        () =>
            resolveEffectiveReadingMode(
                series?.readingMode,
                global.defaultReadingMode,
                global.autoWebtoonMode,
                manga,
            ),
        [series?.readingMode, global.defaultReadingMode, global.autoWebtoonMode, manga],
    );

    const tapLayout = useMemo(
        () =>
            resolveEffectiveTapZoneLayout(
                resolvedMode,
                series?.tapZoneLayout,
                global.pagedNavigationLayout,
                global.longStripNavigationLayout,
            ),
        [
            resolvedMode,
            series?.tapZoneLayout,
            global.pagedNavigationLayout,
            global.longStripNavigationLayout,
        ],
    );

    const tapInvert = useMemo(
        () =>
            resolveEffectiveTapInvert(
                resolvedMode,
                tapLayout,
                series?.tapInvert,
                global.pagedTapInvert,
                global.longStripTapInvert,
            ),
        [resolvedMode, tapLayout, series?.tapInvert, global.pagedTapInvert, global.longStripTapInvert],
    );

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
        currentIdx >= 0 && currentIdx < orderedChapters.length - 1
            ? orderedChapters[currentIdx + 1]
            : undefined;

    const [fetchPages, { data: pagesData, loading: pagesLoading, error: pagesError }] =
        requestManager.useGetChapterPagesFetch(currentChapter?.id ?? -1);

    const fetchedChapterIdRef = useRef<number | null>(null);
    useEffect(() => {
        if (!currentChapter?.id || fetchedChapterIdRef.current === currentChapter.id) return;
        fetchedChapterIdRef.current = currentChapter.id;
        fetchPages({ variables: { input: { chapterId: currentChapter.id } } }).catch(() => {});
    }, [currentChapter?.id, fetchPages]);

    const fetchedChapterPages = pagesData?.fetchChapterPages;
    const pages =
        currentChapter && fetchedChapterPages?.chapter?.id === currentChapter.id
            ? fetchedChapterPages.pages
            : [];
    const totalPages = pages.length;

    const [currentPage, setCurrentPage] = useState(0);
    const [hudVisible, setHudVisible] = useState<boolean>(
        () => sessionHudVisible ?? global.initialOverlay,
    );
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [chapterListOpen, setChapterListOpen] = useState(false);
    const [modePickerOpen, setModePickerOpen] = useState(false);
    const [pageActionsTargets, setPageActionsTargets] = useState<PageActionTarget[] | null>(null);
    const [retryNonce, setRetryNonce] = useState(0);

    const continuousRef = useRef<ContinuousViewportHandle>(null);
    const pagedRef = useRef<PagedViewportHandle>(null);

    const updateHudVisible = useCallback(
        (next: boolean | ((prev: boolean) => boolean)) => {
            setHudVisible((prev) => {
                const resolved = typeof next === 'function' ? next(prev) : next;
                setSessionHudVisible(resolved);
                return resolved;
            });
        },
        [setSessionHudVisible],
    );

    // Restore page on chapter load
    const restoredChapterRef = useRef<number | null>(null);
    useEffect(() => {
        if (!currentChapter || totalPages === 0) return;
        if (restoredChapterRef.current === currentChapter.id) return;
        restoredChapterRef.current = currentChapter.id;

        const startPage = routeState?.openAtEnd
            ? Math.max(0, totalPages - 1)
            : currentChapter.isRead || currentChapter.lastPageRead >= totalPages
              ? 0
              : Math.max(0, currentChapter.lastPageRead);
        setCurrentPage(startPage);

        if (!isPagedReaderMode(resolvedMode)) {
            if (startPage > 0) {
                window.setTimeout(() => continuousRef.current?.scrollToPage(startPage), 80);
            } else {
                window.scrollTo({ top: 0 });
            }
        }
    }, [currentChapter, totalPages, routeState?.openAtEnd, resolvedMode]);

    // Debounced reading progress persistence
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
            lastSavedRef.current = {
                chapterId: currentChapter.id,
                page: currentPage,
                isRead: isLastPage,
            };
            requestManager
                .updateChapter(currentChapter.id, {
                    lastPageRead: currentPage,
                    isRead: isLastPage ? true : undefined,
                })
                .response.catch(() => {});
        }, 350);

        return () => window.clearTimeout(timer);
    }, [currentChapter?.id, currentPage, totalPages]);

    // Preload upcoming pages in paged mode
    useEffect(() => {
        if (!isPagedReaderMode(resolvedMode) || !pages.length) return;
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
    }, [resolvedMode, currentPage, pages]);

    const gapConfirmingRef = useRef(false);
    const goToChapter = useCallback(
        async (target: ChapterReaderFieldsFragment, openAtEnd = false) => {
            if (gapConfirmingRef.current) return;
            if (currentChapter) {
                const forward = target.sourceOrder >= currentChapter.sourceOrder;
                const higher = forward ? target.chapterNumber : currentChapter.chapterNumber;
                const lower = forward ? currentChapter.chapterNumber : target.chapterNumber;
                const gapCount = getChapterGapCount(higher, lower);
                if (gapCount > 0) {
                    gapConfirmingRef.current = true;
                    setAutoScrollActive(false);
                    try {
                        await Confirmation.show({
                            title: t`Missing chapters`,
                            message: t('Missing chapters warning', { count: gapCount }),
                            actions: {
                                confirm: { title: t`Continue` },
                            },
                        });
                    } catch {
                        gapConfirmingRef.current = false;
                        return;
                    }
                    gapConfirmingRef.current = false;
                }
            }
            navigate(AppRoutes.reader.path(numericMangaId, target.sourceOrder), {
                replace: true,
                state: openAtEnd ? { openAtEnd: true } : undefined,
            });
        },
        [currentChapter, navigate, numericMangaId, setAutoScrollActive, t],
    );

    const handleSeekPage = useCallback(
        (pageIdx: number) => {
            setCurrentPage(pageIdx);
            if (!isPagedReaderMode(resolvedMode)) {
                continuousRef.current?.scrollToPage(pageIdx);
            } else {
                pagedRef.current?.jumpToRawPage(pageIdx);
            }
        },
        [resolvedMode],
    );

    const handleToggleBookmark = useCallback(async () => {
        if (!currentChapter) return;
        try {
            await requestManager.updateChapter(currentChapter.id, {
                isBookmarked: !currentChapter.isBookmarked,
            }).response;
            Notifications.success(t`Bookmark updated`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    }, [currentChapter, t]);

    const handleRetryFailedPages = useCallback(() => {
        setRetryNonce((n) => n + 1);
        if (currentChapter?.id && pagesError) {
            fetchPages({ variables: { input: { chapterId: currentChapter.id } } }).catch(() => {});
        }
    }, [currentChapter?.id, pagesError, fetchPages]);

    const isPaged = isPagedReaderMode(resolvedMode);
    const isVertical = isVerticalReaderMode(resolvedMode);
    const isRtl = isRtlReaderMode(resolvedMode);

    // Tsumiru 1-to-1 Keyboard Shortcuts
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
            if (settingsOpen || chapterListOpen || modePickerOpen || pageActionsTargets) {
                if (e.key === 'Escape') {
                    setSettingsOpen(false);
                    setChapterListOpen(false);
                    setModePickerOpen(false);
                    setPageActionsTargets(null);
                }
                return;
            }

            const key = e.key.toLowerCase();
            if (key === 'escape') {
                e.preventDefault();
                updateHudVisible((v) => !v);
                return;
            }
            if (key === ' ') {
                e.preventDefault();
                if (isVertical) {
                    setAutoScrollActive(!autoScrollActive);
                } else if (e.shiftKey) {
                    pagedRef.current?.stepPrevious();
                } else {
                    pagedRef.current?.stepNext();
                }
                return;
            }
            if ((e.key === '=' || e.key === '+') && isVertical) {
                e.preventDefault();
                const isScrollAuto =
                    resolvedMode === 'webtoon' || resolvedMode === 'continuous_vertical';
                if (isScrollAuto) {
                    updateGlobal({
                        autoScrollIntervalSeconds: Math.max(1, global.autoScrollIntervalSeconds - 1),
                    });
                } else {
                    updateGlobal({
                        autoAdvanceIntervalSeconds: Math.max(
                            1,
                            global.autoAdvanceIntervalSeconds - 1,
                        ),
                    });
                }
                return;
            }
            if (e.key === '-' && isVertical) {
                e.preventDefault();
                const isScrollAuto =
                    resolvedMode === 'webtoon' || resolvedMode === 'continuous_vertical';
                if (isScrollAuto) {
                    updateGlobal({
                        autoScrollIntervalSeconds: Math.min(30, global.autoScrollIntervalSeconds + 1),
                    });
                } else {
                    updateGlobal({
                        autoAdvanceIntervalSeconds: Math.min(
                            30,
                            global.autoAdvanceIntervalSeconds + 1,
                        ),
                    });
                }
                return;
            }

            const stepForward = () => {
                if (isPaged) pagedRef.current?.stepNext();
                else if (!continuousRef.current?.scrollByFraction(1) && nextChapter) {
                    goToChapter(nextChapter, false);
                }
            };
            const stepBackward = () => {
                if (isPaged) pagedRef.current?.stepPrevious();
                else if (!continuousRef.current?.scrollByFraction(-1) && prevChapter) {
                    goToChapter(prevChapter, true);
                }
            };

            if (e.key === 'ArrowLeft' || key === 'a') {
                e.preventDefault();
                if (isRtl) stepForward();
                else stepBackward();
            } else if (e.key === 'ArrowRight' || key === 'd') {
                e.preventDefault();
                if (isRtl) stepBackward();
                else stepForward();
            } else if (e.key === 'ArrowUp' || key === 'w' || e.key === 'PageUp') {
                e.preventDefault();
                stepBackward();
            } else if (e.key === 'ArrowDown' || key === 's' || e.key === 'PageDown') {
                e.preventDefault();
                stepForward();
            } else if (e.key === ',' || key === 'p') {
                e.preventDefault();
                if (prevChapter) goToChapter(prevChapter, true);
            } else if (e.key === '.' || key === 'n') {
                e.preventDefault();
                if (nextChapter) goToChapter(nextChapter, false);
            } else if (e.key === 'Home') {
                e.preventDefault();
                handleSeekPage(0);
            } else if (e.key === 'End' && totalPages > 0) {
                e.preventDefault();
                handleSeekPage(totalPages - 1);
            } else if (key === 'o' && isPaged) {
                const wantDouble = showsDoublePages(
                    global.pageLayout,
                    !isVertical,
                    isLandscape,
                    global.trueDualPageSpread,
                );
                if (wantDouble) {
                    e.preventDefault();
                    const curOffset = series?.offsetDoublePages ?? global.offsetDoublePages;
                    updateSeries(numericMangaId, { offsetDoublePages: !curOffset });
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        settingsOpen,
        chapterListOpen,
        modePickerOpen,
        pageActionsTargets,
        isVertical,
        isPaged,
        isRtl,
        isLandscape,
        resolvedMode,
        autoScrollActive,
        setAutoScrollActive,
        global,
        series?.offsetDoublePages,
        numericMangaId,
        updateGlobal,
        updateSeries,
        updateHudVisible,
        prevChapter,
        nextChapter,
        goToChapter,
        handleSeekPage,
        totalPages,
    ]);

    // Tsumiru background colors
    const bgStyle: React.CSSProperties =
        global.backgroundColor === 'black'
            ? { backgroundColor: '#000000', color: '#ffffff' }
            : global.backgroundColor === 'gray'
              ? { backgroundColor: '#202125', color: '#eef0ff' }
              : global.backgroundColor === 'white'
                ? { backgroundColor: '#ffffff', color: '#111322' }
                : themePreset === 'light'
                  ? { backgroundColor: '#ffffff', color: '#111322' }
                  : { backgroundColor: '#202125', color: '#eef0ff' };

    const isFullscreenViewport = isPaged || !isVertical;

    return (
        <div
            className={`relative flex flex-col select-none ${
                isFullscreenViewport ? 'h-dvh overflow-hidden' : 'min-h-dvh'
            } ${
                global.ignoreSafeArea
                    ? ''
                    : 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]'
            }`}
            style={bgStyle}
        >
            <main className={isFullscreenViewport ? 'min-h-0 flex-1' : 'flex-1'}>
                {chaptersLoading || (pagesLoading && !pages.length) ? (
                    <div className="flex h-full min-h-[70dvh] items-center justify-center">
                        <LoadingPlaceholder label={t`Loading pages...`} />
                    </div>
                ) : pagesError ? (
                    <div className="flex h-full min-h-[70dvh] flex-col items-center justify-center gap-3 px-4 text-center">
                        <p className="text-sm text-rose-400">{t`Failed to load chapter pages.`}</p>
                        <button
                            type="button"
                            onClick={handleRetryFailedPages}
                            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
                        >
                            <RotateCw className="h-4 w-4" />
                            {t`Retry`}
                        </button>
                    </div>
                ) : isPaged ? (
                    <PagedViewport
                        ref={pagedRef}
                        mangaId={numericMangaId}
                        pages={pages}
                        currentPage={currentPage}
                        resolvedMode={resolvedMode}
                        tapLayout={tapLayout}
                        tapInvert={tapInvert}
                        isLandscape={isLandscape}
                        hudVisible={hudVisible}
                        retryNonce={retryNonce}
                        onPageChange={setCurrentPage}
                        onToggleHud={() => updateHudVisible((v) => !v)}
                        onNextBoundary={() => {
                            if (nextChapter && global.swipeChapterToggle) {
                                goToChapter(nextChapter, false);
                            }
                        }}
                        onPreviousBoundary={() => {
                            if (prevChapter && global.swipeChapterToggle) {
                                goToChapter(prevChapter, true);
                            }
                        }}
                        onLongPressPages={(slotPages) => {
                            setPageActionsTargets(
                                slotPages.map((p) => ({ index: p.pageIndex, url: p.url })),
                            );
                        }}
                    />
                ) : (
                    <ContinuousViewport
                        ref={continuousRef}
                        mangaId={numericMangaId}
                        pages={pages}
                        currentChapter={currentChapter}
                        prevChapter={prevChapter}
                        nextChapter={nextChapter}
                        currentPage={currentPage}
                        resolvedMode={resolvedMode}
                        tapLayout={tapLayout}
                        tapInvert={tapInvert}
                        hudVisible={hudVisible}
                        retryNonce={retryNonce}
                        onPageChange={setCurrentPage}
                        onToggleHud={() => updateHudVisible((v) => !v)}
                        onHideHud={() => updateHudVisible(false)}
                        onGoChapter={(ch, openAtEnd) => goToChapter(ch, openAtEnd)}
                        onLongPressPage={(idx) => {
                            const url = pages[idx];
                            if (url) setPageActionsTargets([{ index: idx, url }]);
                        }}
                    />
                )}
            </main>

            {/* Color filters, flash anti-ghosting, and tap-zone hint overlays */}
            <ReaderColorOverlays />
            <ReaderFlashOverlay currentIndex={currentPage} />
            <TapZonesOverlay
                layout={tapLayout}
                tapInvert={tapInvert}
                smallerTapZones={global.smallerTapZones}
                triggerKey={`${resolvedMode}-${tapLayout}-${tapInvert}-${global.smallerTapZones}`}
                alwaysShow={global.showTapZonesOverlay}
                unseen={global.tapZonesOverlayUnseen}
                onSeen={() => updateGlobal({ tapZonesOverlayUnseen: false })}
            />

            {/* Tsumiru-parity Chrome */}
            <ReaderChrome
                manga={manga}
                chapter={currentChapter}
                currentPage={currentPage}
                totalPages={totalPages}
                hudVisible={hudVisible}
                resolvedMode={resolvedMode}
                isLandscape={isLandscape}
                isMobileScreen={!isLandscape}
                hasPrevChapter={Boolean(prevChapter)}
                hasNextChapter={Boolean(nextChapter)}
                onBack={() => navigate(-1)}
                onToggleBookmark={handleToggleBookmark}
                onRetryFailedPages={handleRetryFailedPages}
                onSeekPage={handleSeekPage}
                onPreviousChapter={() => prevChapter && goToChapter(prevChapter, true)}
                onNextChapter={() => nextChapter && goToChapter(nextChapter, false)}
                onOpenChapterList={() => setChapterListOpen(true)}
                onOpenModePicker={() => setModePickerOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
            />

            {/* Sheets */}
            <ReaderChapterListSheet
                open={chapterListOpen}
                onOpenChange={setChapterListOpen}
                chapters={orderedChapters}
                currentChapterId={currentChapter?.id}
                onSelectChapter={(ch) => goToChapter(ch, false)}
            />

            <ReaderModeQuickSheet
                open={modePickerOpen}
                onOpenChange={setModePickerOpen}
                value={series?.readingMode ?? 'default'}
                onChange={(readingMode) => updateSeries(numericMangaId, { readingMode })}
            />

            <ReaderPageActionsSheet
                open={pageActionsTargets !== null}
                onOpenChange={(open) => {
                    if (!open) setPageActionsTargets(null);
                }}
                pages={pageActionsTargets ?? []}
            />

            <ReaderSettingsSheet
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
                mangaId={numericMangaId}
                resolvedMode={resolvedMode}
            />
        </div>
    );
}
