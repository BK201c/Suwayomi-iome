import { useEffect, useState } from 'react';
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

function SettingSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{title}</h3>
            <div className="space-y-3 rounded-2xl border border-border/60 bg-surface-elevated/45 p-3.5">
                {children}
            </div>
        </div>
    );
}

function ChipGroup<T extends string | number>({
    label,
    value,
    options,
    onChange,
    columnsClass = 'flex flex-wrap gap-1.5',
}: {
    label: string;
    value: T;
    options: { id: T; label: string }[];
    onChange: (val: T) => void;
    columnsClass?: string;
}) {
    return (
        <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted">{label}</div>
            <div className={columnsClass}>
                {options.map((opt) => {
                    const active = opt.id === value;
                    return (
                        <button
                            key={String(opt.id)}
                            type="button"
                            onClick={() => onChange(opt.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                                active
                                    ? 'bg-accent text-white shadow-xs'
                                    : 'bg-surface text-muted ring-1 ring-border/70 hover:text-fg'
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

function SwitchRow({
    label,
    checked,
    onChange,
    indented = false,
}: {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    indented?: boolean;
}) {
    return (
        <label
            className={`flex cursor-pointer items-center justify-between gap-3 py-1 ${
                indented ? 'border-l-2 border-accent/40 pl-3' : ''
            }`}
        >
            <span className="text-sm font-medium text-fg">{label}</span>
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="h-4.5 w-4.5 shrink-0 accent-accent"
            />
        </label>
    );
}

function SliderRow({
    label,
    valueLabel,
    value,
    min,
    max,
    step = 1,
    disabled = false,
    onChange,
}: {
    label: string;
    valueLabel: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    disabled?: boolean;
    onChange: (val: number) => void;
}) {
    return (
        <div className={`space-y-1.5 ${disabled ? 'opacity-45' : ''}`}>
            <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted">{label}</span>
                <span className="font-semibold tabular-nums text-fg">{valueLabel}</span>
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

    const tapZoneOptions: { id: TsumiruTapZoneLayout; label: string }[] = [
        { id: 'default', label: t`Default` },
        { id: 'l_shaped', label: t`L-shaped` },
        { id: 'kindlish', label: t`Kindlish` },
        { id: 'edge', label: t`Edge` },
        { id: 'right_and_left', label: t`Right and left` },
        { id: 'disabled', label: t`Disabled` },
    ];

    const tapInvertOptions: { id: TsumiruTapInvert; label: string }[] = [
        { id: 'none', label: t`None` },
        { id: 'horizontal', label: t`Horizontal` },
        { id: 'vertical', label: t`Vertical` },
        { id: 'both', label: t`Both` },
    ];

    const updateRgbWithAlpha = (patch: Partial<Pick<typeof global, 'colorFilterR' | 'colorFilterG' | 'colorFilterB'>>) => {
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
            <div className="space-y-4">
                {/* 3-Tab Switcher */}
                <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-elevated p-1">
                    {tabs.map((tab) => {
                        const active = tab.idx === tabIndex;
                        return (
                            <button
                                key={tab.idx}
                                type="button"
                                onClick={() => setTabIndex(tab.idx)}
                                className={`rounded-xl px-2 py-2 text-xs font-semibold transition-colors ${
                                    active
                                        ? 'bg-accent text-white shadow-xs'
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
                    <div className="space-y-4">
                        <SettingSection title={t`For this series`}>
                            <ChipGroup
                                label={t`Reading mode`}
                                value={seriesMode}
                                options={seriesModeOptions}
                                onChange={(readingMode) => updateSeries(mangaId, { readingMode })}
                            />
                            <ChipGroup
                                label={t`Tap zones`}
                                value={seriesTapLayout}
                                options={tapZoneOptions}
                                onChange={(tapZoneLayout) => updateSeries(mangaId, { tapZoneLayout })}
                            />
                            {resolvedTapLayout !== 'disabled' && (
                                <ChipGroup
                                    label={t`Tap invert`}
                                    value={tapInvert}
                                    options={tapInvertOptions}
                                    onChange={(nextInvert) =>
                                        updateSeries(mangaId, { tapInvert: nextInvert })
                                    }
                                />
                            )}
                            <SliderRow
                                label={t`Side padding`}
                                valueLabel={(sidePadding * 2.5).toFixed(2)}
                                value={sidePadding}
                                min={0}
                                max={0.4}
                                step={0.01}
                                onChange={(val) => updateSeries(mangaId, { sidePadding: val })}
                            />
                        </SettingSection>

                        {isPaged ? (
                            <SettingSection title={t`Pager`}>
                                <ChipGroup<PagedImageScaleType>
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
                                    onChange={(imageScaleType) => updateGlobal({ imageScaleType })}
                                />
                                <ChipGroup<PagedPageLayout>
                                    label={t`Page layout`}
                                    value={global.pageLayout}
                                    options={[
                                        { id: 'single', label: t`Single page layout` },
                                        { id: 'double', label: t`Double pages` },
                                        { id: 'automatic', label: t`Auto` },
                                    ]}
                                    onChange={(pageLayout) => updateGlobal({ pageLayout })}
                                />
                                <ChipGroup<CenterMarginType>
                                    label={t`Center margin`}
                                    value={global.centerMarginType}
                                    options={[
                                        { id: 'none', label: t`None` },
                                        { id: 'double_page', label: t`Double page` },
                                        { id: 'wide_page', label: t`Wide page` },
                                        { id: 'double_and_wide', label: t`Double & wide` },
                                    ]}
                                    onChange={(centerMarginType) => updateGlobal({ centerMarginType })}
                                />
                                <SliderRow
                                    label={t`Auto-advance interval`}
                                    valueLabel={`${global.autoAdvanceIntervalSeconds}s`}
                                    value={global.autoAdvanceIntervalSeconds}
                                    min={1}
                                    max={30}
                                    step={1}
                                    onChange={(autoAdvanceIntervalSeconds) =>
                                        updateGlobal({ autoAdvanceIntervalSeconds })
                                    }
                                />
                                <div className="divide-y divide-border/40">
                                    <SwitchRow
                                        label={t`Smaller tap zones`}
                                        checked={global.smallerTapZones}
                                        onChange={(smallerTapZones) => updateGlobal({ smallerTapZones })}
                                    />
                                    <SwitchRow
                                        label={t`Crop borders`}
                                        checked={global.cropBorders}
                                        onChange={(cropBorders) => updateGlobal({ cropBorders })}
                                    />
                                    <SwitchRow
                                        label={t`Split wide pages`}
                                        checked={global.dualPageSplitPaged}
                                        onChange={(dualPageSplitPaged) =>
                                            updateGlobal({ dualPageSplitPaged })
                                        }
                                    />
                                    {global.dualPageSplitPaged && (
                                        <SwitchRow
                                            indented
                                            label={t`Invert split order`}
                                            checked={global.dualPageInvertPaged}
                                            onChange={(dualPageInvertPaged) =>
                                                updateGlobal({ dualPageInvertPaged })
                                            }
                                        />
                                    )}
                                    <SwitchRow
                                        label={t`Rotate wide pages`}
                                        checked={global.rotateWidePages}
                                        onChange={(rotateWidePages) => updateGlobal({ rotateWidePages })}
                                    />
                                    {global.rotateWidePages && (
                                        <SwitchRow
                                            indented
                                            label={t`Invert rotation`}
                                            checked={global.rotateWideInvert}
                                            onChange={(rotateWideInvert) =>
                                                updateGlobal({ rotateWideInvert })
                                            }
                                        />
                                    )}
                                    <SwitchRow
                                        label={t`Animate page transitions`}
                                        checked={global.animatePageTransitions}
                                        onChange={(animatePageTransitions) =>
                                            updateGlobal({ animatePageTransitions })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Invert double pages`}
                                        checked={global.invertDoublePages}
                                        onChange={(invertDoublePages) =>
                                            updateGlobal({ invertDoublePages })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Offset double pages`}
                                        checked={offsetDoublePages}
                                        onChange={(val) =>
                                            updateSeries(mangaId, { offsetDoublePages: val })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`True dual-page spread`}
                                        checked={global.trueDualPageSpread}
                                        onChange={(trueDualPageSpread) =>
                                            updateGlobal({ trueDualPageSpread })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Double-tap to zoom`}
                                        checked={global.pagedDoubleTapToZoom}
                                        onChange={(pagedDoubleTapToZoom) =>
                                            updateGlobal({ pagedDoubleTapToZoom })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Pinch to zoom`}
                                        checked={global.pagedPinchToZoom}
                                        onChange={(pagedPinchToZoom) =>
                                            updateGlobal({ pagedPinchToZoom })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Disable zoom in`}
                                        checked={global.disableZoomIn}
                                        onChange={(disableZoomIn) => updateGlobal({ disableZoomIn })}
                                    />
                                    <SwitchRow
                                        label={t`Disable zoom out`}
                                        checked={global.pagedDisableZoomOut}
                                        onChange={(pagedDisableZoomOut) =>
                                            updateGlobal({ pagedDisableZoomOut })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Navigate to pan`}
                                        checked={global.navigateToPan}
                                        onChange={(navigateToPan) => updateGlobal({ navigateToPan })}
                                    />
                                </div>
                            </SettingSection>
                        ) : (
                            <SettingSection title={t`Webtoon`}>
                                <ChipGroup<WebtoonScaleType>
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
                                    onChange={(webtoonScaleType) => updateGlobal({ webtoonScaleType })}
                                />

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-muted">
                                            {t`Max width limit`}
                                        </span>
                                        <div className="inline-flex rounded-xl bg-surface p-0.5 ring-1 ring-border/70">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateGlobal({ longStripWidthLimitUsePixels: false })
                                                }
                                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                                    !global.longStripWidthLimitUsePixels
                                                        ? 'bg-accent text-white'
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
                                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                                    global.longStripWidthLimitUsePixels
                                                        ? 'bg-accent text-white'
                                                        : 'text-muted'
                                                }`}
                                            >
                                                px
                                            </button>
                                        </div>
                                    </div>
                                    {global.longStripWidthLimitUsePixels ? (
                                        <SliderRow
                                            label=""
                                            valueLabel={`${global.longStripWidthLimitPx}px`}
                                            value={global.longStripWidthLimitPx}
                                            min={200}
                                            max={2000}
                                            step={50}
                                            disabled={global.webtoonScaleType === 'original'}
                                            onChange={(longStripWidthLimitPx) =>
                                                updateGlobal({ longStripWidthLimitPx })
                                            }
                                        />
                                    ) : (
                                        <SliderRow
                                            label=""
                                            valueLabel={
                                                global.longStripWidthLimitPercent >= 100
                                                    ? t`Full width`
                                                    : `${global.longStripWidthLimitPercent}%`
                                            }
                                            value={global.longStripWidthLimitPercent}
                                            min={10}
                                            max={100}
                                            step={1}
                                            disabled={global.webtoonScaleType === 'original'}
                                            onChange={(longStripWidthLimitPercent) =>
                                                updateGlobal({ longStripWidthLimitPercent })
                                            }
                                        />
                                    )}
                                </div>

                                <SliderRow
                                    label={t`Auto-scroll interval`}
                                    valueLabel={`${global.autoScrollIntervalSeconds}s`}
                                    value={global.autoScrollIntervalSeconds}
                                    min={1}
                                    max={30}
                                    step={1}
                                    onChange={(autoScrollIntervalSeconds) =>
                                        updateGlobal({ autoScrollIntervalSeconds })
                                    }
                                />

                                <ChipGroup<ReaderScrollFraction>
                                    label={t`Scroll amount`}
                                    value={global.readerScrollAmount}
                                    options={[
                                        { id: 0.1, label: t`Tiny` },
                                        { id: 0.25, label: t`Small` },
                                        { id: 0.75, label: t`Medium` },
                                        { id: 0.95, label: t`Large` },
                                    ]}
                                    onChange={(readerScrollAmount) => updateGlobal({ readerScrollAmount })}
                                />

                                <div className="divide-y divide-border/40">
                                    <SwitchRow
                                        label={t`Smaller tap zones`}
                                        checked={global.smallerTapZones}
                                        onChange={(smallerTapZones) => updateGlobal({ smallerTapZones })}
                                    />
                                    <SwitchRow
                                        label={t`Crop borders`}
                                        checked={global.cropBordersWebtoon}
                                        onChange={(cropBordersWebtoon) =>
                                            updateGlobal({ cropBordersWebtoon })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Smooth auto-scroll`}
                                        checked={global.smoothAutoScroll}
                                        onChange={(smoothAutoScroll) =>
                                            updateGlobal({ smoothAutoScroll })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Animate page transitions`}
                                        checked={global.animatePageTransitions}
                                        onChange={(animatePageTransitions) =>
                                            updateGlobal({ animatePageTransitions })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Double-tap to zoom`}
                                        checked={global.longStripDoubleTapToZoom}
                                        onChange={(longStripDoubleTapToZoom) =>
                                            updateGlobal({ longStripDoubleTapToZoom })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Pinch to zoom`}
                                        checked={global.longStripPinchToZoom}
                                        onChange={(longStripPinchToZoom) =>
                                            updateGlobal({ longStripPinchToZoom })
                                        }
                                    />
                                    <SwitchRow
                                        label={t`Disable zoom out`}
                                        checked={global.longStripDisableZoomOut}
                                        onChange={(longStripDisableZoomOut) =>
                                            updateGlobal({ longStripDisableZoomOut })
                                        }
                                    />
                                </div>
                            </SettingSection>
                        )}
                    </div>
                )}

                {/* Tab 1: General */}
                {tabIndex === 1 && (
                    <div className="space-y-4">
                        <SettingSection title={t`Display`}>
                            <ChipGroup<TsumiruBackgroundColor>
                                label={t`Page background`}
                                value={global.backgroundColor}
                                options={[
                                    { id: 'black', label: t`Black` },
                                    { id: 'gray', label: t`Gray` },
                                    { id: 'white', label: t`White` },
                                    { id: 'automatic', label: t`Auto` },
                                ]}
                                onChange={(backgroundColor) => updateGlobal({ backgroundColor })}
                            />
                            <div className="divide-y divide-border/40">
                                <SwitchRow
                                    label={t`Show page number`}
                                    checked={global.showPageNumber}
                                    onChange={(showPageNumber) => updateGlobal({ showPageNumber })}
                                />
                                <SwitchRow
                                    label={t`Force horizontal seekbar`}
                                    checked={global.forceHorizontalSeekbar}
                                    onChange={(forceHorizontalSeekbar) =>
                                        updateGlobal({ forceHorizontalSeekbar })
                                    }
                                />
                                {!global.forceHorizontalSeekbar && (
                                    <>
                                        <SwitchRow
                                            indented
                                            label={t`Landscape vertical seekbar`}
                                            checked={global.landscapeVerticalSeekbar}
                                            onChange={(landscapeVerticalSeekbar) =>
                                                updateGlobal({ landscapeVerticalSeekbar })
                                            }
                                        />
                                        <SwitchRow
                                            indented
                                            label={t`Left-handed seekbar`}
                                            checked={global.leftHandedVerticalSeekbar}
                                            onChange={(leftHandedVerticalSeekbar) =>
                                                updateGlobal({ leftHandedVerticalSeekbar })
                                            }
                                        />
                                    </>
                                )}
                                <SwitchRow
                                    label={t`Ignore safe area`}
                                    checked={global.ignoreSafeArea}
                                    onChange={(ignoreSafeArea) => updateGlobal({ ignoreSafeArea })}
                                />
                            </div>
                        </SettingSection>

                        <SettingSection title={t`Behaviour`}>
                            <div className="divide-y divide-border/40">
                                <SwitchRow
                                    label={t`Keep screen on`}
                                    checked={global.keepScreenOn}
                                    onChange={(keepScreenOn) => updateGlobal({ keepScreenOn })}
                                />
                                <SwitchRow
                                    label={t`Show actions on long tap`}
                                    checked={global.readWithLongTap}
                                    onChange={(readWithLongTap) => updateGlobal({ readWithLongTap })}
                                />
                                <SwitchRow
                                    label={t`Always show chapter transition`}
                                    checked={global.alwaysShowChapterTransition}
                                    onChange={(alwaysShowChapterTransition) =>
                                        updateGlobal({ alwaysShowChapterTransition })
                                    }
                                />
                                <SwitchRow
                                    label={t`Show menu on open`}
                                    checked={global.initialOverlay}
                                    onChange={(initialOverlay) => updateGlobal({ initialOverlay })}
                                />
                                <SwitchRow
                                    label={t`Swipe to change chapter`}
                                    checked={global.swipeChapterToggle}
                                    onChange={(swipeChapterToggle) =>
                                        updateGlobal({ swipeChapterToggle })
                                    }
                                />
                                <SwitchRow
                                    label={t`Auto webtoon mode`}
                                    checked={global.autoWebtoonMode}
                                    onChange={(autoWebtoonMode) => updateGlobal({ autoWebtoonMode })}
                                />
                                <SwitchRow
                                    label={t`Always show tap zone hints`}
                                    checked={global.showTapZonesOverlay}
                                    onChange={(showTapZonesOverlay) =>
                                        updateGlobal({ showTapZonesOverlay })
                                    }
                                />
                                <SwitchRow
                                    label={t`Flash on page change`}
                                    checked={global.flashOnPageChange}
                                    onChange={(flashOnPageChange) =>
                                        updateGlobal({ flashOnPageChange })
                                    }
                                />
                            </div>
                            {global.flashOnPageChange && (
                                <div className="space-y-3 border-l-2 border-accent/40 pl-3">
                                    <SliderRow
                                        label={t`Flash duration`}
                                        valueLabel={`${global.flashDuration * 100}ms`}
                                        value={global.flashDuration}
                                        min={1}
                                        max={15}
                                        step={1}
                                        onChange={(flashDuration) => updateGlobal({ flashDuration })}
                                    />
                                    <SliderRow
                                        label={t`Flash interval`}
                                        valueLabel={`${global.flashPageInterval}`}
                                        value={global.flashPageInterval}
                                        min={1}
                                        max={10}
                                        step={1}
                                        onChange={(flashPageInterval) =>
                                            updateGlobal({ flashPageInterval })
                                        }
                                    />
                                    <ChipGroup<FlashColorMode>
                                        label={t`Flash color`}
                                        value={global.flashColor}
                                        options={[
                                            { id: 'black', label: t`Black` },
                                            { id: 'white', label: t`White` },
                                            { id: 'white_black', label: t`White then black` },
                                        ]}
                                        onChange={(flashColor) => updateGlobal({ flashColor })}
                                    />
                                </div>
                            )}
                        </SettingSection>
                    </div>
                )}

                {/* Tab 2: Custom Filter (Live Preview!) */}
                {tabIndex === 2 && (
                    <div className="space-y-4">
                        <SettingSection title={t`Custom filter`}>
                            <SwitchRow
                                label={t`Custom brightness`}
                                checked={global.customBrightness}
                                onChange={(customBrightness) => updateGlobal({ customBrightness })}
                            />
                            {global.customBrightness && (
                                <SliderRow
                                    label={t`Custom brightness`}
                                    valueLabel={`${global.customBrightnessValue > 0 ? '+' : ''}${global.customBrightnessValue}`}
                                    value={global.customBrightnessValue}
                                    min={-75}
                                    max={100}
                                    step={1}
                                    onChange={(customBrightnessValue) =>
                                        updateGlobal({ customBrightnessValue })
                                    }
                                />
                            )}

                            <div className="border-t border-border/40 pt-2">
                                <SwitchRow
                                    label={t`Custom color filter`}
                                    checked={global.customColorFilter}
                                    onChange={(customColorFilter) =>
                                        updateGlobal({ customColorFilter })
                                    }
                                />
                            </div>
                            {global.customColorFilter && (
                                <div className="space-y-3 border-l-2 border-accent/40 pl-3">
                                    <SliderRow
                                        label={t`Red`}
                                        valueLabel={`${global.colorFilterR}`}
                                        value={global.colorFilterR}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterR) =>
                                            updateRgbWithAlpha({ colorFilterR })
                                        }
                                    />
                                    <SliderRow
                                        label={t`Green`}
                                        valueLabel={`${global.colorFilterG}`}
                                        value={global.colorFilterG}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterG) =>
                                            updateRgbWithAlpha({ colorFilterG })
                                        }
                                    />
                                    <SliderRow
                                        label={t`Blue`}
                                        valueLabel={`${global.colorFilterB}`}
                                        value={global.colorFilterB}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterB) =>
                                            updateRgbWithAlpha({ colorFilterB })
                                        }
                                    />
                                    <SliderRow
                                        label={t`Alpha`}
                                        valueLabel={`${global.colorFilterA}`}
                                        value={global.colorFilterA}
                                        min={0}
                                        max={255}
                                        onChange={(colorFilterA) => updateGlobal({ colorFilterA })}
                                    />
                                    <ChipGroup<FilterBlendMode>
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
                                        onChange={(colorFilterBlendMode) =>
                                            updateGlobal({ colorFilterBlendMode })
                                        }
                                    />
                                </div>
                            )}

                            <div className="divide-y divide-border/40 border-t border-border/40 pt-1">
                                <SwitchRow
                                    label={t`Grayscale`}
                                    checked={global.grayscale}
                                    onChange={(grayscale) => updateGlobal({ grayscale })}
                                />
                                <SwitchRow
                                    label={t`Inverted colors`}
                                    checked={global.invertedColors}
                                    onChange={(invertedColors) => updateGlobal({ invertedColors })}
                                />
                            </div>
                        </SettingSection>
                    </div>
                )}
            </div>
        </BottomSheet>
    );
}
