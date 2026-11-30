import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ReaderPageImage } from '@/features/reader/components/ReaderPageImage.tsx';
import {
    isRtlReaderMode,
    isVerticalReaderMode,
    showsDoublePages,
    useReaderSettingsStore,
    type PagedImageScaleType,
    type ResolvedReadingMode,
    type TsumiruTapInvert,
} from '@/features/reader/settings/readerSettingsStore.ts';
import {
    getTapActionForPoint,
    type ResolvedTapZoneLayout,
} from '@/features/reader/tap-zones/tapZones.ts';

export interface PagedSlotPage {
    pageIndex: number;
    url: string;
    splitHalf?: 'left' | 'right' | null;
    isWide?: boolean;
}

export interface PagedDisplaySlot {
    key: string;
    pages: PagedSlotPage[];
    primaryIndex: number;
}

export interface PagedViewportHandle {
    stepNext: () => boolean;
    stepPrevious: () => boolean;
    jumpToRawPage: (pageIndex: number) => void;
    getCurrentSpreadPages: () => PagedSlotPage[];
}

interface PagedViewportProps {
    ref?: React.Ref<PagedViewportHandle>;
    mangaId: number;
    pages: string[];
    currentPage: number;
    resolvedMode: ResolvedReadingMode;
    tapLayout: ResolvedTapZoneLayout;
    tapInvert: TsumiruTapInvert;
    isLandscape: boolean;
    hudVisible: boolean;
    retryNonce: number;
    onPageChange: (pageIndex: number) => void;
    onToggleHud: () => void;
    onNextBoundary: () => void;
    onPreviousBoundary: () => void;
    onLongPressPages: (slotPages: PagedSlotPage[]) => void;
}

export function buildPagedDisplaySlots(
    pages: string[],
    dimensions: Record<number, { w: number; h: number }>,
    opts: {
        wantDouble: boolean;
        splitWide: boolean;
        invertSplit: boolean;
        offsetDouble: boolean;
        invertDouble: boolean;
        isRtl: boolean;
    },
): PagedDisplaySlot[] {
    if (pages.length === 0) return [];

    if (opts.splitWide) {
        const slots: PagedDisplaySlot[] = [];
        pages.forEach((url, idx) => {
            const dim = dimensions[idx];
            const isWide = dim ? dim.w > dim.h * 1.05 : false;
            if (isWide) {
                const firstHalf: 'left' | 'right' =
                    opts.isRtl !== opts.invertSplit ? 'right' : 'left';
                const secondHalf: 'left' | 'right' = firstHalf === 'left' ? 'right' : 'left';
                slots.push({
                    key: `${idx}-${firstHalf}`,
                    primaryIndex: idx,
                    pages: [{ pageIndex: idx, url, splitHalf: firstHalf, isWide: false }],
                });
                slots.push({
                    key: `${idx}-${secondHalf}`,
                    primaryIndex: idx,
                    pages: [{ pageIndex: idx, url, splitHalf: secondHalf, isWide: false }],
                });
            } else {
                slots.push({
                    key: `${idx}`,
                    primaryIndex: idx,
                    pages: [{ pageIndex: idx, url, isWide: false }],
                });
            }
        });
        return slots;
    }

    if (!opts.wantDouble) {
        return pages.map((url, idx) => {
            const dim = dimensions[idx];
            const isWide = dim ? dim.w > dim.h * 1.05 : false;
            return {
                key: `${idx}`,
                primaryIndex: idx,
                pages: [{ pageIndex: idx, url, isWide }],
            };
        });
    }

    // Double page pairing
    const slots: PagedDisplaySlot[] = [];
    let i = 0;
    if (opts.offsetDouble && pages.length > 0) {
        const dim0 = dimensions[0];
        slots.push({
            key: '0',
            primaryIndex: 0,
            pages: [{ pageIndex: 0, url: pages[0], isWide: dim0 ? dim0.w > dim0.h * 1.05 : false }],
        });
        i = 1;
    }

    while (i < pages.length) {
        const dimA = dimensions[i];
        const wideA = dimA ? dimA.w > dimA.h * 1.05 : false;
        if (wideA || i + 1 >= pages.length) {
            slots.push({
                key: `${i}`,
                primaryIndex: i,
                pages: [{ pageIndex: i, url: pages[i], isWide: wideA }],
            });
            i += 1;
            continue;
        }
        const dimB = dimensions[i + 1];
        const wideB = dimB ? dimB.w > dimB.h * 1.05 : false;
        if (wideB) {
            slots.push({
                key: `${i}`,
                primaryIndex: i,
                pages: [{ pageIndex: i, url: pages[i], isWide: false }],
            });
            i += 1;
            continue;
        }

        const pA: PagedSlotPage = { pageIndex: i, url: pages[i], isWide: false };
        const pB: PagedSlotPage = { pageIndex: i + 1, url: pages[i + 1], isWide: false };
        const swap = opts.isRtl !== opts.invertDouble;
        slots.push({
            key: `${i}-${i + 1}`,
            primaryIndex: i,
            pages: swap ? [pB, pA] : [pA, pB],
        });
        i += 2;
    }

    return slots;
}

function getScaleStyle(
    scaleType: PagedImageScaleType,
    isDouble: boolean,
): { className: string; style?: React.CSSProperties } {
    switch (scaleType) {
        case 'stretch':
            return {
                className: 'h-full w-full select-none object-fill',
            };
        case 'fit_width':
            return {
                className: isDouble
                    ? 'max-h-full w-full select-none object-contain'
                    : 'w-full h-auto select-none object-contain',
            };
        case 'fit_height':
            return {
                className: 'h-full w-auto max-w-full select-none object-contain',
            };
        case 'original':
            return {
                className: 'h-auto w-auto max-w-full max-h-full select-none object-contain',
            };
        case 'smart_fit':
        case 'fit_screen':
        default:
            return {
                className: 'max-h-full max-w-full select-none object-contain',
            };
    }
}

export function PagedViewport({
    ref,
    mangaId,
    pages,
    currentPage,
    resolvedMode,
    tapLayout,
    tapInvert,
    isLandscape,
    hudVisible,
    retryNonce,
    onPageChange,
    onToggleHud,
    onNextBoundary,
    onPreviousBoundary,
    onLongPressPages,
}: PagedViewportProps) {
    const global = useReaderSettingsStore((s) => s.global);
    const series = useReaderSettingsStore((s) => s.series[mangaId]);
    const autoScrollActive = useReaderSettingsStore((s) => s.autoScrollActive);
    const setAutoScrollActive = useReaderSettingsStore((s) => s.setAutoScrollActive);

    const isVertical = isVerticalReaderMode(resolvedMode);
    const isRtl = isRtlReaderMode(resolvedMode);
    const sidePadding = series?.sidePadding ?? global.sidePadding;
    const offsetDouble = series?.offsetDoublePages ?? global.offsetDoublePages;
    const wantDouble = showsDoublePages(
        global.pageLayout,
        !isVertical,
        isLandscape,
        global.trueDualPageSpread,
    );

    const [dimensions, setDimensions] = useState<Record<number, { w: number; h: number }>>({});
    useEffect(() => {
        setDimensions({});
    }, [pages]);
    const handleDimensions = useCallback((idx: number, w: number, h: number) => {
        setDimensions((prev) => {
            const cur = prev[idx];
            if (cur && cur.w === w && cur.h === h) return prev;
            return { ...prev, [idx]: { w, h } };
        });
    }, []);

    const slots = useMemo(
        () =>
            buildPagedDisplaySlots(pages, dimensions, {
                wantDouble,
                splitWide: global.dualPageSplitPaged,
                invertSplit: global.dualPageInvertPaged,
                offsetDouble,
                invertDouble: global.invertDoublePages,
                isRtl,
            }),
        [
            pages,
            dimensions,
            wantDouble,
            global.dualPageSplitPaged,
            global.dualPageInvertPaged,
            offsetDouble,
            global.invertDoublePages,
            isRtl,
        ],
    );

    const activeSlotIdx = useMemo(() => {
        const exact = slots.findIndex((s) =>
            s.pages.some((p) => p.pageIndex === currentPage),
        );
        return exact >= 0 ? exact : 0;
    }, [slots, currentPage]);

    const currentSlot = slots[activeSlotIdx];

    const [zoomScale, setZoomScale] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [swipeDelta, setSwipeDelta] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    // Reset zoom/pan when changing slot
    useEffect(() => {
        setZoomScale(1);
        setPan({ x: 0, y: 0 });
        setSwipeDelta(0);
    }, [activeSlotIdx]);

    const goToSlot = useCallback(
        (slotIdx: number) => {
            const target = slots[slotIdx];
            if (!target) return;
            onPageChange(target.primaryIndex);
        },
        [slots, onPageChange],
    );

    const panOrStep = useCallback(
        (dir: 1 | -1): boolean => {
            if (global.navigateToPan && zoomScale > 1.05) {
                const viewExtent = isVertical ? window.innerHeight : window.innerWidth;
                const maxPan = ((zoomScale - 1) * viewExtent) / 2;
                const curAxis = isVertical ? pan.y : pan.x;
                const step = viewExtent * 0.8;
                // Forward direction moves content negatively along axis (positive pan decreases)
                const nextAxis =
                    dir === 1
                        ? Math.max(-maxPan, curAxis - step)
                        : Math.min(maxPan, curAxis + step);
                if (Math.abs(nextAxis - curAxis) > 4) {
                    setPan((p) => (isVertical ? { ...p, y: nextAxis } : { ...p, x: nextAxis }));
                    return true;
                }
            }
            const nextSlot = activeSlotIdx + dir;
            if (nextSlot < 0) {
                onPreviousBoundary();
                return false;
            }
            if (nextSlot >= slots.length) {
                onNextBoundary();
                return false;
            }
            goToSlot(nextSlot);
            return true;
        },
        [
            global.navigateToPan,
            zoomScale,
            isVertical,
            pan,
            activeSlotIdx,
            slots.length,
            onPreviousBoundary,
            onNextBoundary,
            goToSlot,
        ],
    );

    useImperativeHandle(
        ref,
        () => ({
            stepNext: () => panOrStep(1),
            stepPrevious: () => panOrStep(-1),
            jumpToRawPage: (pageIndex) => onPageChange(pageIndex),
            getCurrentSpreadPages: () => currentSlot?.pages ?? [],
        }),
        [panOrStep, onPageChange, currentSlot],
    );

    // Auto-advance timer
    useEffect(() => {
        if (!autoScrollActive || hudVisible) return;
        const timer = window.setInterval(() => {
            const moved = panOrStep(1);
            if (!moved) {
                setAutoScrollActive(false);
            }
        }, global.autoAdvanceIntervalSeconds * 1000);
        return () => window.clearInterval(timer);
    }, [
        autoScrollActive,
        hudVisible,
        global.autoAdvanceIntervalSeconds,
        panOrStep,
        setAutoScrollActive,
    ]);

    // Gesture state
    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const dragStartRef = useRef<{ x: number; y: number; time: number; ox: number; oy: number } | null>(
        null,
    );
    const pinchStartDistRef = useRef<number | null>(null);
    const pinchStartScaleRef = useRef(1);
    const longPressTimerRef = useRef<number | null>(null);
    const tapDelayTimerRef = useRef<number | null>(null);
    const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

    const clearLongPress = () => {
        if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    };

    const routeTapAt = useCallback(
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
            else if (action === 'next') panOrStep(1);
            else panOrStep(-1);
        },
        [tapLayout, tapInvert, global.smallerTapZones, onToggleHud, panOrStep],
    );

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointersRef.current.size === 2 && global.pagedPinchToZoom) {
            clearLongPress();
            setIsDragging(false);
            setSwipeDelta(0);
            const pts = [...activePointersRef.current.values()];
            pinchStartDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            pinchStartScaleRef.current = zoomScale;
            return;
        }

        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            time: performance.now(),
            ox: pan.x,
            oy: pan.y,
        };
        setIsDragging(true);

        if (global.readWithLongTap && currentSlot) {
            clearLongPress();
            longPressTimerRef.current = window.setTimeout(() => {
                onLongPressPages(currentSlot.pages);
                dragStartRef.current = null;
                setIsDragging(false);
            }, 480);
        }
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (activePointersRef.current.has(e.pointerId)) {
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (
            activePointersRef.current.size === 2 &&
            pinchStartDistRef.current &&
            global.pagedPinchToZoom
        ) {
            const pts = [...activePointersRef.current.values()];
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const minScale = global.pagedDisableZoomOut ? 1 : 0.5;
            const maxScale = global.disableZoomIn ? 1 : 5;
            const next = Math.max(
                minScale,
                Math.min(maxScale, pinchStartScaleRef.current * (dist / pinchStartDistRef.current)),
            );
            setZoomScale(next);
            if (next <= 1.01) setPan({ x: 0, y: 0 });
            return;
        }

        const start = dragStartRef.current;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) > 14) clearLongPress();

        if (zoomScale > 1.05) {
            const maxX = ((zoomScale - 1) * window.innerWidth) / 2;
            const maxY = ((zoomScale - 1) * window.innerHeight) / 2;
            setPan({
                x: Math.max(-maxX, Math.min(maxX, start.ox + dx)),
                y: Math.max(-maxY, Math.min(maxY, start.oy + dy)),
            });
            return;
        }

        setSwipeDelta(isVertical ? dy : dx);
    };

    const onPointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
        activePointersRef.current.delete(e.pointerId);
        if (activePointersRef.current.size < 2) pinchStartDistRef.current = null;
        clearLongPress();
        setIsDragging(false);

        const start = dragStartRef.current;
        dragStartRef.current = null;
        if (!start || e.type === 'pointercancel') {
            setSwipeDelta(0);
            return;
        }

        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const dist = Math.hypot(dx, dy);
        const elapsedSec = Math.max(0.016, (performance.now() - start.time) / 1000);

        if (zoomScale <= 1.05 && dist > 18) {
            const axisDelta = isVertical ? dy : dx;
            const viewExtent = isVertical ? window.innerHeight : window.innerWidth;
            const velocity = Math.abs(axisDelta) / elapsedSec;
            const turned =
                Math.abs(axisDelta) >= viewExtent * 0.18 || velocity >= 650;
            setSwipeDelta(0);
            if (turned) {
                const forwardSign = isVertical ? -1 : isRtl ? 1 : -1;
                const dir: 1 | -1 = Math.sign(axisDelta) === forwardSign ? 1 : -1;
                panOrStep(dir);
            }
            return;
        }

        setSwipeDelta(0);
        if (dist > 18) return;

        // Tap handling with Tsumiru's 300ms double-tap window
        const now = performance.now();
        const prev = lastTapRef.current;
        if (global.pagedDoubleTapToZoom && !global.disableZoomIn) {
            if (
                prev &&
                now - prev.time < 300 &&
                Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 36
            ) {
                if (tapDelayTimerRef.current !== null) {
                    window.clearTimeout(tapDelayTimerRef.current);
                    tapDelayTimerRef.current = null;
                }
                lastTapRef.current = null;
                if (zoomScale > 1.05) {
                    setZoomScale(1);
                    setPan({ x: 0, y: 0 });
                } else {
                    setZoomScale(2);
                }
                return;
            }
            lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
            tapDelayTimerRef.current = window.setTimeout(() => {
                tapDelayTimerRef.current = null;
                routeTapAt(e.clientX, e.clientY);
            }, 300);
            return;
        }

        routeTapAt(e.clientX, e.clientY);
    };

    const isDoubleSlot = (currentSlot?.pages.length ?? 0) === 2;
    const isSoloWide =
        !isDoubleSlot && Boolean(currentSlot?.pages[0]?.isWide);
    const addCenterGap =
        isDoubleSlot &&
        (global.centerMarginType === 'double_page' ||
            global.centerMarginType === 'double_and_wide');
    const addWideMargin =
        isSoloWide &&
        (global.centerMarginType === 'wide_page' ||
            global.centerMarginType === 'double_and_wide');

    const { className: imgClass, style: imgStyle } = getScaleStyle(
        global.imageScaleType,
        isDoubleSlot,
    );

    const padStyle: React.CSSProperties = isVertical
        ? {
              paddingLeft: `${sidePadding * 100}vw`,
              paddingRight: `${sidePadding * 100}vw`,
          }
        : {
              paddingTop: `${sidePadding * 100}dvh`,
              paddingBottom: `${sidePadding * 100}dvh`,
          };

    return (
        <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUpOrCancel}
            onPointerCancel={onPointerUpOrCancel}
            onContextMenu={(e) => {
                if (global.readWithLongTap) e.preventDefault();
            }}
            className="relative flex h-full w-full touch-none items-center justify-center overflow-hidden select-none"
            style={padStyle}
        >
            {currentSlot && (
                <div
                    key={currentSlot.key}
                    className={`flex h-full w-full items-center justify-center ${
                        addCenterGap ? 'gap-4' : ''
                    } ${addWideMargin ? 'px-4' : ''}`}
                    style={{
                        transform: `translate3d(${
                            (isVertical ? 0 : swipeDelta) + pan.x
                        }px, ${(isVertical ? swipeDelta : 0) + pan.y}px, 0) scale(${zoomScale})`,
                        transition:
                            isDragging || !global.animatePageTransitions
                                ? undefined
                                : 'transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                    }}
                >
                    {currentSlot.pages.map((p) => {
                        const rotateDeg: 0 | 90 | -90 =
                            global.rotateWidePages && p.isWide
                                ? global.rotateWideInvert
                                    ? -90
                                    : 90
                                : 0;
                        return (
                            <div
                                key={`${p.pageIndex}-${p.splitHalf ?? 'full'}`}
                                className={`flex h-full items-center justify-center ${
                                    isDoubleSlot ? 'w-1/2' : 'w-full'
                                }`}
                            >
                                <ReaderPageImage
                                    url={p.url}
                                    index={p.pageIndex}
                                    eager
                                    retryNonce={retryNonce}
                                    cropBorders={global.cropBorders}
                                    splitHalf={p.splitHalf}
                                    rotateDeg={rotateDeg}
                                    className={imgClass}
                                    style={imgStyle}
                                    onDimensions={handleDimensions}
                                />
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
