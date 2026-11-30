import { Copy, Download, ExternalLink, Share2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { useLingui } from '@/i18n/index.ts';

export interface PageActionTarget {
    index: number;
    url: string;
}

interface ReaderPageActionsSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pages: PageActionTarget[];
}

async function fetchImageBlob(url: string): Promise<Blob> {
    const validUrl = requestManager.getValidImgUrlFor(url);
    const req = await requestManager.requestImage(validUrl);
    try {
        const src = await req.response;
        const res = await fetch(src);
        return await res.blob();
    } finally {
        req.cleanup();
    }
}

async function blobToPngBlob(blob: Blob): Promise<Blob> {
    if (blob.type === 'image/png') return blob;
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        bmp.close();
        throw new Error('Canvas unsupported');
    }
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((out) => (out ? resolve(out) : reject(new Error('PNG encode failed'))), 'image/png');
    });
}

async function stitchSpreadPng(firstUrl: string, secondUrl: string): Promise<Blob> {
    const [b1, b2] = await Promise.all([fetchImageBlob(firstUrl), fetchImageBlob(secondUrl)]);
    const [img1, img2] = await Promise.all([createImageBitmap(b1), createImageBitmap(b2)]);
    const width = img1.width + img2.width;
    const height = Math.max(img1.height, img2.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        img1.close();
        img2.close();
        throw new Error('Canvas unsupported');
    }
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img1, 0, (height - img1.height) / 2);
    ctx.drawImage(img2, img1.width, (height - img2.height) / 2);
    img1.close();
    img2.close();
    return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((out) => (out ? resolve(out) : reject(new Error('Spread stitch failed'))), 'image/png');
    });
}

function triggerDownload(blob: Blob, filename: string) {
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function ReaderPageActionsSheet({
    open,
    onOpenChange,
    pages,
}: ReaderPageActionsSheetProps) {
    const { t } = useLingui();
    const isSpread = pages.length === 2 && pages[0].index !== pages[1].index;
    const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    const handleCopy = async (getBlob: () => Promise<Blob>) => {
        try {
            const png = await blobToPngBlob(await getBlob());
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
            Notifications.success(t`Image copied`);
            onOpenChange(false);
        } catch {
            Notifications.error(t`Image copy failed`);
        }
    };

    const handleSave = async (getBlob: () => Promise<Blob>, filename: string) => {
        try {
            const blob = await getBlob();
            triggerDownload(blob, filename);
            Notifications.success(t`Image saved`);
            onOpenChange(false);
        } catch {
            Notifications.error(t`Failed to update`);
        }
    };

    const handleShare = async (getBlob: () => Promise<Blob>, filename: string) => {
        try {
            const blob = await getBlob();
            const file = new File([blob], filename, { type: blob.type || 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: filename });
            } else {
                triggerDownload(blob, filename);
            }
            onOpenChange(false);
        } catch {
            // Cancelled or unsupported
        }
    };

    const renderRow = (
        label: string,
        getBlob: () => Promise<Blob>,
        filename: string,
        rawUrl?: string,
    ) => (
        <div key={label} className="space-y-2">
            <div className="text-xs font-semibold text-muted">{label}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                    type="button"
                    onClick={() => handleCopy(getBlob)}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover"
                >
                    <Copy className="h-4 w-4 text-accent" />
                    <span>{t`Copy image`}</span>
                </button>
                <button
                    type="button"
                    onClick={() => handleSave(getBlob, filename)}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover"
                >
                    <Download className="h-4 w-4 text-accent" />
                    <span>{t`Save image`}</span>
                </button>
                {canShareFiles && (
                    <button
                        type="button"
                        onClick={() => handleShare(getBlob, filename)}
                        className="flex items-center justify-center gap-2 rounded-2xl bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover"
                    >
                        <Share2 className="h-4 w-4 text-accent" />
                        <span>{t`Share image`}</span>
                    </button>
                )}
                {rawUrl && (
                    <a
                        href={requestManager.getValidImgUrlFor(rawUrl)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onOpenChange(false)}
                        className="flex items-center justify-center gap-2 rounded-2xl bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-fg hover:bg-surface-hover"
                    >
                        <ExternalLink className="h-4 w-4 text-accent" />
                        <span>{t`Open image`}</span>
                    </a>
                )}
            </div>
        </div>
    );

    return (
        <BottomSheet open={open} onOpenChange={onOpenChange} title={t`Page actions`}>
            <div className="space-y-4">
                {pages.length > 0 && !isSpread &&
                    renderRow(
                        `${t`Page`} ${pages[0].index + 1} ${t`pageUnit`}`,
                        () => fetchImageBlob(pages[0].url),
                        `page-${pages[0].index + 1}.png`,
                        pages[0].url,
                    )}

                {isSpread && (
                    <>
                        {renderRow(
                            `${t`First page`} (${pages[0].index + 1})`,
                            () => fetchImageBlob(pages[0].url),
                            `page-${pages[0].index + 1}.png`,
                            pages[0].url,
                        )}
                        {renderRow(
                            `${t`Second page`} (${pages[1].index + 1})`,
                            () => fetchImageBlob(pages[1].url),
                            `page-${pages[1].index + 1}.png`,
                            pages[1].url,
                        )}
                        {renderRow(
                            t`Combined spread`,
                            () => stitchSpreadPng(pages[0].url, pages[1].url),
                            `spread-${pages[0].index + 1}-${pages[1].index + 1}.png`,
                        )}
                    </>
                )}
            </div>
        </BottomSheet>
    );
}
