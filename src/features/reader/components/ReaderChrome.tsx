import { useEffect, useRef, useState } from 'react';
import {
    ArrowLeft,
    ArrowLeftRight,
    Bookmark,
    BookOpen,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Columns2,
    Crop,
    ExternalLink,
    FileText,
    Globe,
    ListOrdered,
    Maximize2,
    Minus,
    MoreVertical,
    Plus,
    RotateCw,
    Settings2,
    Share2,
} from 'lucide-react';
import type {
    ChapterReaderFieldsFragment,
    GetMangaReaderQuery,
} from '@/lib/graphql/generated/graphql.ts';
import { BrandPageSeekBar } from '@/features/reader/components/BrandPageSeekBar.tsx';
import {
    isPagedReaderMode,
    isRtlReaderMode,
    isVerticalReaderMode,
    showsDoublePages,
    useReaderSettingsStore,
    type ResolvedReadingMode,
} from '@/features/reader/settings/readerSettingsStore.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { useLingui } from '@/i18n/index.ts';

interface ReaderChromeProps {
    manga?: GetMangaReaderQuery['manga'] | null;
    chapter: ChapterReaderFieldsFragment | undefined;
    currentPage: number;
    totalPages: number;
    hudVisible: boolean;
    resolvedMode: ResolvedReadingMode;
    isLandscape: boolean;
    isMobileScreen: boolean;
    hasPrevChapter: boolean;
    hasNextChapter: boolean;
    onBack: () => void;
    onToggleBookmark: () => void;
    onRetryFailedPages: () => void;
    onSeekPage: (pageIndex: number) => void;
    onPreviousChapter: () => void;
    onNextChapter: () => void;
    onOpenChapterList: () => void;
    onOpenModePicker: () => void;
    onOpenSettings: () => void;
}

function useMediaLandscapePhone() {
    const [isLandscapePhone, setIsLandscapePhone] = useState(false);
    useEffect(() => {
        const update = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            setIsLandscapePhone(Math.min(w, h) < 600 && w > h);
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return isLandscapePhone;
}

export function ReaderChrome({
    manga,
    chapter,
    currentPage,
    totalPages,
    hudVisible,
    resolvedMode,
    isLandscape,
    hasPrevChapter,
    hasNextChapter,
    onBack,
    onToggleBookmark,
    onRetryFailedPages,
    onSeekPage,
    onPreviousChapter,
    onNextChapter,
    onOpenChapterList,
    onOpenModePicker,
    onOpenSettings,
}: ReaderChromeProps) {
    const { t } = useLingui();
    const mangaId = manga?.id ?? 0;

    const global = useReaderSettingsStore((s) => s.global);
    const series = useReaderSettingsStore((s) => s.series[mangaId]);
    const autoScrollActive = useReaderSettingsStore((s) => s.autoScrollActive);
    const setAutoScrollActive = useReaderSettingsStore((s) => s.setAutoScrollActive);
    const filterPreviewActive = useReaderSettingsStore((s) => s.filterPreviewActive);
    const updateGlobal = useReaderSettingsStore((s) => s.updateGlobal);
    const updateSeries = useReaderSettingsStore((s) => s.updateSeries);

    const [utilsExpanded, setUtilsExpanded] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const isLandscapePhone = useMediaLandscapePhone();
    const isVertical = isVerticalReaderMode(resolvedMode);
    const isPaged = isPagedReaderMode(resolvedMode);
    const isRtl = isRtlReaderMode(resolvedMode);

    const showSideSeekBar =
        isVertical &&
        !global.forceHorizontalSeekbar &&
        (!isLandscapePhone || global.landscapeVerticalSeekbar);
    const useBottomSeekBar = !showSideSeekBar;

    const isScrollAutoMode =
        resolvedMode === 'webtoon' || resolvedMode === 'continuous_vertical';
    const intervalSeconds = isScrollAutoMode
        ? global.autoScrollIntervalSeconds
        : global.autoAdvanceIntervalSeconds;

    const stepAutoInterval = (delta: number) => {
        const next = Math.max(1, Math.min(30, intervalSeconds + delta));
        if (isScrollAutoMode) {
            updateGlobal({ autoScrollIntervalSeconds: next });
        } else {
            updateGlobal({ autoAdvanceIntervalSeconds: next });
        }
    };

    const effectiveVisible = hudVisible && !filterPreviewActive;

    useEffect(() => {
        if (!effectiveVisible) setMenuOpen(false);
    }, [effectiveVisible]);

    useEffect(() => {
        if (!menuOpen) return;
        const onDown = (e: PointerEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        window.addEventListener('pointerdown', onDown);
        return () => window.removeEventListener('pointerdown', onDown);
    }, [menuOpen]);

    const realUrl = chapter?.realUrl?.trim() || '';
    const cropActive = isPaged ? global.cropBorders : global.cropBordersWebtoon;
    const wantDouble = showsDoublePages(
        global.pageLayout,
        !isVertical,
        isLandscape,
        global.trueDualPageSpread,
    );
    const offsetDouble = series?.offsetDoublePages ?? global.offsetDoublePages;

    const handleShareLink = async () => {
        setMenuOpen(false);
        if (!realUrl) return;
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({ title: chapter?.name ?? manga?.title ?? 'Suwayomi', url: realUrl });
                return;
            } catch {
                // Fall back to clipboard
            }
        }
        try {
            await navigator.clipboard.writeText(realUrl);
            Notifications.success(t`Copied to clipboard`);
        } catch {
            Notifications.error(t`Could not copy to clipboard`);
        }
    };

    const leadingChapterAction = isRtl ? onNextChapter : onPreviousChapter;
    const leadingChapterDisabled = isRtl ? !hasNextChapter : !hasPrevChapter;
    const trailingChapterAction = isRtl ? onPreviousChapter : onNextChapter;
    const trailingChapterDisabled = isRtl ? !hasPrevChapter : !hasNextChapter;

    return (
        <>
            {/* Persistent bottom page pill when HUD is hidden */}
            {global.showPageNumber && totalPages > 0 && (
                <div
                    aria-hidden={effectiveVisible}
                    className={`pointer-events-none fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-xl border border-border/50 bg-surface/90 px-3 py-1 text-xs font-semibold tabular-nums text-fg shadow-md backdrop-blur-md transition-opacity duration-200 ${
                        !effectiveVisible && !filterPreviewActive ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    {currentPage + 1} / {totalPages}
                </div>
            )}

            {/* Top Chrome: floating ReaderTopBar + collapsible ReaderUtilsBar */}
            <header
                className={`pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-[calc(0.5rem+env(safe-area-inset-top,0px)+min(env(safe-area-inset-top,0px),0.25rem))] text-fg transition-[transform,opacity] duration-200 ease-out sm:px-4 ${
                    effectiveVisible
                        ? 'translate-y-0 opacity-100'
                        : '-translate-y-full opacity-0'
                }`}
            >
                <div className="pointer-events-auto mx-auto max-w-2xl rounded-[26px] border border-border bg-surface/85 shadow-xl backdrop-blur-2xl backdrop-saturate-150">
                <div className="relative z-10 flex h-13 items-center justify-between gap-1 px-1.5 sm:px-3">
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label={t`Back`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>

                    <div className="min-w-0 flex-1 px-1">
                        <div className="truncate text-sm font-semibold text-fg">
                            {manga?.title ?? 'Suwayomi'}
                        </div>
                        <div className="truncate text-xs text-muted">
                            {chapter?.name ?? t`Loading chapter...`}
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                        {realUrl && (
                            <a
                                href={realUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={t`Open in browser`}
                                className="flex h-11 w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                            >
                                <Globe className="h-5 w-5" />
                            </a>
                        )}

                        <button
                            type="button"
                            onClick={onToggleBookmark}
                            disabled={!chapter}
                            aria-label={t`Bookmark chapter`}
                            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-surface-hover disabled:opacity-40 ${
                                chapter?.isBookmarked ? 'text-accent' : 'text-fg'
                            }`}
                        >
                            <Bookmark
                                className={`h-5 w-5 ${chapter?.isBookmarked ? 'fill-accent' : ''}`}
                            />
                        </button>

                        <div ref={menuRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setMenuOpen((v) => !v)}
                                aria-label={t`More`}
                                aria-expanded={menuOpen}
                                className="flex h-11 w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                            >
                                <MoreVertical className="h-5 w-5" />
                            </button>

                            {menuOpen && (
                                <div className="absolute top-11 right-0 z-50 w-48 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-2xl">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            onRetryFailedPages();
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-fg hover:bg-surface-hover"
                                    >
                                        <RotateCw className="h-4 w-4 text-muted" />
                                        <span>{t`Retry failed pages`}</span>
                                    </button>
                                    {realUrl && (
                                        <>
                                            <a
                                                href={realUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                onClick={() => setMenuOpen(false)}
                                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-fg hover:bg-surface-hover"
                                            >
                                                <ExternalLink className="h-4 w-4 text-muted" />
                                                <span>{t`Open in browser`}</span>
                                            </a>
                                            <button
                                                type="button"
                                                onClick={handleShareLink}
                                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-fg hover:bg-surface-hover"
                                            >
                                                <Share2 className="h-4 w-4 text-muted" />
                                                <span>{t`Share link`}</span>
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Collapsible ReaderUtilsBar */}
                <div
                    aria-hidden={!utilsExpanded}
                    inert={!utilsExpanded ? true : undefined}
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                        utilsExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                >
                    <div className="overflow-hidden">
                        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 border-t border-border/40 px-4 py-2">
                            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-fg">
                                <input
                                    type="checkbox"
                                    checked={autoScrollActive}
                                    onChange={(e) => setAutoScrollActive(e.target.checked)}
                                    className="h-4 w-4 accent-accent"
                                />
                                <span>{isScrollAutoMode ? t`Auto-scroll` : t`Auto-advance`}</span>
                            </label>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => stepAutoInterval(-1)}
                                    disabled={intervalSeconds <= 1}
                                    aria-label="Decrease interval"
                                    className="rounded-lg bg-surface-elevated p-1.5 text-fg hover:bg-surface-hover disabled:opacity-40"
                                >
                                    <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-9 text-center text-xs font-semibold tabular-nums text-fg">
                                    {intervalSeconds}s
                                </span>
                                <button
                                    type="button"
                                    onClick={() => stepAutoInterval(1)}
                                    disabled={intervalSeconds >= 30}
                                    aria-label="Increase interval"
                                    className="rounded-lg bg-surface-elevated p-1.5 text-fg hover:bg-surface-hover disabled:opacity-40"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setUtilsExpanded((v) => !v)}
                    aria-label={utilsExpanded ? 'Collapse auto-scroll controls' : 'Expand auto-scroll controls'}
                    className="flex h-6 w-full items-center justify-center text-muted hover:text-fg"
                >
                    {utilsExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                    ) : (
                        <ChevronDown className="h-4 w-4" />
                    )}
                </button>
                </div>
            </header>

            {/* Vertical Side Seekbar (fades only to avoid fighting seek gestures) */}
            {showSideSeekBar && totalPages > 0 && (
                <div
                    className={`fixed z-30 flex w-12 flex-col items-center gap-2 transition-opacity duration-200 ${
                        global.leftHandedVerticalSeekbar
                            ? 'left-[calc(0.5rem+env(safe-area-inset-left))]'
                            : 'right-[calc(0.5rem+env(safe-area-inset-right))]'
                    } ${
                        utilsExpanded
                            ? 'top-[calc(8rem+env(safe-area-inset-top,0px)+min(env(safe-area-inset-top,0px),0.25rem))]'
                            : 'top-[calc(5.75rem+env(safe-area-inset-top,0px)+min(env(safe-area-inset-top,0px),0.25rem))]'
                    } bottom-[calc(4.75rem+env(safe-area-inset-bottom))] ${
                        effectiveVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
                    }`}
                >
                    <button
                        type="button"
                        disabled={!hasPrevChapter}
                        onClick={onPreviousChapter}
                        aria-label={t`Previous Chapter`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface/80 text-fg shadow-lg backdrop-blur-2xl backdrop-saturate-150 hover:bg-surface-hover disabled:opacity-35"
                    >
                        <ChevronUp className="h-5 w-5" />
                    </button>

                    <BrandPageSeekBar
                        axis="vertical"
                        currentValue={currentPage}
                        maxValue={totalPages}
                        onChanged={onSeekPage}
                        className="min-h-0 flex-1"
                    />

                    <button
                        type="button"
                        disabled={!hasNextChapter}
                        onClick={onNextChapter}
                        aria-label={t`Next Chapter`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface/80 text-fg shadow-lg backdrop-blur-2xl backdrop-saturate-150 hover:bg-surface-hover disabled:opacity-35"
                    >
                        <ChevronDown className="h-5 w-5" />
                    </button>
                </div>
            )}

            {/* Bottom Controls: Floating horizontal seekbar row + Action Bar */}
            <footer
                className={`isolate fixed inset-x-0 bottom-0 z-30 transition-[transform,opacity] duration-200 ease-out ${
                    effectiveVisible
                        ? 'translate-y-0 opacity-100'
                        : 'pointer-events-none translate-y-full opacity-0'
                }`}
            >
                {useBottomSeekBar && totalPages > 0 && (
                    <div className="mx-auto mb-2 flex max-w-xl items-center gap-2 px-3">
                        <button
                            type="button"
                            disabled={leadingChapterDisabled}
                            onClick={leadingChapterAction}
                            aria-label={isRtl ? t`Next Chapter` : t`Previous Chapter`}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface/80 text-fg shadow-lg backdrop-blur-2xl backdrop-saturate-150 hover:bg-surface-hover disabled:opacity-35"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>

                        <BrandPageSeekBar
                            axis="horizontal"
                            currentValue={currentPage}
                            maxValue={totalPages}
                            inverted={isRtl}
                            onChanged={onSeekPage}
                        />

                        <button
                            type="button"
                            disabled={trailingChapterDisabled}
                            onClick={trailingChapterAction}
                            aria-label={isRtl ? t`Previous Chapter` : t`Next Chapter`}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface/80 text-fg shadow-lg backdrop-blur-2xl backdrop-saturate-150 hover:bg-surface-hover disabled:opacity-35"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                )}

                <div className="border-t border-border bg-surface/85 px-3 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-fg backdrop-blur-2xl backdrop-saturate-150">
                    <div className="mx-auto flex max-w-xl items-center justify-evenly gap-1">
                        <button
                            type="button"
                            onClick={onOpenChapterList}
                            aria-label={t`Chapter list`}
                            className="flex h-11 min-w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                        >
                            <ListOrdered className="h-5 w-5" />
                        </button>

                        <button
                            type="button"
                            onClick={onOpenModePicker}
                            aria-label={t`Reading mode`}
                            className="flex h-11 min-w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                        >
                            {isScrollAutoMode ? (
                                <Globe className="h-5 w-5" />
                            ) : (
                                <BookOpen className="h-5 w-5" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                isPaged
                                    ? updateGlobal({ cropBorders: !global.cropBorders })
                                    : updateGlobal({ cropBordersWebtoon: !global.cropBordersWebtoon })
                            }
                            aria-label={t`Crop borders`}
                            className={`flex h-11 min-w-11 items-center justify-center rounded-xl transition-colors hover:bg-surface-hover ${
                                cropActive ? 'bg-accent-soft text-accent' : 'text-fg'
                            }`}
                        >
                            {cropActive ? (
                                <Crop className="h-5 w-5" />
                            ) : (
                                <Maximize2 className="h-5 w-5" />
                            )}
                        </button>

                        {isPaged && !global.dualPageSplitPaged && (
                            <button
                                type="button"
                                onClick={() => {
                                    const next =
                                        global.pageLayout === 'double' ? 'single' : 'double';
                                    updateGlobal({ pageLayout: next });
                                }}
                                aria-label={t`Page layout`}
                                className={`flex h-11 min-w-11 items-center justify-center rounded-xl transition-colors hover:bg-surface-hover ${
                                    global.pageLayout === 'double'
                                        ? 'bg-accent-soft text-accent'
                                        : 'text-fg'
                                }`}
                            >
                                {global.pageLayout === 'single' ? (
                                    <FileText className="h-5 w-5" />
                                ) : global.pageLayout === 'double' ? (
                                    <BookOpen className="h-5 w-5" />
                                ) : (
                                    <Columns2 className="h-5 w-5" />
                                )}
                            </button>
                        )}

                        {isPaged && wantDouble && !global.dualPageSplitPaged && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateSeries(mangaId, { offsetDoublePages: !offsetDouble })
                                }
                                aria-label={t`Offset double pages`}
                                className={`flex h-11 min-w-11 items-center justify-center rounded-xl transition-colors hover:bg-surface-hover ${
                                    offsetDouble ? 'bg-accent-soft text-accent' : 'text-fg'
                                }`}
                            >
                                <ArrowLeftRight className="h-5 w-5" />
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onOpenSettings}
                            aria-label={t`Reader Settings`}
                            className="flex h-11 min-w-11 items-center justify-center rounded-xl text-fg hover:bg-surface-hover"
                        >
                            <Settings2 className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </footer>
        </>
    );
}
