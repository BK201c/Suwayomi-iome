import { useEffect, useState } from 'react';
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
    triggerKey: string;
    alwaysShow: boolean;
    unseen: boolean;
    onSeen: () => void;
}

export function TapZonesOverlay({
    layout,
    tapInvert,
    smallerTapZones,
    triggerKey,
    alwaysShow,
    unseen,
    onSeen,
}: TapZonesOverlayProps) {
    const { t } = useLingui();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (layout === 'disabled') {
            setVisible(false);
            return;
        }
        if (!alwaysShow && !unseen) return;

        setVisible(true);
        if (unseen) onSeen();

        if (alwaysShow) return;
        const timer = window.setTimeout(() => setVisible(false), 2000);
        return () => window.clearTimeout(timer);
    }, [layout, triggerKey, alwaysShow, unseen, onSeen]);

    if (layout === 'disabled') return null;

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
