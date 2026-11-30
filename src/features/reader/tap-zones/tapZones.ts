import {
    isHorizontalReaderMode,
    isPagedReaderMode,
    isRtlReaderMode,
    type ResolvedReadingMode,
    type TsumiruTapInvert,
    type TsumiruTapZoneLayout,
} from '@/features/reader/settings/readerSettingsStore.ts';

export type TapAction = 'previous' | 'next' | 'menu';

export type ResolvedTapZoneLayout = Exclude<TsumiruTapZoneLayout, 'default'>;

export function defaultTapZoneLayoutFor(mode: ResolvedReadingMode): ResolvedTapZoneLayout {
    return isHorizontalReaderMode(mode) ? 'right_and_left' : 'l_shaped';
}

export function resolveEffectiveTapZoneLayout(
    mode: ResolvedReadingMode,
    seriesOverride: TsumiruTapZoneLayout | undefined,
    pagedDefault: TsumiruTapZoneLayout,
    longStripDefault: TsumiruTapZoneLayout,
): ResolvedTapZoneLayout {
    if (seriesOverride && seriesOverride !== 'default') {
        return seriesOverride;
    }
    const viewerDefault = isPagedReaderMode(mode) ? pagedDefault : longStripDefault;
    if (viewerDefault !== 'default') {
        return viewerDefault;
    }
    return defaultTapZoneLayoutFor(mode);
}

export function horizontallyFlipTapInvert(invert: TsumiruTapInvert): TsumiruTapInvert {
    switch (invert) {
        case 'none':
            return 'horizontal';
        case 'horizontal':
            return 'none';
        case 'vertical':
            return 'both';
        case 'both':
            return 'vertical';
    }
}

export function resolveEffectiveTapInvert(
    mode: ResolvedReadingMode,
    layout: ResolvedTapZoneLayout,
    seriesOverride: TsumiruTapInvert | undefined,
    pagedInvert: TsumiruTapInvert,
    longStripInvert: TsumiruTapInvert,
): TsumiruTapInvert {
    const base = seriesOverride ?? (isPagedReaderMode(mode) ? pagedInvert : longStripInvert);
    if (layout === 'right_and_left' && isRtlReaderMode(mode)) {
        return horizontallyFlipTapInvert(base);
    }
    return base;
}

function resolveAxisActions(tapInvert: TsumiruTapInvert) {
    const invertH = tapInvert === 'horizontal' || tapInvert === 'both';
    const invertV = tapInvert === 'vertical' || tapInvert === 'both';
    return {
        leftAction: (invertH ? 'next' : 'previous') as TapAction,
        rightAction: (invertH ? 'previous' : 'next') as TapAction,
        topAction: (invertV ? 'next' : 'previous') as TapAction,
        bottomAction: (invertV ? 'previous' : 'next') as TapAction,
    };
}

/**
 * Exact 1-to-1 hit-testing matching Tsumiru's `tapActionForZone` and navigation layouts.
 */
export function getTapActionForPoint(
    x: number,
    y: number,
    width: number,
    height: number,
    layout: ResolvedTapZoneLayout,
    tapInvert: TsumiruTapInvert,
    smallerTapZones: boolean,
): TapAction {
    if (layout === 'disabled' || width <= 0 || height <= 0) {
        return 'menu';
    }

    const ratio = smallerTapZones ? 0.25 : 1 / 3;
    const edgeW = width * ratio;
    const edgeH = height * ratio;
    const { leftAction, rightAction, topAction, bottomAction } = resolveAxisActions(tapInvert);

    switch (layout) {
        case 'right_and_left': {
            if (x < edgeW) return leftAction;
            if (x >= width - edgeW) return rightAction;
            return 'menu';
        }
        case 'l_shaped': {
            if (y < edgeH) return topAction;
            if (y >= height - edgeH) return bottomAction;
            if (x < edgeW) return leftAction;
            if (x >= width - edgeW) return rightAction;
            return 'menu';
        }
        case 'edge': {
            if (x < edgeW) return rightAction;
            if (x >= width - edgeW) return rightAction;
            if (y >= height - edgeH) return leftAction;
            return 'menu';
        }
        case 'kindlish': {
            if (y < edgeH) return 'menu';
            if (x < edgeW) return leftAction;
            return rightAction;
        }
    }
}

export interface TapZoneOverlayBlock {
    key: string;
    action: TapAction;
    style: {
        left: string;
        top: string;
        width: string;
        height: string;
    };
}

/**
 * Produces normalized percentage rectangles for visualizing tap zones in TapZonesOverlay.
 */
export function getTapZoneOverlayBlocks(
    layout: ResolvedTapZoneLayout,
    tapInvert: TsumiruTapInvert,
    smallerTapZones: boolean,
): TapZoneOverlayBlock[] {
    if (layout === 'disabled') return [];

    const ratio = smallerTapZones ? 25 : 100 / 3;
    const mid = 100 - ratio * 2;
    const rest = 100 - ratio;
    const { leftAction, rightAction, topAction, bottomAction } = resolveAxisActions(tapInvert);

    switch (layout) {
        case 'right_and_left':
            return [
                { key: 'l', action: leftAction, style: { left: '0%', top: '0%', width: `${ratio}%`, height: '100%' } },
                { key: 'm', action: 'menu', style: { left: `${ratio}%`, top: '0%', width: `${mid}%`, height: '100%' } },
                { key: 'r', action: rightAction, style: { left: `${100 - ratio}%`, top: '0%', width: `${ratio}%`, height: '100%' } },
            ];
        case 'l_shaped':
            return [
                { key: 't', action: topAction, style: { left: '0%', top: '0%', width: '100%', height: `${ratio}%` } },
                { key: 'ml', action: leftAction, style: { left: '0%', top: `${ratio}%`, width: `${ratio}%`, height: `${mid}%` } },
                { key: 'mm', action: 'menu', style: { left: `${ratio}%`, top: `${ratio}%`, width: `${mid}%`, height: `${mid}%` } },
                { key: 'mr', action: rightAction, style: { left: `${100 - ratio}%`, top: `${ratio}%`, width: `${ratio}%`, height: `${mid}%` } },
                { key: 'b', action: bottomAction, style: { left: '0%', top: `${100 - ratio}%`, width: '100%', height: `${ratio}%` } },
            ];
        case 'edge':
            return [
                { key: 'l', action: rightAction, style: { left: '0%', top: '0%', width: `${ratio}%`, height: '100%' } },
                { key: 'mt', action: 'menu', style: { left: `${ratio}%`, top: '0%', width: `${mid}%`, height: `${rest}%` } },
                { key: 'mb', action: leftAction, style: { left: `${ratio}%`, top: `${rest}%`, width: `${mid}%`, height: `${ratio}%` } },
                { key: 'r', action: rightAction, style: { left: `${100 - ratio}%`, top: '0%', width: `${ratio}%`, height: '100%' } },
            ];
        case 'kindlish':
            return [
                { key: 't', action: 'menu', style: { left: '0%', top: '0%', width: '100%', height: `${ratio}%` } },
                { key: 'bl', action: leftAction, style: { left: '0%', top: `${ratio}%`, width: `${ratio}%`, height: `${rest}%` } },
                { key: 'br', action: rightAction, style: { left: `${ratio}%`, top: `${ratio}%`, width: `${rest}%`, height: `${rest}%` } },
            ];
    }
}
