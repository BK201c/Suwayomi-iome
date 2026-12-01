import { useCallback, useRef } from 'react';

interface BrandPageSeekBarProps {
    axis?: 'horizontal' | 'vertical';
    currentValue: number; // 0-based
    maxValue: number; // total count (>= 1)
    inverted?: boolean; // RTL horizontal
    onChanged: (pageIndex: number) => void;
    className?: string;
}

export function BrandPageSeekBar({
    axis = 'horizontal',
    currentValue,
    maxValue,
    inverted = false,
    onChanged,
    className = '',
}: BrandPageSeekBarProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const total = Math.max(1, maxValue);
    const clamped = Math.max(0, Math.min(total - 1, currentValue));
    const rawFrac = total > 1 ? clamped / (total - 1) : 0;
    const visualFrac = axis === 'horizontal' && inverted ? 1 - rawFrac : rawFrac;

    const handlePointerAt = useCallback(
        (clientX: number, clientY: number) => {
            const el = trackRef.current;
            if (!el || total <= 1) return;
            const rect = el.getBoundingClientRect();
            let frac =
                axis === 'horizontal'
                    ? (clientX - rect.left) / Math.max(1, rect.width)
                    : (clientY - rect.top) / Math.max(1, rect.height);
            frac = Math.max(0, Math.min(1, frac));
            if (axis === 'horizontal' && inverted) {
                frac = 1 - frac;
            }
            const nextPage = Math.round(frac * (total - 1));
            if (nextPage !== clamped) {
                onChanged(nextPage);
            }
        },
        [axis, inverted, total, clamped, onChanged],
    );

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        handlePointerAt(e.clientX, e.clientY);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        handlePointerAt(e.clientX, e.clientY);
    };

    const tickCount = Math.min(total, 40);
    const ticks = tickCount > 1 ? Array.from({ length: tickCount }, (_, i) => i / (tickCount - 1)) : [];

    if (axis === 'vertical') {
        return (
            <div
                className={`flex w-11 flex-col items-center rounded-full border border-border bg-surface/80 py-3 shadow-lg backdrop-blur-2xl backdrop-saturate-150 ${className}`}
            >
                <span className="mb-2 text-[11px] font-semibold tabular-nums text-fg">
                    {clamped + 1}
                </span>

                <div
                    ref={trackRef}
                    role="slider"
                    aria-label="Page seekbar"
                    aria-valuemin={1}
                    aria-valuemax={total}
                    aria-valuenow={clamped + 1}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    className="relative flex w-7 flex-1 touch-none cursor-pointer justify-center py-1"
                >
                    <div className="relative h-full w-2 overflow-hidden rounded-full bg-accent/20">
                        <div
                            className="absolute inset-x-0 top-0 rounded-full bg-accent"
                            style={{ height: `${visualFrac * 100}%` }}
                        />
                        {ticks.map((pos, idx) => (
                            <span
                                key={idx}
                                className="absolute left-1/2 h-0.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg/35"
                                style={{ top: `${pos * 100}%` }}
                            />
                        ))}
                    </div>
                    <div
                        className="pointer-events-none absolute left-1/2 h-1.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-md ring-2 ring-white/80"
                        style={{ top: `${visualFrac * 100}%` }}
                    />
                </div>

                <span className="mt-2 text-[11px] font-semibold tabular-nums text-muted">
                    {total}
                </span>
            </div>
        );
    }

    const leadingLabel = inverted ? total : clamped + 1;
    const trailingLabel = inverted ? clamped + 1 : total;

    return (
        <div
            className={`flex h-11 flex-1 items-center gap-3 rounded-full border border-border bg-surface/80 px-4 shadow-lg backdrop-blur-2xl backdrop-saturate-150 ${className}`}
        >
            <span className="min-w-6 text-center text-xs font-semibold tabular-nums text-fg">
                {leadingLabel}
            </span>

            <div
                ref={trackRef}
                role="slider"
                aria-label="Page seekbar"
                aria-valuemin={1}
                aria-valuemax={total}
                aria-valuenow={clamped + 1}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                className="relative flex h-7 flex-1 touch-none cursor-pointer items-center"
            >
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-accent/20">
                    <div
                        className="absolute inset-y-0 rounded-full bg-accent"
                        style={
                            inverted
                                ? { right: 0, width: `${(1 - visualFrac) * 100}%` }
                                : { left: 0, width: `${visualFrac * 100}%` }
                        }
                    />
                    {ticks.map((pos, idx) => (
                        <span
                            key={idx}
                            className="absolute top-1/2 h-0.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg/35"
                            style={{ left: `${pos * 100}%` }}
                        />
                    ))}
                </div>
                <div
                    className="pointer-events-none absolute top-1/2 h-6 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-md ring-2 ring-white/80"
                    style={{ left: `${visualFrac * 100}%` }}
                />
            </div>

            <span className="min-w-6 text-center text-xs font-semibold tabular-nums text-muted">
                {trailingLabel}
            </span>
        </div>
    );
}
