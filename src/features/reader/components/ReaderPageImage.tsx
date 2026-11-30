import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useAuthenticatedImage } from '@/hooks/useAuthenticatedImage.ts';
import { useReaderPageBrightnessFilter } from '@/features/reader/components/ReaderOverlays.tsx';

interface ReaderPageImageProps {
    url: string;
    index: number;
    eager: boolean;
    retryNonce?: number;
    cropBorders?: boolean;
    splitHalf?: 'left' | 'right' | null;
    rotateDeg?: 0 | 90 | -90;
    className?: string;
    style?: React.CSSProperties;
    onDimensions?: (index: number, width: number, height: number) => void;
}

const croppedBlobCache = new Map<string, string>();

async function computeCroppedImageUrl(srcUrl: string): Promise<string> {
    const cached = croppedBlobCache.get(srcUrl);
    if (cached) return cached;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = srcUrl;
    });

    const maxSample = 600;
    const scale = Math.min(1, maxSample / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const sw = Math.max(1, Math.round(img.naturalWidth * scale));
    const sh = Math.max(1, Math.round(img.naturalHeight * scale));

    const probe = document.createElement('canvas');
    probe.width = sw;
    probe.height = sh;
    const pctx = probe.getContext('2d');
    if (!pctx) return srcUrl;
    pctx.drawImage(img, 0, 0, sw, sh);

    const data = pctx.getImageData(0, 0, sw, sh).data;
    const isBorderPixel = (r: number, g: number, b: number, a: number) => {
        if (a < 16) return true;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const isWhite = min > 240;
        const isBlack = max < 18;
        return (isWhite || isBlack) && max - min < 18;
    };

    let top = 0;
    let bottom = sh - 1;
    let left = 0;
    let right = sw - 1;

    const rowIsBorder = (y: number) => {
        for (let x = 0; x < sw; x += 2) {
            const idx = (y * sw + x) * 4;
            if (!isBorderPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) return false;
        }
        return true;
    };
    const colIsBorder = (x: number) => {
        for (let y = top; y <= bottom; y += 2) {
            const idx = (y * sw + x) * 4;
            if (!isBorderPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) return false;
        }
        return true;
    };

    while (top < sh * 0.25 && rowIsBorder(top)) top++;
    while (bottom > sh * 0.75 && rowIsBorder(bottom)) bottom--;
    while (left < sw * 0.25 && colIsBorder(left)) left++;
    while (right > sw * 0.75 && colIsBorder(right)) right--;

    if (top === 0 && bottom === sh - 1 && left === 0 && right === sw - 1) {
        return srcUrl;
    }

    const sx = Math.round(left / scale);
    const sy = Math.round(top / scale);
    const cw = Math.max(1, Math.round((right - left + 1) / scale));
    const ch = Math.max(1, Math.round((bottom - top + 1) / scale));

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d');
    if (!octx) return srcUrl;
    octx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);

    const blobUrl = await new Promise<string>((resolve) => {
        out.toBlob((blob) => {
            if (!blob) resolve(srcUrl);
            else resolve(URL.createObjectURL(blob));
        }, 'image/png');
    });

    if (blobUrl !== srcUrl) {
        croppedBlobCache.set(srcUrl, blobUrl);
    }
    return blobUrl;
}

export function ReaderPageImage({
    url,
    index,
    eager,
    retryNonce = 0,
    cropBorders = false,
    splitHalf = null,
    rotateDeg = 0,
    className,
    style,
    onDimensions,
}: ReaderPageImageProps) {
    const { targetRef, src, loading, errored, retry } = useAuthenticatedImage<HTMLDivElement>(url, {
        eager,
        priority: eager,
    });
    const brightnessStyle = useReaderPageBrightnessFilter();
    const [croppedSrc, setCroppedSrc] = useState<string | null>(null);
    const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

    useEffect(() => {
        if (retryNonce > 0 && errored) {
            retry();
        }
    }, [retryNonce, errored, retry]);

    useEffect(() => {
        let cancelled = false;
        if (!cropBorders || !src || errored) {
            setCroppedSrc(null);
            return;
        }
        computeCroppedImageUrl(src)
            .then((res) => {
                if (!cancelled) setCroppedSrc(res);
            })
            .catch(() => {
                if (!cancelled) setCroppedSrc(null);
            });
        return () => {
            cancelled = true;
        };
    }, [cropBorders, src, errored]);

    const displaySrc = croppedSrc ?? src;

    const rotateStyle: React.CSSProperties =
        rotateDeg !== 0 ? { transform: `rotate(${rotateDeg}deg)` } : {};

    const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const img = e.currentTarget;
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
            onDimensions?.(index, img.naturalWidth, img.naturalHeight);
        }
    };

    return (
        <div
            ref={targetRef}
            className="flex h-full w-full items-center justify-center"
        >
            {displaySrc && !errored ? (
                splitHalf ? (
                    <div
                        className="relative max-h-full max-w-full overflow-hidden"
                        style={{
                            aspectRatio: naturalSize ? `${naturalSize.w / 2} / ${naturalSize.h}` : '2 / 3',
                            height: style?.height ?? 'auto',
                            width: style?.width ?? '100%',
                        }}
                    >
                        <img
                            src={displaySrc}
                            alt={`Page ${index + 1}`}
                            decoding="async"
                            draggable={false}
                            onLoad={handleImgLoad}
                            className="block h-full max-w-none select-none object-contain"
                            style={{
                                width: '200%',
                                transform: splitHalf === 'right' ? 'translateX(-50%)' : 'translateX(0)',
                                ...brightnessStyle,
                            }}
                        />
                    </div>
                ) : (
                    <img
                        src={displaySrc}
                        alt={`Page ${index + 1}`}
                        decoding="async"
                        draggable={false}
                        onLoad={handleImgLoad}
                        className={className ?? 'mx-auto block h-auto w-full select-none'}
                        style={{
                            ...brightnessStyle,
                            ...rotateStyle,
                            ...style,
                        }}
                    />
                )
            ) : loading ? (
                <div className="flex h-64 w-full items-center justify-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                </div>
            ) : (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        retry();
                    }}
                    className="my-8 inline-flex items-center gap-2 rounded-xl bg-surface px-4 py-2 text-xs font-semibold text-fg ring-1 ring-border"
                >
                    <RotateCw className="h-4 w-4" />
                    Page {index + 1} · Retry
                </button>
            )}
        </div>
    );
}
