import { Link } from 'react-router-dom';
import { BookMarked, Check, Download } from 'lucide-react';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage.tsx';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { useThemeStore } from '@/state/themeStore.ts';

export interface MangaCardItem {
    id: number;
    title: string;
    thumbnailUrl?: string | null;
    unreadCount?: number;
    downloadCount?: number;
    inLibrary?: boolean;
}

interface MangaCoverCardProps {
    manga: MangaCardItem;
    selectable?: boolean;
    selected?: boolean;
    onSelectToggle?: (id: number) => void;
    showInLibraryBadge?: boolean;
    priority?: boolean;
}

export function MangaCoverCard({
    manga,
    selectable = false,
    selected = false,
    onSelectToggle,
    showInLibraryBadge = false,
    priority = false,
}: MangaCoverCardProps) {
    const showDownloadBadge = useThemeStore((s) => s.showDownloadBadge);
    const showUnreadBadge = useThemeStore((s) => s.showUnreadBadge);
    const showDownloadPill = showDownloadBadge && (manga.downloadCount ?? 0) > 0;
    const showUnreadPill = showUnreadBadge && (manga.unreadCount ?? 0) > 0;
    const to = AppRoutes.manga.path(manga.id);

    const handleClick = (e: React.MouseEvent) => {
        if (selectable && onSelectToggle) {
            e.preventDefault();
            onSelectToggle(manga.id);
        }
    };

    return (
        <Link
            to={to}
            onClick={handleClick}
            className={`group relative block overflow-hidden rounded-2xl bg-surface transition-transform duration-150 active:scale-[0.98] ${
                selected ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : 'ring-1 ring-border/70'
            }`}
        >
            <div className="relative aspect-[2/3] w-full overflow-hidden">
                <AuthenticatedImage
                    src={manga.thumbnailUrl}
                    alt={manga.title}
                    priority={priority}
                    wrapperClassName="h-full w-full"
                    className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                        showInLibraryBadge && manga.inLibrary ? 'brightness-75' : ''
                    }`}
                />

                {/* Bottom scrim for legible cover title */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                {/* Top badges (unread + downloaded) */}
                {(showDownloadPill || showUnreadPill) && (
                    <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap gap-1">
                        {showDownloadPill && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600/90 px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-xs">
                                <Download className="h-2.5 w-2.5" />
                                {manga.downloadCount}
                            </span>
                        )}
                        {showUnreadPill && (
                            <span className="inline-flex items-center rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                                {manga.unreadCount}
                            </span>
                        )}
                    </div>
                )}

                {/* In-library badge for Browse/Search views */}
                {showInLibraryBadge && manga.inLibrary && (
                    <div className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                        <BookMarked className="h-3 w-3" />
                    </div>
                )}

                {/* Selection overlay */}
                {selectable && (
                    <div
                        className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                            selected
                                ? 'border-accent bg-accent text-white'
                                : 'border-white/70 bg-black/40 text-transparent backdrop-blur-xs'
                        }`}
                    >
                        <Check className="h-3.5 w-3.5" />
                    </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 pt-3 pb-2">
                    <p className="line-clamp-2 text-xs font-medium leading-snug text-white drop-shadow-sm">
                        {manga.title}
                    </p>
                </div>
            </div>
        </Link>
    );
}
