import { useEffect, useRef, useState } from 'react';
import {
    getTapZoneOverlayBlocks,
    type ResolvedTapZoneLayout,
} from '@/features/reader/tap-zones/tapZones.ts';
import type { TsumiruTapInvert } from '@/features/reader/settings/readerSettingsStore.ts';
import { useLingui } from '@/i18n/index.ts';

interface TapZonesOverlayProps {
    layout: ResolvedTapZoneLayout;
    tapInvert: TsumiruTapInvert;
    smallerTapZones: boolean;
    alwaysShow: boolean;
    unseen: boolean;
    onSeen: () => void;
}

export function TapZonesOverlay({
    layout,
    tapInvert,
    smallerTapZones,
    alwaysShow,
    unseen,
    onSeen,
}: TapZonesOverlayProps) {
    const { t } = useLingui();
    const [flashVisible, setFlashVisible] = useState(false);
    const onSeenRef = useRef(onSeen);
    onSeenRef.current = onSeen;
    const flashTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (flashTimerRef.current !== null) {
                window.clearTimeout(flashTimerRef.current);
                flashTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (layout === 'disabled') {
            if (flashTimerRef.current !== null) {
                window.clearTimeout(flashTimerRef.current);
                flashTimerRef.current = null;
            }
            setFlashVisible(false);
            return;
        }

        if (!unseen) return;

        setFlashVisible(true);
        onSeenRef.current();

        if (flashTimerRef.current !== null) {
            window.clearTimeout(flashTimerRef.current);
        }
        // Keep timer in a ref so marking `unseen` false via `onSeen` does not cancel auto-hide.
        flashTimerRef.current = window.setTimeout(() => {
            flashTimerRef.current = null;
            setFlashVisible(false);
        }, 2000);
    }, [layout, unseen]);

    if (layout === 'disabled') return null;

    const visible = alwaysShow || flashVisible;
    const blocks = getTapZoneOverlayBlocks(layout, tapInvert, smallerTapZones);

    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-25 transition-opacity duration-500 ${
                visible ? 'opacity-100' : 'opacity-0'
            }`}
        >
            {blocks.map((block) => {
                const styleClass =
                    block.action === 'next'
                        ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
                        : block.action === 'previous'
                          ? 'border-sky-400/50 bg-sky-500/25 text-sky-100'
                          : 'border-white/20 bg-black/20 text-white/80';

                const label =
                    block.action === 'next'
                        ? t`Tap next`
                        : block.action === 'previous'
                          ? t`Tap previous`
                          : t`Tap menu`;

                return (
                    <div
                        key={block.key}
                        style={block.style}
                        className={`absolute flex items-center justify-center border text-xs font-bold tracking-wide drop-shadow-sm ${styleClass}`}
                    >
                        <span className="rounded-lg bg-black/35 px-2.5 py-1 backdrop-blur-xs">
                            {label}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
