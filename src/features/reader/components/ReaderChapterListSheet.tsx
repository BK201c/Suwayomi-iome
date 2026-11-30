import { useEffect, useRef } from 'react';
import { Bookmark, Check, Download } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import type { ChapterReaderFieldsFragment } from '@/lib/graphql/generated/graphql.ts';
import { useLingui } from '@/i18n/index.ts';

interface ReaderChapterListSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    chapters: ChapterReaderFieldsFragment[];
    currentChapterId?: number;
    onSelectChapter: (chapter: ChapterReaderFieldsFragment) => void;
}

export function ReaderChapterListSheet({
    open,
    onOpenChange,
    chapters,
    currentChapterId,
    onSelectChapter,
}: ReaderChapterListSheetProps) {
    const { t } = useLingui();
    const activeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const timer = window.setTimeout(() => {
            activeRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
        }, 60);
        return () => window.clearTimeout(timer);
    }, [open]);

    return (
        <BottomSheet open={open} onOpenChange={onOpenChange} title={t`Chapter list`}>
            <div className="space-y-1.5">
                {chapters.map((ch) => {
                    const isCurrent = ch.id === currentChapterId;
                    return (
                        <button
                            key={ch.id}
                            ref={isCurrent ? activeRef : undefined}
                            type="button"
                            onClick={() => {
                                onOpenChange(false);
                                if (!isCurrent) onSelectChapter(ch);
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                                isCurrent
                                    ? 'bg-accent-soft text-accent ring-1 ring-accent/35'
                                    : 'bg-surface-elevated/60 text-fg hover:bg-surface-hover'
                            }`}
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                    {ch.isBookmarked && (
                                        <Bookmark className="h-3.5 w-3.5 shrink-0 fill-accent text-accent" />
                                    )}
                                    <span
                                        className={`truncate text-sm font-medium ${
                                            ch.isRead && !isCurrent ? 'text-muted' : ''
                                        }`}
                                    >
                                        {ch.name}
                                    </span>
                                </div>
                                {(ch.scanlator || ch.lastPageRead > 0) && (
                                    <div className="mt-0.5 flex items-center gap-2 truncate text-[11px] text-muted">
                                        {ch.scanlator && <span className="truncate">{ch.scanlator}</span>}
                                        {!ch.isRead && ch.lastPageRead > 0 && (
                                            <span className="shrink-0">
                                                {t`Page`} {ch.lastPageRead + 1} {t`pageUnit`}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5 text-muted">
                                {ch.isDownloaded && <Download className="h-3.5 w-3.5 text-emerald-400" />}
                                {ch.isRead && <Check className="h-3.5 w-3.5 text-accent" />}
                            </div>
                        </button>
                    );
                })}
            </div>
        </BottomSheet>
    );
}
