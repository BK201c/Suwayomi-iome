import { useEffect, useRef, useState } from 'react';
import {
    useReaderSettingsStore,
    type FilterBlendMode,
} from '@/features/reader/settings/readerSettingsStore.ts';

const BLEND_MODE_MAP: Record<FilterBlendMode, React.CSSProperties['mixBlendMode']> = {
    default: 'normal',
    multiply: 'multiply',
    screen: 'screen',
    overlay: 'overlay',
    lighten: 'lighten',
    darken: 'darken',
};

export function useReaderPageBrightnessFilter(): React.CSSProperties {
    const { customBrightness, customBrightnessValue } = useReaderSettingsStore((s) => s.global);

    if (!customBrightness || customBrightnessValue === 0) {
        return {};
    }

    // Matches Tsumiru brightness scaling: -75 -> 0.25x, +100 -> 2.0x
    const factor = Math.max(0.05, Math.min(2, 1 + customBrightnessValue / 100));
    return {
        filter: `brightness(${factor})`,
    };
}

export function ReaderColorOverlays() {
    const {
        customBrightness,
        customBrightnessValue,
        customColorFilter,
        colorFilterR,
        colorFilterG,
        colorFilterB,
        colorFilterA,
        colorFilterBlendMode,
        grayscale,
        invertedColors,
    } = useReaderSettingsStore((s) => s.global);

    const backdropFilters: string[] = [];
    if (grayscale) backdropFilters.push('grayscale(1)');
    if (invertedColors) backdropFilters.push('invert(1)');

    // Dimming overlay when brightness is negative for strong dark-room comfort even across letterbox
    const dimAlpha =
        customBrightness && customBrightnessValue < 0
            ? Math.min(0.85, Math.abs(customBrightnessValue) / 100)
            : 0;

    return (
        <>
            {dimAlpha > 0 && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-15 bg-black"
                    style={{ opacity: dimAlpha }}
                />
            )}

            {backdropFilters.length > 0 && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-15"
                    style={{
                        backdropFilter: backdropFilters.join(' '),
                        WebkitBackdropFilter: backdropFilters.join(' '),
                    }}
                />
            )}

            {customColorFilter && colorFilterA > 0 && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-15"
                    style={{
                        backgroundColor: `rgba(${colorFilterR}, ${colorFilterG}, ${colorFilterB}, ${colorFilterA / 255})`,
                        mixBlendMode: BLEND_MODE_MAP[colorFilterBlendMode],
                    }}
                />
            )}
        </>
    );
}

export function ReaderFlashOverlay({ currentIndex }: { currentIndex: number }) {
    const { flashOnPageChange, flashDuration, flashPageInterval, flashColor } =
        useReaderSettingsStore((s) => s.global);

    const [flashCssColor, setFlashCssColor] = useState<string | null>(null);
    const mountedRef = useRef(false);
    const lastIndexRef = useRef(currentIndex);
    const timesCalledRef = useRef(0);

    useEffect(() => {
        if (!mountedRef.current) {
            mountedRef.current = true;
            lastIndexRef.current = currentIndex;
            return;
        }
        if (lastIndexRef.current === currentIndex) return;
        lastIndexRef.current = currentIndex;

        if (!flashOnPageChange) return;

        const interval = Math.max(1, Math.min(10, flashPageInterval));
        const shouldFlash = timesCalledRef.current % interval === 0;
        timesCalledRef.current += 1;
        if (!shouldFlash) return;

        const totalMs = Math.max(1, Math.min(15, flashDuration)) * 100;
        const timers: number[] = [];

        if (flashColor === 'white_black') {
            setFlashCssColor('#ffffff');
            timers.push(
                window.setTimeout(() => setFlashCssColor('#000000'), totalMs / 2),
                window.setTimeout(() => setFlashCssColor(null), totalMs),
            );
        } else {
            setFlashCssColor(flashColor === 'white' ? '#ffffff' : '#000000');
            timers.push(window.setTimeout(() => setFlashCssColor(null), totalMs));
        }

        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [currentIndex, flashOnPageChange, flashDuration, flashPageInterval, flashColor]);

    if (!flashCssColor) return null;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-28"
            style={{ backgroundColor: flashCssColor }}
        />
    );
}
