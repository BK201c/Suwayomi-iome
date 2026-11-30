import { create } from 'zustand';
import { AppStorage } from '@/lib/storage/AppStorage.ts';
import { Mangas } from '@/features/manga/services/Mangas.ts';
import type { MangaGenreInfo, MangaSourceNameInfo } from '@/features/manga/Manga.types.ts';

export type TsumiruReadingMode =
    | 'default'
    | 'single_ltr'
    | 'single_rtl'
    | 'single_vertical'
    | 'webtoon'
    | 'continuous_vertical'
    | 'continuous_horizontal_ltr'
    | 'continuous_horizontal_rtl';

export type ResolvedReadingMode = Exclude<TsumiruReadingMode, 'default'>;

export type TsumiruTapZoneLayout =
    | 'default'
    | 'l_shaped'
    | 'kindlish'
    | 'edge'
    | 'right_and_left'
    | 'disabled';

export type TsumiruTapInvert = 'none' | 'horizontal' | 'vertical' | 'both';

export type PagedImageScaleType =
    | 'fit_screen'
    | 'stretch'
    | 'fit_width'
    | 'fit_height'
    | 'original'
    | 'smart_fit';

export type WebtoonScaleType =
    | 'fit_screen'
    | 'ratio_4_3'
    | 'ratio_3_2'
    | 'ratio_16_9'
    | 'ratio_20_9'
    | 'original';

export type PagedPageLayout = 'single' | 'double' | 'automatic';

export type CenterMarginType = 'none' | 'double_page' | 'wide_page' | 'double_and_wide';

export type ReaderScrollFraction = 0.1 | 0.25 | 0.75 | 0.95;

export type TsumiruBackgroundColor = 'black' | 'gray' | 'white' | 'automatic';

export type FlashColorMode = 'black' | 'white' | 'white_black';

export type FilterBlendMode = 'default' | 'multiply' | 'screen' | 'overlay' | 'lighten' | 'darken';

export interface SeriesReaderOverrides {
    readingMode?: TsumiruReadingMode;
    tapZoneLayout?: TsumiruTapZoneLayout;
    tapInvert?: TsumiruTapInvert;
    sidePadding?: number;
    offsetDoublePages?: boolean;
}

export interface GlobalReaderSettings {
    defaultReadingMode: ResolvedReadingMode;
    pagedNavigationLayout: TsumiruTapZoneLayout;
    longStripNavigationLayout: TsumiruTapZoneLayout;
    pagedTapInvert: TsumiruTapInvert;
    longStripTapInvert: TsumiruTapInvert;
    sidePadding: number;

    // Pager settings
    imageScaleType: PagedImageScaleType;
    pageLayout: PagedPageLayout;
    centerMarginType: CenterMarginType;
    autoAdvanceIntervalSeconds: number;
    smallerTapZones: boolean;
    cropBorders: boolean;
    dualPageSplitPaged: boolean;
    dualPageInvertPaged: boolean;
    rotateWidePages: boolean;
    rotateWideInvert: boolean;
    animatePageTransitions: boolean;
    invertDoublePages: boolean;
    offsetDoublePages: boolean;
    trueDualPageSpread: boolean;
    pagedDoubleTapToZoom: boolean;
    pagedPinchToZoom: boolean;
    disableZoomIn: boolean;
    pagedDisableZoomOut: boolean;
    navigateToPan: boolean;

    // Webtoon / Long-strip settings
    webtoonScaleType: WebtoonScaleType;
    longStripWidthLimitUsePixels: boolean;
    longStripWidthLimitPercent: number;
    longStripWidthLimitPx: number;
    cropBordersWebtoon: boolean;
    smoothAutoScroll: boolean;
    autoScrollIntervalSeconds: number;
    readerScrollAmount: ReaderScrollFraction;
    longStripDoubleTapToZoom: boolean;
    longStripPinchToZoom: boolean;
    longStripDisableZoomOut: boolean;

    // General
    backgroundColor: TsumiruBackgroundColor;
    showPageNumber: boolean;
    forceHorizontalSeekbar: boolean;
    landscapeVerticalSeekbar: boolean;
    leftHandedVerticalSeekbar: boolean;
    ignoreSafeArea: boolean;
    keepScreenOn: boolean;
    readWithLongTap: boolean;
    alwaysShowChapterTransition: boolean;
    initialOverlay: boolean;
    flashOnPageChange: boolean;
    flashDuration: number; // 1..15 (x 100ms)
    flashPageInterval: number; // 1..10
    flashColor: FlashColorMode;
    autoWebtoonMode: boolean;
    showTapZonesOverlay: boolean;
    tapZonesOverlayUnseen: boolean;
    swipeChapterToggle: boolean;
    lastPageSwipeEnabled: boolean;

    // Custom filter
    customBrightness: boolean;
    customBrightnessValue: number; // -75..100
    customColorFilter: boolean;
    colorFilterR: number;
    colorFilterG: number;
    colorFilterB: number;
    colorFilterA: number;
    colorFilterBlendMode: FilterBlendMode;
    grayscale: boolean;
    invertedColors: boolean;
}

export interface PersistedReaderState {
    global: GlobalReaderSettings;
    series: Record<number, SeriesReaderOverrides>;
}

export const DEFAULT_GLOBAL_READER_SETTINGS: GlobalReaderSettings = {
    defaultReadingMode: 'single_rtl',
    pagedNavigationLayout: 'default',
    longStripNavigationLayout: 'default',
    pagedTapInvert: 'none',
    longStripTapInvert: 'none',
    sidePadding: 0,

    imageScaleType: 'fit_screen',
    pageLayout: 'automatic',
    centerMarginType: 'none',
    autoAdvanceIntervalSeconds: 5,
    smallerTapZones: false,
    cropBorders: false,
    dualPageSplitPaged: false,
    dualPageInvertPaged: false,
    rotateWidePages: false,
    rotateWideInvert: false,
    animatePageTransitions: true,
    invertDoublePages: false,
    offsetDoublePages: false,
    trueDualPageSpread: false,
    pagedDoubleTapToZoom: true,
    pagedPinchToZoom: true,
    disableZoomIn: false,
    pagedDisableZoomOut: false,
    navigateToPan: true,

    webtoonScaleType: 'fit_screen',
    longStripWidthLimitUsePixels: false,
    longStripWidthLimitPercent: 100,
    longStripWidthLimitPx: 800,
    cropBordersWebtoon: false,
    smoothAutoScroll: true,
    autoScrollIntervalSeconds: 3,
    readerScrollAmount: 0.95,
    longStripDoubleTapToZoom: true,
    longStripPinchToZoom: true,
    longStripDisableZoomOut: false,

    backgroundColor: 'black',
    showPageNumber: true,
    forceHorizontalSeekbar: false,
    landscapeVerticalSeekbar: false,
    leftHandedVerticalSeekbar: false,
    ignoreSafeArea: false,
    keepScreenOn: false,
    readWithLongTap: true,
    alwaysShowChapterTransition: true,
    initialOverlay: false,
    flashOnPageChange: false,
    flashDuration: 1,
    flashPageInterval: 1,
    flashColor: 'black',
    autoWebtoonMode: true,
    showTapZonesOverlay: false,
    tapZonesOverlayUnseen: true,
    swipeChapterToggle: true,
    lastPageSwipeEnabled: false,

    customBrightness: false,
    customBrightnessValue: 0,
    customColorFilter: false,
    colorFilterR: 0,
    colorFilterG: 0,
    colorFilterB: 0,
    colorFilterA: 0,
    colorFilterBlendMode: 'default',
    grayscale: false,
    invertedColors: false,
};

const STORAGE_KEY = 'iome_tsumiru_reader_settings_v1';

function loadPersisted(): PersistedReaderState {
    const saved = AppStorage.local.getItemParsed<Partial<PersistedReaderState> | null>(STORAGE_KEY, null);
    return {
        global: { ...DEFAULT_GLOBAL_READER_SETTINGS, ...(saved?.global ?? {}) },
        series: saved?.series ?? {},
    };
}

function savePersisted(state: PersistedReaderState) {
    AppStorage.local.setItem(STORAGE_KEY, state);
}

interface ReaderSettingsStore extends PersistedReaderState {
    // Session-scoped states (not persisted)
    sessionHudVisible: boolean | null;
    autoScrollActive: boolean;
    filterPreviewActive: boolean;
    setSessionHudVisible: (visible: boolean | null) => void;
    setAutoScrollActive: (active: boolean) => void;
    setFilterPreviewActive: (active: boolean) => void;
    updateGlobal: (patch: Partial<GlobalReaderSettings>) => void;
    updateSeries: (mangaId: number, patch: Partial<SeriesReaderOverrides>) => void;
    resetSeriesKey: (mangaId: number, key: keyof SeriesReaderOverrides) => void;
}

const initialPersisted = loadPersisted();

export const useReaderSettingsStore = create<ReaderSettingsStore>((set) => ({
    global: initialPersisted.global,
    series: initialPersisted.series,
    sessionHudVisible: null,
    autoScrollActive: false,
    filterPreviewActive: false,
    setSessionHudVisible: (visible) => set({ sessionHudVisible: visible }),
    setAutoScrollActive: (active) => set({ autoScrollActive: active }),
    setFilterPreviewActive: (active) => set({ filterPreviewActive: active }),
    updateGlobal: (patch) =>
        set((state) => {
            const nextGlobal = { ...state.global, ...patch };
            savePersisted({ global: nextGlobal, series: state.series });
            return { global: nextGlobal };
        }),
    updateSeries: (mangaId, patch) =>
        set((state) => {
            const current = state.series[mangaId] ?? {};
            const nextSeries = {
                ...state.series,
                [mangaId]: { ...current, ...patch },
            };
            savePersisted({ global: state.global, series: nextSeries });
            return { series: nextSeries };
        }),
    resetSeriesKey: (mangaId, key) =>
        set((state) => {
            const current = { ...(state.series[mangaId] ?? {}) };
            delete current[key];
            const nextSeries = { ...state.series, [mangaId]: current };
            savePersisted({ global: state.global, series: nextSeries });
            return { series: nextSeries };
        }),
}));

export function isPagedReaderMode(mode: ResolvedReadingMode): boolean {
    return mode === 'single_ltr' || mode === 'single_rtl' || mode === 'single_vertical';
}

export function isLongStripReaderMode(mode: ResolvedReadingMode): boolean {
    return !isPagedReaderMode(mode);
}

export function isRtlReaderMode(mode: ResolvedReadingMode): boolean {
    return mode === 'single_rtl' || mode === 'continuous_horizontal_rtl';
}

export function isVerticalReaderMode(mode: ResolvedReadingMode): boolean {
    return mode === 'single_vertical' || mode === 'webtoon' || mode === 'continuous_vertical';
}

export function isHorizontalReaderMode(mode: ResolvedReadingMode): boolean {
    return !isVerticalReaderMode(mode);
}

export function showsDoublePages(
    pageLayout: PagedPageLayout,
    isHorizontal: boolean,
    isLandscape: boolean,
    trueDualPageSpread: boolean,
): boolean {
    if (pageLayout === 'double') return true;
    if (pageLayout === 'single') return false;
    return isHorizontal && (isLandscape || trueDualPageSpread);
}

export function resolveEffectiveReadingMode(
    seriesMode: TsumiruReadingMode | undefined,
    globalDefault: ResolvedReadingMode,
    autoWebtoonEnabled: boolean,
    manga?: (MangaGenreInfo & MangaSourceNameInfo) | null,
): ResolvedReadingMode {
    if (seriesMode && seriesMode !== 'default') {
        return seriesMode;
    }
    if (autoWebtoonEnabled && manga && Mangas.isLongStripType(manga)) {
        return 'webtoon';
    }
    return globalDefault;
}

export function getChapterGapCount(higherChapterNumber: number, lowerChapterNumber: number): number {
    if (!Number.isFinite(higherChapterNumber) || !Number.isFinite(lowerChapterNumber)) return 0;
    const diff = Math.floor(higherChapterNumber) - Math.floor(lowerChapterNumber);
    return diff > 1 ? diff - 1 : 0;
}
