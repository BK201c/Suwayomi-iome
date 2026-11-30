import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { ReaderPageImage } from '@/features/reader/components/ReaderPageImage.tsx';
import {
    getChapterGapCount,
    isHorizontalReaderMode,
    isRtlReaderMode,
    useReaderSettingsStore,
    type ResolvedReadingMode,
} from '@/features/reader/settings/readerSettingsStore.ts';
import {
    getTapActionForPoint,
    type ResolvedTapZoneLayout,
} from '@/features/reader/tap-zones/tapZones.ts';
import type { TsumiruTapInvert } from '@/features/reader/settings/readerSettingsStore.ts';
import type { ChapterReaderFieldsFragment } from '@/lib/graphql/generated/graphql.ts';
import { useLingui } from '@/i18n/index.ts';

export interface ContinuousViewportHandle {
    scrollToPage: (pageIndex: number) => void;
    scrollByFraction: (direction: 1 | -1) => boolean;
}

interface ContinuousViewportProps {
    ref?: React.Ref<ContinuousViewportHandle>;
    mangaId: number;
    pages: string[];
    currentChapter?: ChapterReaderFieldsFragment;
    prevChapter?: ChapterReaderFieldsFragment;
    nextChapter?: ChapterReaderFieldsFragment;
    currentPage: number;
    resolvedMode: ResolvedReadingMode;
    tapLayout: ResolvedTapZoneLayout;
    tapInvert: TsumiruTapInvert;
    hudVisible: boolean;
    retryNonce: number;
    onPageChange: (pageIndex: number) => void;
    onToggleHud: () => void;
    onHideHud: () => void;
    onGoChapter: (chapter: ChapterReaderFieldsFragment, openAtEnd?: boolean) => void;
    onLongPressPage: (pageIndex: number) => void;
}

export function ContinuousViewport({
    ref,
    mangaId,
    pages,
    currentChapter,
    prevChapter,
    nextChapter,
    currentPage,
    resolvedMode,
    tapLayout,
    tapInvert,
    hudVisible,
    retryNonce,
    onPageChange,
    onToggleHud,
    onHideHud,
    onGoChapter,
    onLongPressPage,
}: ContinuousViewportProps) {
    const { t } = useLingui();
    const global = useReaderSettingsStore((s) => s.global);
    const series = useReaderSettingsStore((s) => s.series[mangaId]);
    const autoScrollActive = useReaderSettingsStore((s) => s.autoScrollActive);
    const setAutoScrollActive = useReaderSettingsStore((s) => s.setAutoScrollActive);

    const isHorizontal = isHorizontalReaderMode(resolvedMode);
    const isRtl = isRtlReaderMode(resolvedMode);
    const sidePadding = series?.sidePadding ?? global.sidePadding;

    const scrollerRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const [zoomScale, setZoomScale] = useState(1);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });

    // User drag tracking for >31px HUD auto-hide & long-press / tap disambiguation
    const isUserDraggingRef = useRef(false);
    const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const dragAccumRef = useRef(0);
    const longPressTimerRef = useRef<number | null>(null);
    const tapDelayTimerRef = useRef<number | null>(null);
    const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

    // Pinch state
    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const pinchStartDistRef = useRef<number | null>(null);
    const pinchStartScaleRef = useRef(1);
    const panDragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

    const clearLongPress = () => {
        if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    };

    const scrollToPage = useCallback(
        (pageIndex: number) => {
            const el = itemRefs.current[pageIndex];
            if (!el) return;
            el.scrollIntoView({
                behavior: global.animatePageTransitions ? 'smooth' : 'instant',
                block: isHorizontal ? 'nearest' : 'start',
                inline: isHorizontal ? 'start' : 'nearest',
            });
        },
        [global.animatePageTransitions, isHorizontal],
    );

    const scrollByFraction = useCallback(
        (direction: 1 | -1): boolean => {
            const scroller = isHorizontal ? scrollerRef.current : document.documentElement;
            if (!scroller) return false;

            const viewport = isHorizontal ? scroller.clientWidth : window.innerHeight;
            const delta = viewport * global.readerScrollAmount * direction * (isHorizontal && isRtl ? -1 : 1);

            if (isHorizontal) {
                const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
                const cur = scroller.scrollLeft;
                const atStart = isRtl ? cur >= -2 : cur <= 2;
                const atEnd = isRtl ? Math.abs(cur) >= maxScroll - 2 : cur >= maxScroll - 2;
                if (direction === -1 && atStart) return false;
                if (direction === 1 && atEnd) return false;
                scroller.scrollBy({
                    left: delta,
                    behavior: global.animatePageTransitions ? 'smooth' : 'instant',
                });
                return true;
            }

            const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            if (direction === -1 && window.scrollY <= 2) return false;
            if (direction === 1 && window.scrollY >= maxScrollY - 2) return false;
            window.scrollBy({
                top: viewport * global.readerScrollAmount * direction,
                behavior: global.animatePageTransitions ? 'smooth' : 'instant',
            });
            return true;
        },
        [isHorizontal, isRtl, global.readerScrollAmount, global.animatePageTransitions],
    );

    useImperativeHandle(ref, () => ({ scrollToPage, scrollByFraction }), [
        scrollToPage,
        scrollByFraction,
    ]);

    // Observe visible page index
    useEffect(() => {
        if (pages.length === 0) return;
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
                if (bestIdx >= 0) onPageChange(bestIdx);
            },
            {
                root: isHorizontal ? scrollerRef.current : null,
                threshold: [0.15, 0.5, 0.85],
            },
        );
        itemRefs.current.forEach((el) => {
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [pages, isHorizontal, onPageChange]);

    // Auto-scroll engine (smooth rAF for vertical modes, stepped interval otherwise)
    useEffect(() => {
        if (!autoScrollActive || hudVisible) return;

        if (!isHorizontal && global.smoothAutoScroll) {
            let rafId = 0;
            let lastTime = performance.now();
            const tick = (now: number) => {
                const dtMs = Math.min(100, now - lastTime);
                lastTime = now;
                if (!isUserDraggingRef.current) {
                    const pxPerMs = window.innerHeight / (global.autoScrollIntervalSeconds * 1000);
                    const maxScrollY = Math.max(
                        0,
                        document.documentElement.scrollHeight - window.innerHeight,
                    );
                    if (window.scrollY >= maxScrollY - 1) {
                        setAutoScrollActive(false);
                        return;
                    }
                    window.scrollBy(0, pxPerMs * dtMs);
                }
                rafId = window.requestAnimationFrame(tick);
            };
            rafId = window.requestAnimationFrame(tick);
            return () => window.cancelAnimationFrame(rafId);
        }

        const timer = window.setInterval(() => {
            if (isUserDraggingRef.current) return;
            const moved = scrollByFraction(1);
            if (!moved) {
                if (nextChapter && global.swipeChapterToggle) {
                    onGoChapter(nextChapter, false);
                } else {
                    setAutoScrollActive(false);
                }
            }
        }, global.autoScrollIntervalSeconds * 1000);

        return () => window.clearInterval(timer);
    }, [
        autoScrollActive,
        hudVisible,
        isHorizontal,
        global.smoothAutoScroll,
        global.autoScrollIntervalSeconds,
        global.swipeChapterToggle,
        scrollByFraction,
        nextChapter,
        onGoChapter,
        setAutoScrollActive,
    ]);

    const handleNavigationStep = useCallback(
        (dir: 1 | -1) => {
            const moved = scrollByFraction(dir);
            if (!moved && global.swipeChapterToggle) {
                if (dir === 1 && nextChapter) onGoChapter(nextChapter, false);
                if (dir === -1 && prevChapter) onGoChapter(prevChapter, true);
            }
        },
        [scrollByFraction, global.swipeChapterToggle, nextChapter, prevChapter, onGoChapter],
    );

    const handleTapAt = useCallback(
        (clientX: number, clientY: number) => {
            const action = getTapActionForPoint(
                clientX,
                clientY,
                window.innerWidth,
                window.innerHeight,
                tapLayout,
                tapInvert,
                global.smallerTapZones,
            );
            if (action === 'menu') onToggleHud();
            else if (action === 'next') handleNavigationStep(1);
            else handleNavigationStep(-1);
        },
        [tapLayout, tapInvert, global.smallerTapZones, onToggleHud, handleNavigationStep],
    );

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button, a, input, select')) return;

        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        isUserDraggingRef.current = true;
        dragAccumRef.current = 0;

        if (activePointersRef.current.size === 2 && global.longStripPinchToZoom) {
            clearLongPress();
            const pts = [...activePointersRef.current.values()];
            pinchStartDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            pinchStartScaleRef.current = zoomScale;
            return;
        }

        dragStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
        if (zoomScale > 1.01) {
            panDragStartRef.current = { x: e.clientX, y: e.clientY, ox: panOffset.x, oy: panOffset.y };
        }

        if (global.readWithLongTap) {
            const pageEl = (e.target as HTMLElement).closest('[data-page-index]') as HTMLElement | null;
            const idx = pageEl ? Number(pageEl.dataset.pageIndex ?? currentPage) : currentPage;
            clearLongPress();
            longPressTimerRef.current = window.setTimeout(() => {
                onLongPressPage(idx);
                dragStartRef.current = null;
            }, 480);
        }
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (activePointersRef.current.has(e.pointerId)) {
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (activePointersRef.current.size === 2 && pinchStartDistRef.current && global.longStripPinchToZoom) {
            const pts = [...activePointersRef.current.values()];
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const minScale = global.longStripDisableZoomOut ? 1 : 0.5;
            const nextScale = Math.max(minScale, Math.min(5, pinchStartScaleRef.current * (dist / pinchStartDistRef.current)));
            setZoomScale(nextScale);
            if (nextScale <= 1.01) setPanOffset({ x: 0, y: 0 });
            return;
        }

        if (!dragStartRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        const dist = Math.hypot(dx, dy);
        dragAccumRef.current = Math.max(dragAccumRef.current, dist);

        if (dist > 14) {
            clearLongPress();
        }
        // Matches Tsumiru's _kHideMenuOnScrollThreshold = 31px
        if (dist > 31 && hudVisible) {
            onHideHud();
        }
        if (panDragStartRef.current && zoomScale > 1.01) {
            const maxX = ((zoomScale - 1) * window.innerWidth) / 2;
            const nx = Math.max(-maxX, Math.min(maxX, panDragStartRef.current.ox + dx));
            setPanOffset((prev) => ({ ...prev, x: nx }));
        }
    };

    const onPointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
        activePointersRef.current.delete(e.pointerId);
        if (activePointersRef.current.size < 2) {
            pinchStartDistRef.current = null;
        }
        isUserDraggingRef.current = false;
        panDragStartRef.current = null;
        clearLongPress();

        const start = dragStartRef.current;
        dragStartRef.current = null;
        if (!start || e.type === 'pointercancel') return;

        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
        if (dist > 18) return;

        const now = performance.now();
        const prevTap = lastTapRef.current;

        if (global.longStripDoubleTapToZoom) {
            if (prevTap && now - prevTap.time < 280 && Math.hypot(e.clientX - prevTap.x, e.clientY - prevTap.y) < 36) {
                if (tapDelayTimerRef.current !== null) {
                    window.clearTimeout(tapDelayTimerRef.current);
                    tapDelayTimerRef.current = null;
                }
                lastTapRef.current = null;
                if (zoomScale > 1.05) {
                    setZoomScale(1);
                    setPanOffset({ x: 0, y: 0 });
                } else {
                    setZoomScale(2.5);
                }
                return;
            }
            lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
            tapDelayTimerRef.current = window.setTimeout(() => {
                tapDelayTimerRef.current = null;
                handleTapAt(e.clientX, e.clientY);
            }, 260);
            return;
        }

        handleTapAt(e.clientX, e.clientY);
    };

    // Webtoon column width constraint
    const getColumnStyle = (): React.CSSProperties => {
        if (isHorizontal) return {};
        if (global.webtoonScaleType === 'original') {
            return { width: 'fit-content', maxWidth: '100%' };
        }
        const widthLimit = global.longStripWidthLimitUsePixels
            ? `${global.longStripWidthLimitPx}px`
            : `${global.longStripWidthLimitPercent}%`;

        const ratioMaxWidth: Record<string, string | undefined> = {
            fit_screen: undefined,
            ratio_4_3: 'calc(100dvh * 3 / 4)',
            ratio_3_2: 'calc(100dvh * 2 / 3)',
            ratio_16_9: 'calc(100dvh * 9 / 16)',
            ratio_20_9: 'calc(100dvh * 9 / 20)',
        };
        const rMax = ratioMaxWidth[global.webtoonScaleType];
        const maxWidth = rMax ? `min(${widthLimit}, ${rMax})` : widthLimit;
        return { width: '100%', maxWidth };
    };

    const paddingStyle: React.CSSProperties = isHorizontal
        ? {
              paddingTop: `${sidePadding * 100}dvh`,
              paddingBottom: `${sidePadding * 100}dvh`,
          }
        : {
              paddingLeft: `${sidePadding * 100}vw`,
              paddingRight: `${sidePadding * 100}vw`,
          };

    const gapCount =
        currentChapter && nextChapter
            ? getChapterGapCount(nextChapter.chapterNumber, currentChapter.chapterNumber)
            : 0;
    const showTransitionCard = global.alwaysShowChapterTransition || gapCount > 0;

    return (
        <div
            ref={scrollerRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUpOrCancel}
            onPointerCancel={onPointerUpOrCancel}
            onContextMenu={(e) => {
                if (global.readWithLongTap) e.preventDefault();
            }}
            className={
                isHorizontal
                    ? `flex h-full w-full overflow-x-auto overflow-y-hidden ${
                          isRtl ? 'flex-row-reverse' : 'flex-row'
                      }`
                    : 'w-full overflow-x-hidden'
            }
            style={{
                touchAction: zoomScale > 1.01 ? 'none' : isHorizontal ? 'pan-x' : 'pan-y',
            }}
        >
            <div
                className={
                    isHorizontal
                        ? `flex h-full items-center ${isRtl ? 'flex-row-reverse' : 'flex-row'}`
                        : 'mx-auto flex flex-col items-center'
                }
                style={{
                    ...getColumnStyle(),
                    ...paddingStyle,
                    gap: resolvedMode === 'continuous_vertical' ? '16px' : '0px',
                    transform:
                        zoomScale !== 1 || panOffset.x !== 0
                            ? `translate3d(${panOffset.x}px, 0, 0) scale(${zoomScale})`
                            : undefined,
                    transformOrigin: 'center top',
                    transition: pinchStartDistRef.current ? undefined : 'transform 150ms ease-out',
                }}
            >
                {pages.map((url, idx) => (
                    <div
                        key={`${currentChapter?.id}-${idx}`}
                        ref={(el) => {
                            itemRefs.current[idx] = el;
                        }}
                        data-page-index={idx}
                        className={
                            isHorizontal
                                ? 'flex h-full shrink-0 items-center justify-center'
                                : 'w-full'
                        }
                    >
                        <ReaderPageImage
                            url={url}
                            index={idx}
                            eager={idx < 3}
                            retryNonce={retryNonce}
                            cropBorders={global.cropBordersWebtoon}
                            className={
                                isHorizontal
                                    ? 'block h-full w-auto max-w-none select-none object-contain'
                                    : global.webtoonScaleType === 'original'
                                      ? 'mx-auto block h-auto w-auto max-w-full select-none'
                                      : 'mx-auto block h-auto w-full select-none'
                            }
                        />
                    </div>
                ))}

                {/* Chapter transition card */}
                <div
                    className={`flex shrink-0 flex-col items-center justify-center gap-3 px-4 py-8 text-center ${
                        isHorizontal ? 'h-full w-72' : 'mt-4 w-full max-w-md pb-20'
                    }`}
                >
                    {showTransitionCard ? (
                        <div className="w-full space-y-3 rounded-3xl border border-border bg-surface/90 p-5 shadow-xl">
                            <div className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                                {t`Finished`}
                            </div>
                            <div className="text-sm font-bold text-fg">{currentChapter?.name}</div>
                            <div className="text-xs text-muted">{t`Chapter completed`}</div>

                            {gapCount > 0 && (
                                <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-400">
                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                    <span>{t('Missing {count} chapter(s)', { count: gapCount })}</span>
                                </div>
                            )}

                            <div className="flex gap-2 pt-1">
                                {prevChapter && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onGoChapter(prevChapter, true);
                                        }}
                                        className="flex flex-1 items-center justify-center gap-1 rounded-2xl border border-border bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        <span>{t`Previous Chapter`}</span>
                                    </button>
                                )}
                                {nextChapter && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onGoChapter(nextChapter, false);
                                        }}
                                        className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-accent px-3 py-2.5 text-xs font-semibold text-white shadow-sm hover:brightness-110"
                                    >
                                        <span>{t`Next Chapter`}</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="py-4 text-xs font-medium text-muted">
                            {currentChapter?.name}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
