import { useEffect, useState } from 'react';
import { BookOpen, Eye, Palette, SlidersHorizontal, Sparkles, Zap } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import {
    isPagedReaderMode,
    useReaderSettingsStore,
    type CenterMarginType,
    type FilterBlendMode,
    type FlashColorMode,
    type PagedImageScaleType,
    type PagedPageLayout,
    type ReaderScrollFraction,
    type ResolvedReadingMode,
    type TsumiruBackgroundColor,
    type TsumiruReadingMode,
    type TsumiruTapInvert,
    type TsumiruTapZoneLayout,
    type WebtoonScaleType,
} from '@/features/reader/settings/readerSettingsStore.ts';
import { resolveEffectiveTapZoneLayout } from '@/features/reader/tap-zones/tapZones.ts';
import { useLingui } from '@/i18n/index.ts';

interface ReaderSettingsSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mangaId: number;
    resolvedMode: ResolvedReadingMode;
}

function IomeSection({
    icon: Icon,
    title,
    children,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                <Icon className="h-3.5 w-3.5 text-accent" />
                <span>{title}</span>
            </div>
            <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                {children}
            </div>
        </section>
    );
}

function IomeOptionBlock<T extends string | number>({
    label,
    value,
    options,
    onChange,
    gridClass = 'flex flex-wrap gap-2',
}: {
    label: string;
    value: T;
    options: { id: T; label: string }[];
    onChange: (val: T) => void;
    gridClass?: string;
}) {
    return (
        <div className="space-y-2.5 px-4 py-3.5">
            <div className="text-sm font-medium text-fg">{label}</div>
            <div className={gridClass}>
                {options.map((opt) => {
                    const active = opt.id === value;
                    return (
                        <button
                            key={String(opt.id)}
                            type="button"
                            onClick={() => onChange(opt.id)}
                            className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                                active
                                    ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                    : 'bg-surface-elevated text-muted hover:text-fg'
                            }`}
                        >
                            {opt.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function IomeToggleRow({
    label,
    subtitle,
    checked,
    onChange,
    subtle = false,
}: {
    label: string;
    subtitle?: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    subtle?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover ${
                subtle ? 'bg-surface-elevated/35 pl-7' : ''
            }`}
        >
            <div className="min-w-0">
                <div className="text-sm font-medium text-fg">{label}</div>
                {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}
            </div>
            <span
                className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${
                    checked ? 'bg-accent' : 'bg-surface-elevated ring-1 ring-border'
                }`}
            >
                <span
                    className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                        checked ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                />
            </span>
        </button>
    );
}

function IomeSliderRow({
    label,
    valueLabel,
    value,
    min,
    max,
    step = 1,
    disabled = false,
    subtle = false,
    onChange,
}: {
    label: string;
    valueLabel: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    disabled?: boolean;
    subtle?: boolean;
    onChange: (val: number) => void;
}) {
    return (
        <div
            className={`space-y-2.5 px-4 py-3.5 ${subtle ? 'bg-surface-elevated/35 pl-7' : ''} ${
                disabled ? 'opacity-45' : ''
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-fg">{label}</span>
                <span className="rounded-lg bg-accent-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-accent">
                    {valueLabel}
                </span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-accent"
            />
        </div>
    );
}

export function ReaderSettingsSheet({
    open,
    onOpenChange,
    mangaId,
    resolvedMode,
}: ReaderSettingsSheetProps) {
    const { t } = useLingui();
    const [tabIndex, setTabIndex] = useState<0 | 1 | 2>(0);

    const global = useReaderSettingsStore((s) => s.global);
    const series = useReaderSettingsStore((s) => s.series[mangaId]);
    const updateGlobal = useReaderSettingsStore((s) => s.updateGlobal);
    const updateSeries = useReaderSettingsStore((s) => s.updateSeries);
    const setFilterPreviewActive = useReaderSettingsStore((s) => s.setFilterPreviewActive);

    useEffect(() => {
        setFilterPreviewActive(open && tabIndex === 2);
        return () => setFilterPreviewActive(false);
    }, [open, tabIndex, setFilterPreviewActive]);

    const seriesMode: TsumiruReadingMode = series?.readingMode ?? 'default';
    const seriesTapLayout: TsumiruTapZoneLayout = series?.tapZoneLayout ?? 'default';
    const resolvedTapLayout = resolveEffectiveTapZoneLayout(
        resolvedMode,
        series?.tapZoneLayout,
        global.pagedNavigationLayout,
        global.longStripNavigationLayout,
    );
    const tapInvert: TsumiruTapInvert =
        series?.tapInvert ??
        (isPagedReaderMode(resolvedMode) ? global.pagedTapInvert : global.longStripTapInvert);
    const sidePadding = series?.sidePadding ?? global.sidePadding;
    const offsetDoublePages = series?.offsetDoublePages ?? global.offsetDoublePages;
    const isPaged = isPagedReaderMode(resolvedMode);

    const tabs: { idx: 0 | 1 | 2; label: string }[] = [
        { idx: 0, label: t`Reading mode` },
        { idx: 1, label: t`General` },
        { idx: 2, label: t`Custom filter` },
    ];

    const seriesModeOptions: { id: TsumiruReadingMode; label: string }[] = [
        { id: 'default', label: t`Default` },
        { id: 'single_ltr', label: t`Single Page (LTR)` },
        { id: 'single_rtl', label: t`Single Page (RTL)` },
        { id: 'single_vertical', label: t`Single Page (Vertical)` },
        { id: 'webtoon', label: t`Long strip` },
        { id: 'continuous_vertical', label: t`Long strip with gaps` },
        ...(seriesMode === 'continuous_horizontal_ltr' || seriesMode === 'continuous_horizontal_rtl'
            ? [{ id: seriesMode, label: t`Continuous horizontal` }]
            : []),
    ];

    const bgSwatches: { id: TsumiruBackgroundColor; label: string; swatch: string }[] = [
        { id: 'black', label: t`Black`, swatch: 'bg-black ring-border' },
        { id: 'gray', label: t`Gray`, swatch: 'bg-[#202125] ring-border' },
        { id: 'white', label: t`White`, swatch: 'bg-white ring-border' },
        { id: 'automatic', label: t`Auto`, swatch: 'bg-gradient-to-br from-[#202125] to-white ring-accent' },
    ];

    const updateRgbWithAlpha = (
        patch: Partial<Pick<typeof global, 'colorFilterR' | 'colorFilterG' | 'colorFilterB'>>,
    ) => {
        updateGlobal({
            ...patch,
            colorFilterA: global.colorFilterA === 0 ? 255 : global.colorFilterA,
        });
    };

    return (
        <BottomSheet
            open={open}
            onOpenChange={onOpenChange}
            title={t`Reader Settings`}
            transparentOverlay={tabIndex === 2}
        >
            <div className="space-y-5">
                {/* Unified iome Segmented Tab Switcher */}
                <div className="grid grid-cols-3 rounded-2xl bg-surface-elevated p-1">
                    {tabs.map((tab) => {
                        const active = tab.idx === tabIndex;
                        return (
                            <button
                                key={tab.idx}
                                type="button"
                                onClick={() => setTabIndex(tab.idx)}
                                className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                                    active
                                        ? 'bg-surface text-fg shadow-xs'
                                        : 'text-muted hover:text-fg'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Tab 0: Reading Mode */}
                {tabIndex === 0 && (
                    <div className="space-y-5">
                        <IomeSection icon={BookOpen} title={t`For this series`}>
                            <IomeOptionBlock
                                label={t`Reading mode`}
                                value={seriesMode}
                                options={seriesModeOptions}
                                gridClass="grid grid-cols-2 gap-2"
                                onChange={(readingMode) => updateSeries(mangaId, { readingMode })}
                            />
                            <IomeOptionBlock<TsumiruTapZoneLayout>
                                label={t`Tap zones`}
                                value={seriesTapLayout}
                                options={[
                                    { id: 'default', label: t`Default` },
                                    { id: 'l_shaped', label: t`L-shaped` },
                                    { id: 'kindlish', label: t`Kindlish` },
                                    { id: 'edge', label: t`Edge` },
                                    { id: 'right_and_left', label: t`Right and left` },
                                    { id: 'disabled', label: t`Disabled` },
                                ]}
                                gridClass="grid grid-cols-3 gap-2"
                                onChange={(tapZoneLayout) => updateSeries(mangaId, { tapZoneLayout })}
                            />
                            {resolvedTapLayout !== 'disabled' && (
                                <IomeOptionBlock<TsumiruTapInvert>
                                    label={t`Tap invert`}
                                    value={tapInvert}
                                    options={[
                                        { id: 'none', label: t`None` },
                                        { id: 'horizontal', label: t`Horizontal` },
                                        { id: 'vertical', label: t`Vertical` },
                                        { id: 'both', label: t`Both` },
                                    ]}
                                    gridClass="grid grid-cols-4 gap-2"
                                    onChange={(nextInvert) =>
                                        updateSeries(mangaId, { tapInvert: nextInvert })
                                    }
                                />
                            )}
                            <IomeSliderRow
                                label={t`Side padding`}
                                valueLabel={(sidePadding * 2.5).toFixed(2)}
                                value={sidePadding}
                                min={0}
                                max={0.4}
                                step={0.01}
                                onChange={(val) => updateSeries(mangaId, { sidePadding: val })}
                            />
                        </IomeSection>

                        {isPaged ? (
                            <IomeSection icon={SlidersHorizontal} title={t`Pager`}>
                                <IomeOptionBlock<PagedImageScaleType>
                                    label={t`Scale type`}
                                    value={global.imageScaleType}
                                    options={[
                                        { id: 'fit_screen', label: t`Fit screen` },
                                        { id: 'stretch', label: t`Stretch` },
                                        { id: 'fit_width', label: t`Fit width` },
                                        { id: 'fit_height', label: t`Fit height` },
                                        { id: 'original', label: t`Original size` },
                                        { id: 'smart_fit', label: t`Smart fit` },
                                    ]}
                                    gridClass="grid grid-cols-3 gap-2"
                                    onChange={(imageScaleType) => updateGlobal({ imageScaleType })}
                                />
                                <IomeOptionBlock<PagedPageLayout>
                                    label={t`Page layout`}
                                    value={global.pageLayout}
                                    options={[
                                        { id: 'single', label: t`Single page layout` },
                                        { id: 'double', label: t`Double pages` },
                                        { id: 'automatic', label: t`Auto` },
                                    ]}
                                    gridClass="grid grid-cols-3 gap-2"
                                    onChange={(pageLayout) => updateGlobal({ pageLayout })}
                                />
                                <IomeOptionBlock<CenterMarginType>
                                    label={t`Center margin`}
                                    value={global.centerMarginType}
                                    options={[
                                        { id: 'none', label: t`None` },
                                        { id: 'double_page', label: t`Double page` },
                                        { id: 'wide_page', label: t`Wide page` },
                                        { id: 'double_and_wide', label: t`Double & wide` },
                                    ]}
                                    gridClass="grid grid-cols-2 gap-2"
                                    onChange={(centerMarginType) => updateGlobal({ centerMarginType })}
                                />
                                <IomeSliderRow
                                    label={t`Auto-advance interval`}
                                    valueLabel={`${global.autoAdvanceIntervalSeconds}s`}
                                    value={global.autoAdvanceIntervalSeconds}
                                    min={1}
                                    max={30}
                                    onChange={(autoAdvanceIntervalSeconds) =>
                                        updateGlobal({ autoAdvanceIntervalSeconds })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Smaller tap zones`}
                                    checked={global.smallerTapZones}
                                    onChange={(smallerTapZones) => updateGlobal({ smallerTapZones })}
                                />
                                <IomeToggleRow
                                    label={t`Crop borders`}
                                    checked={global.cropBorders}
                                    onChange={(cropBorders) => updateGlobal({ cropBorders })}
                                />
                                <IomeToggleRow
                                    label={t`Split wide pages`}
                                    checked={global.dualPageSplitPaged}
                                    onChange={(dualPageSplitPaged) =>
                                        updateGlobal({ dualPageSplitPaged })
                                    }
                                />
                                {global.dualPageSplitPaged && (
                                    <IomeToggleRow
                                        subtle
                                        label={t`Invert split order`}
                                        checked={global.dualPageInvertPaged}
                                        onChange={(dualPageInvertPaged) =>
                                            updateGlobal({ dualPageInvertPaged })
                                        }
                                    />
                                )}
                                <IomeToggleRow
                                    label={t`Rotate wide pages`}
                                    checked={global.rotateWidePages}
                                    onChange={(rotateWidePages) => updateGlobal({ rotateWidePages })}
                                />
                                {global.rotateWidePages && (
                                    <IomeToggleRow
                                        subtle
                                        label={t`Invert rotation`}
                                        checked={global.rotateWideInvert}
                                        onChange={(rotateWideInvert) =>
                                            updateGlobal({ rotateWideInvert })
                                        }
                                    />
                                )}
                                <IomeToggleRow
                                    label={t`Animate page transitions`}
                                    checked={global.animatePageTransitions}
                                    onChange={(animatePageTransitions) =>
                                        updateGlobal({ animatePageTransitions })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Invert double pages`}
                                    checked={global.invertDoublePages}
                                    onChange={(invertDoublePages) =>
                                        updateGlobal({ invertDoublePages })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Offset double pages`}
                                    checked={offsetDoublePages}
                                    onChange={(val) =>
                                        updateSeries(mangaId, { offsetDoublePages: val })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`True dual-page spread`}
                                    checked={global.trueDualPageSpread}
                                    onChange={(trueDualPageSpread) =>
                                        updateGlobal({ trueDualPageSpread })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Double-tap to zoom`}
                                    checked={global.pagedDoubleTapToZoom}
                                    onChange={(pagedDoubleTapToZoom) =>
                                        updateGlobal({ pagedDoubleTapToZoom })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Pinch to zoom`}
                                    checked={global.pagedPinchToZoom}
                                    onChange={(pagedPinchToZoom) =>
                                        updateGlobal({ pagedPinchToZoom })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Disable zoom in`}
                                    checked={global.disableZoomIn}
                                    onChange={(disableZoomIn) => updateGlobal({ disableZoomIn })}
                                />
                                <IomeToggleRow
                                    label={t`Disable zoom out`}
                                    checked={global.pagedDisableZoomOut}
                                    onChange={(pagedDisableZoomOut) =>
                                        updateGlobal({ pagedDisableZoomOut })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Navigate to pan`}
                                    checked={global.navigateToPan}
                                    onChange={(navigateToPan) => updateGlobal({ navigateToPan })}
                                />
                            </IomeSection>
                        ) : (
                            <IomeSection icon={SlidersHorizontal} title={t`Webtoon`}>
                                <IomeOptionBlock<WebtoonScaleType>
                                    label={t`Scale type`}
                                    value={global.webtoonScaleType}
                                    options={[
                                        { id: 'fit_screen', label: t`Fit screen` },
                                        { id: 'ratio_4_3', label: t`Ratio 4:3` },
                                        { id: 'ratio_3_2', label: t`Ratio 3:2` },
                                        { id: 'ratio_16_9', label: t`Ratio 16:9` },
                                        { id: 'ratio_20_9', label: t`Ratio 20:9` },
                                        { id: 'original', label: t`Original size` },
                                    ]}
                                    gridClass="grid grid-cols-3 gap-2"
                                    onChange={(webtoonScaleType) => updateGlobal({ webtoonScaleType })}
                                />
                                <div
                                    className={`space-y-2.5 px-4 py-3.5 ${
                                        global.webtoonScaleType === 'original' ? 'opacity-45' : ''
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-medium text-fg">
                                            {t`Max width limit`}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-lg bg-accent-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-accent">
                                                {global.longStripWidthLimitUsePixels
                                                    ? `${global.longStripWidthLimitPx}px`
                                                    : global.longStripWidthLimitPercent >= 100
                                                      ? t`Full width`
                                                      : `${global.longStripWidthLimitPercent}%`}
                                            </span>
                                            <div className="inline-flex rounded-xl bg-surface-elevated p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateGlobal({ longStripWidthLimitUsePixels: false })
                                                    }
                                                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                                        !global.longStripWidthLimitUsePixels
                                                            ? 'bg-surface text-fg shadow-xs'
                                                            : 'text-muted'
                                                    }`}
                                                >
                                                    %
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateGlobal({ longStripWidthLimitUsePixels: true })
                                                    }
                                                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                                        global.longStripWidthLimitUsePixels
                                                            ? 'bg-surface text-fg shadow-xs'
                                                            : 'text-muted'
                                                    }`}
                                                >
                                                    px
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <input
                                        type="range"
                                        min={global.longStripWidthLimitUsePixels ? 200 : 10}
                                        max={global.longStripWidthLimitUsePixels ? 2000 : 100}
                                        step={global.longStripWidthLimitUsePixels ? 50 : 1}
                                        disabled={global.webtoonScaleType === 'original'}
                                        value={
                                            global.longStripWidthLimitUsePixels
                                                ? global.longStripWidthLimitPx
                                                : global.longStripWidthLimitPercent
                                        }
                                        onChange={(e) => {
                                            const v = Number(e.target.value);
                                            if (global.longStripWidthLimitUsePixels) {
                                                updateGlobal({ longStripWidthLimitPx: v });
                                            } else {
                                                updateGlobal({ longStripWidthLimitPercent: v });
                                            }
                                        }}
                                        className="h-1.5 w-full cursor-pointer accent-accent"
                                    />
                                </div>
                                <IomeSliderRow
                                    label={t`Auto-scroll interval`}
                                    valueLabel={`${global.autoScrollIntervalSeconds}s`}
                                    value={global.autoScrollIntervalSeconds}
                                    min={1}
                                    max={30}
                                    onChange={(autoScrollIntervalSeconds) =>
                                        updateGlobal({ autoScrollIntervalSeconds })
                                    }
                                />
                                <IomeOptionBlock<ReaderScrollFraction>
                                    label={t`Scroll amount`}
                                    value={global.readerScrollAmount}
                                    options={[
                                        { id: 0.1, label: t`Tiny` },
                                        { id: 0.25, label: t`Small` },
                                        { id: 0.75, label: t`Medium` },
                                        { id: 0.95, label: t`Large` },
                                    ]}
                                    gridClass="grid grid-cols-4 gap-2"
                                    onChange={(readerScrollAmount) =>
                                        updateGlobal({ readerScrollAmount })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Smaller tap zones`}
                                    checked={global.smallerTapZones}
                                    onChange={(smallerTapZones) => updateGlobal({ smallerTapZones })}
                                />
                                <IomeToggleRow
                                    label={t`Crop borders`}
                                    checked={global.cropBordersWebtoon}
                                    onChange={(cropBordersWebtoon) =>
                                        updateGlobal({ cropBordersWebtoon })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Smooth auto-scroll`}
                                    checked={global.smoothAutoScroll}
                                    onChange={(smoothAutoScroll) =>
                                        updateGlobal({ smoothAutoScroll })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Animate page transitions`}
                                    checked={global.animatePageTransitions}
                                    onChange={(animatePageTransitions) =>
                                        updateGlobal({ animatePageTransitions })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Double-tap to zoom`}
                                    checked={global.longStripDoubleTapToZoom}
                                    onChange={(longStripDoubleTapToZoom) =>
                                        updateGlobal({ longStripDoubleTapToZoom })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Pinch to zoom`}
                                    checked={global.longStripPinchToZoom}
                                    onChange={(longStripPinchToZoom) =>
                                        updateGlobal({ longStripPinchToZoom })
                                    }
                                />
                                <IomeToggleRow
                                    label={t`Disable zoom out`}
                                    checked={global.longStripDisableZoomOut}
                                    onChange={(longStripDisableZoomOut) =>
                                        updateGlobal({ longStripDisableZoomOut })
                                    }
                                />
                            </IomeSection>
                        )}
                    </div>
                )}

                {/* Tab 1: General */}
                {tabIndex === 1 && (
                    <div className="space-y-5">
                        <section className="space-y-2.5">
                            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                                <Palette className="h-3.5 w-3.5 text-accent" />
                                <span>{t`Page background`}</span>
                            </div>
                            <div className="grid grid-cols-4 gap-2.5">
                                {bgSwatches.map((item) => {
                                    const active = global.backgroundColor === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => updateGlobal({ backgroundColor: item.id })}
                                            className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-semibold transition-all ${
                                                active
                                                    ? 'border-accent bg-accent-soft text-accent'
                                                    : 'border-border bg-surface text-muted hover:text-fg'
                                            }`}
                                        >
                                            <span className={`h-7 w-7 rounded-full ring-2 ${item.swatch}`} />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        <IomeSection icon={Sparkles} title={t`Display`}>
                            <IomeToggleRow
                                label={t`Show page number`}
                                checked={global.showPageNumber}
                                onChange={(showPageNumber) => updateGlobal({ showPageNumber })}
                            />
                            <IomeToggleRow
                                label={t`Force horizontal seekbar`}
                                checked={global.forceHorizontalSeekbar}
                                onChange={(forceHorizontalSeekbar) =>
                                    updateGlobal({ forceHorizontalSeekbar })
                                }
                            />
                            {!global.forceHorizontalSeekbar && (
                                <>
                                    <IomeToggleRow
                                        subtle
                                        label={t`Landscape vertical seekbar`}
                                        checked={global.landscapeVerticalSeekbar}
                                        onChange={(landscapeVerticalSeekbar) =>
                                            updateGlobal({ landscapeVerticalSeekbar })
                                        }
                                    />
                                    <IomeToggleRow
                                        subtle
                                        label={t`Left-handed seekbar`}
                                        checked={global.leftHandedVerticalSeekbar}
                                        onChange={(leftHandedVerticalSeekbar) =>
                                            updateGlobal({ leftHandedVerticalSeekbar })
                                        }
                                    />
                                </>
                            )}
                            <IomeToggleRow
                                label={t`Ignore safe area`}
                                checked={global.ignoreSafeArea}
                                onChange={(ignoreSafeArea) => updateGlobal({ ignoreSafeArea })}
                            />
                        </IomeSection>

                        <IomeSection icon={Zap} title={t`Behaviour`}>
                            <IomeToggleRow
                                label={t`Keep screen on`}
                                checked={global.keepScreenOn}
                                onChange={(keepScreenOn) => updateGlobal({ keepScreenOn })}
                            />
                            <IomeToggleRow
                                label={t`Show actions on long tap`}
                                checked={global.readWithLongTap}
                                onChange={(readWithLongTap) => updateGlobal({ readWithLongTap })}
                            />
                            <IomeToggleRow
                                label={t`Always show chapter transition`}
                                checked={global.alwaysShowChapterTransition}
                                onChange={(alwaysShowChapterTransition) =>
                                    updateGlobal({ alwaysShowChapterTransition })
                                }
                            />
                            <IomeToggleRow
                                label={t`Show menu on open`}
                                checked={global.initialOverlay}
                                onChange={(initialOverlay) => updateGlobal({ initialOverlay })}
                            />
                            <IomeToggleRow
                                label={t`Swipe to change chapter`}
                                checked={global.swipeChapterToggle}
                                onChange={(swipeChapterToggle) =>
                                    updateGlobal({ swipeChapterToggle })
                                }
                            />
                            <IomeToggleRow
                                label={t`Auto webtoon mode`}
                                checked={global.autoWebtoonMode}
                                onChange={(autoWebtoonMode) => updateGlobal({ autoWebtoonMode })}
                            />
                            <IomeToggleRow
                                label={t`Always show tap zone hints`}
                                checked={global.showTapZonesOverlay}
                                onChange={(showTapZonesOverlay) =>
                                    updateGlobal({ showTapZonesOverlay })
                                }
                            />
                            <IomeToggleRow
                                label={t`Flash on page change`}
                                checked={global.flashOnPageChange}
                                onChange={(flashOnPageChange) =>
                                    updateGlobal({ flashOnPageChange })
                                }
                            />
                            {global.flashOnPageChange && (
                                <>
                                    <IomeSliderRow
                                        subtle
                                        label={t`Flash duration`}
                                        valueLabel={`${global.flashDuration * 100}ms`}
                                        value={global.flashDuration}
                                        min={1}
                                        max={15}
                                        onChange={(flashDuration) =>
                                            updateGlobal({ flashDuration })
                                        }
                                    />
                                    <IomeSliderRow
                                        subtle
                                        label={t`Flash interval`}
                                        valueLabel={`${global.flashPageInterval}`}
                                        value={global.flashPageInterval}
                                        min={1}
                                        max={10}
                                        onChange={(flashPageInterval) =>
                                            updateGlobal({ flashPageInterval })
                                        }
                                    />
                                    <div className="bg-surface-elevated/35 pl-3">
                                        <IomeOptionBlock<FlashColorMode>
                                            label={t`Flash color`}
                                            value={global.flashColor}
                                            options={[
                                                { id: 'black', label: t`Black` },
                                                { id: 'white', label: t`White` },
                                                { id: 'white_black', label: t`White then black` },
                                            ]}
                                            gridClass="grid grid-cols-3 gap-2"
                                            onChange={(flashColor) => updateGlobal({ flashColor })}
                                        />
                                    </div>
                                </>
                            )}
                        </IomeSection>
                    </div>
                )}

                {/* Tab 2: Custom Filter (Live Preview!) */}
                {tabIndex === 2 && (
                    <div className="space-y-5">
                        <IomeSection icon={Eye} title={t`Custom filter`}>
                            <IomeToggleRow
                                label={t`Custom brightness`}
                                checked={global.customBrightness}
                                onChange={(customBrightness) => updateGlobal({ customBrightness })}
                            />
                            {global.customBrightness && (
                                <IomeSliderRow
                                    subtle
                                    label={t`Custom brightness`}
                                    valueLabel={`${global.customBrightnessValue > 0 ? '+' : ''}${global.customBrightnessValue}`}
                                    value={global.customBrightnessValue}
                                    min={-75}
                                    max={100}
                                    onChange={(customBrightnessValue) =>
                                        updateGlobal({ customBrightnessValue })
                                    }
                                />
                            )}

                            <IomeToggleRow
                                label={t`Custom color filter`}
                                checked={global.customColorFilter}
                                onChange={(customColorFilter) =>
                                    updateGlobal({ customColorFilter })
                                }
                            />
                            {global.customColorFilter && (
                                <>
                                    <IomeSliderRow
                                        subtle
                                        label={t`Red`}
                                        valueLabel={`${global.colorFilterR}`}
                                        value={global.colorFilterR}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterR) =>
                                            updateRgbWithAlpha({ colorFilterR })
                                        }
                                    />
                                    <IomeSliderRow
                                        subtle
                                        label={t`Green`}
                                        valueLabel={`${global.colorFilterG}`}
                                        value={global.colorFilterG}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterG) =>
                                            updateRgbWithAlpha({ colorFilterG })
                                        }
                                    />
                                    <IomeSliderRow
                                        subtle
                                        label={t`Blue`}
                                        valueLabel={`${global.colorFilterB}`}
                                        value={global.colorFilterB}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterB) =>
                                            updateRgbWithAlpha({ colorFilterB })
                                        }
                                    />
                                    <IomeSliderRow
                                        subtle
                                        label={t`Alpha`}
                                        valueLabel={`${global.colorFilterA}`}
                                        value={global.colorFilterA}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterA) => updateGlobal({ colorFilterA })}
                                    />
                                    <div className="bg-surface-elevated/35 pl-3">
                                        <IomeOptionBlock<FilterBlendMode>
                                            label={t`Blend mode`}
                                            value={global.colorFilterBlendMode}
                                            options={[
                                                { id: 'default', label: t`Default` },
                                                { id: 'multiply', label: t`Multiply` },
                                                { id: 'screen', label: t`Screen` },
                                                { id: 'overlay', label: t`Overlay` },
                                                { id: 'lighten', label: t`Lighten` },
                                                { id: 'darken', label: t`Darken` },
                                            ]}
                                            gridClass="grid grid-cols-3 gap-2"
                                            onChange={(colorFilterBlendMode) =>
                                                updateGlobal({ colorFilterBlendMode })
                                            }
                                        />
                                    </div>
                                </>
                            )}

                            <IomeToggleRow
                                label={t`Grayscale`}
                                checked={global.grayscale}
                                onChange={(grayscale) => updateGlobal({ grayscale })}
                            />
                            <IomeToggleRow
                                label={t`Inverted colors`}
                                checked={global.invertedColors}
                                onChange={(invertedColors) => updateGlobal({ invertedColors })}
                            />
                        </IomeSection>
                    </div>
                )}
            </div>
        </BottomSheet>
    );
}
