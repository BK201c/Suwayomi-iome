import { useMemo, useState } from 'react';
import {
    ArrowUpDown,
    BookCheck,
    CheckSquare,
    Download,
    RefreshCw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_CATEGORIES_LIBRARY } from '@/lib/graphql/category/CategoryQuery.ts';
import type {
    GetCategoriesLibraryQuery,
    GetCategoriesLibraryQueryVariables,
    MangaLibraryFieldsFragment,
} from '@/lib/graphql/generated/graphql.ts';
import { MangaCoverCard } from '@/components/manga/MangaCoverCard.tsx';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { Mangas } from '@/features/manga/services/Mangas.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useThemeStore } from '@/state/themeStore.ts';
import { AppStorage } from '@/lib/storage/AppStorage.ts';
import { useLingui } from '@/i18n/index.ts';

type LibrarySortBy = 'title' | 'unread' | 'inLibraryAt' | 'latestUploaded' | 'latestFetched';

interface LibraryOptions {
    unread: boolean | null;
    downloaded: boolean | null;
    bookmarked: boolean | null;
    sortBy: LibrarySortBy;
    sortDesc: boolean;
}

const DEFAULT_OPTIONS: LibraryOptions = {
    unread: null,
    downloaded: null,
    bookmarked: null,
    sortBy: 'title',
    sortDesc: false,
};

const OPTIONS_STORAGE_KEY = 'iome_library_options';

export function LibraryPage() {
    const { t } = useLingui();
    const { gridColumns, setGridColumns } = useThemeStore();

    const [options, setOptions] = useState<LibraryOptions>(() => ({
        ...DEFAULT_OPTIONS,
        ...AppStorage.local.getItemParsed<Partial<LibraryOptions> | null>(OPTIONS_STORAGE_KEY, null),
    }));
    const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterOpen, setFilterOpen] = useState(false);
    const [selectMode, setSelectMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [isUpdatingLibrary, setIsUpdatingLibrary] = useState(false);

    const updateOptions = (patch: Partial<LibraryOptions>) => {
        setOptions((prev) => {
            const next = { ...prev, ...patch };
            AppStorage.local.setItem(OPTIONS_STORAGE_KEY, next);
            return next;
        });
    };

    const { data: catData, loading: catLoading } = requestManager.useGetCategories<
        GetCategoriesLibraryQuery,
        GetCategoriesLibraryQueryVariables
    >(GET_CATEGORIES_LIBRARY);

    const categories = useMemo(() => {
        const nodes = catData?.categories.nodes ?? [];
        const nonEmpty = nodes.filter(
            (c) => (c.mangas?.totalCount ?? 0) > 0 || !c.isDefaultCategory,
        );
        return nonEmpty.length ? nonEmpty : nodes;
    }, [catData]);

    const currentCategory = useMemo(() => {
        if (!categories.length) return null;
        if (activeCategoryId != null) {
            const found = categories.find((c) => c.id === activeCategoryId);
            if (found) return found;
        }
        return categories[0];
    }, [categories, activeCategoryId]);

    const { data: mangaData, loading: mangasLoading } = requestManager.useGetCategoryMangas(
        currentCategory?.id ?? 0,
        currentCategory ? Boolean(currentCategory.isDefaultCategory) : true,
        { skip: !currentCategory },
    );

    const filteredMangas = useMemo(() => {
        const nodes: MangaLibraryFieldsFragment[] = mangaData?.mangas.nodes ?? [];
        const q = searchQuery.trim().toLowerCase();

        const filtered = nodes.filter((m) => {
            if (q && !m.title.toLowerCase().includes(q)) return false;
            if (options.unread === true && (m.unreadCount ?? 0) === 0) return false;
            if (options.unread === false && (m.unreadCount ?? 0) > 0) return false;
            if (options.downloaded === true && (m.downloadCount ?? 0) === 0) return false;
            if (options.downloaded === false && (m.downloadCount ?? 0) > 0) return false;
            if (options.bookmarked === true && (m.bookmarkCount ?? 0) === 0) return false;
            if (options.bookmarked === false && (m.bookmarkCount ?? 0) > 0) return false;
            return true;
        });

        const sorted = [...filtered].sort((a, b) => {
            let cmp = 0;
            switch (options.sortBy) {
                case 'unread':
                    cmp = (a.unreadCount ?? 0) - (b.unreadCount ?? 0);
                    break;
                case 'inLibraryAt':
                    cmp = Number(a.inLibraryAt ?? 0) - Number(b.inLibraryAt ?? 0);
                    break;
                case 'latestUploaded':
                    cmp =
                        Number(a.latestUploadedChapter?.uploadDate ?? 0) -
                        Number(b.latestUploadedChapter?.uploadDate ?? 0);
                    break;
                case 'latestFetched':
                    cmp =
                        Number(a.latestFetchedChapter?.fetchedAt ?? 0) -
                        Number(b.latestFetchedChapter?.fetchedAt ?? 0);
                    break;
                case 'title':
                default:
                    cmp = a.title.localeCompare(b.title);
                    break;
            }
            return options.sortDesc ? -cmp : cmp;
        });

        return sorted;
    }, [mangaData, searchQuery, options]);

    const handleGlobalUpdate = async () => {
        setIsUpdatingLibrary(true);
        try {
            const catIds = currentCategory ? [currentCategory.id] : undefined;
            await requestManager.startGlobalUpdate(catIds).response;
            Notifications.info(t`Updating library`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setIsUpdatingLibrary(false);
        }
    };

    const toggleSelect = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleBatchAction = async (
        action: 'mark_as_read' | 'mark_as_unread' | 'download' | 'remove_from_library',
    ) => {
        const ids = [...selectedIds];
        if (!ids.length) return;
        try {
            await Mangas.performAction(action, ids, {});
            setSelectedIds(new Set());
            setSelectMode(false);
        } catch {
            // Errors and cancellations are handled inside Mangas service
        }
    };

    const gridColsClass =
        gridColumns === 2
            ? 'grid-cols-2'
            : gridColumns === 3
              ? 'grid-cols-3'
              : gridColumns === 4
                ? 'grid-cols-4'
                : gridColumns === 5
                  ? 'grid-cols-5'
                  : gridColumns === 6
                    ? 'grid-cols-6'
                    : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7';

    return (
        <div className="min-h-dvh">
            {/* Compact sticky Liquid Glass header */}
            <header className="frosted-bar safe-top-bar sticky top-0 z-20">
                <div className="flex h-13 items-center justify-between gap-2 px-4">
                    {searchOpen ? (
                        <div className="glass-pill flex flex-1 items-center gap-2 rounded-full px-3.5 py-1.5">
                            <Search className="h-4 w-4 shrink-0 text-muted" />
                            <input
                                type="search"
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t`Search`}
                                className="w-full bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchQuery('');
                                    setSearchOpen(false);
                                }}
                                aria-label={t`Close`}
                                className="rounded-full p-1 text-muted hover:text-fg"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="flex min-w-0 items-baseline gap-2">
                                <h1 className="truncate text-lg font-bold tracking-tight text-fg">
                                    {t`Library`}
                                </h1>
                                <span className="text-xs font-medium text-muted">
                                    {filteredMangas.length}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSearchOpen(true)}
                                    aria-label={t`Search`}
                                    className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:text-fg"
                                >
                                    <Search className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilterOpen(true)}
                                    aria-label={t`Filter`}
                                    className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:text-fg"
                                >
                                    <SlidersHorizontal className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectMode((v) => !v);
                                        setSelectedIds(new Set());
                                    }}
                                    aria-label={t`Select`}
                                    className={`glass-pill flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                                        selectMode
                                            ? 'bg-accent-soft text-accent'
                                            : 'text-muted hover:text-fg'
                                    }`}
                                >
                                    <CheckSquare className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGlobalUpdate}
                                    disabled={isUpdatingLibrary}
                                    aria-label={t`Refresh`}
                                    className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:text-fg disabled:opacity-50"
                                >
                                    <RefreshCw className={`h-4 w-4 ${isUpdatingLibrary ? 'animate-spin text-accent' : ''}`} />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </header>

            {/* Non-sticky scrollable category pill bar & grid body */}
            <div className="px-3 pt-3 sm:px-4">
                {categories.length > 1 && (
                    <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-0.5">
                        {categories.map((cat) => {
                            const active = currentCategory?.id === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setActiveCategoryId(cat.id)}
                                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                        active
                                            ? 'bg-accent text-white shadow-sm'
                                            : 'glass-pill text-muted hover:text-fg'
                                    }`}
                                >
                                    {cat.name}
                                    {active && (
                                        <span className="ml-1.5 text-white/80">
                                            {filteredMangas.length}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
                {(catLoading || mangasLoading) && !filteredMangas.length ? (
                    <LoadingPlaceholder label={t`Loading library...`} />
                ) : filteredMangas.length === 0 ? (
                    <div className="flex min-h-[45dvh] flex-col items-center justify-center gap-2 text-center text-muted">
                        <p className="text-sm font-medium text-fg">
                            {searchQuery ? t`No matching manga` : t`Your library is empty`}
                        </p>
                        <p className="text-xs text-muted">
                            {searchQuery
                                ? t`Try clearing the search query or filters.`
                                : t`Add manga from Browse to start building your collection.`}
                        </p>
                    </div>
                ) : (
                    <div className={`grid ${gridColsClass} gap-2.5 sm:gap-3.5`}>
                        {filteredMangas.map((manga, idx) => (
                            <MangaCoverCard
                                key={manga.id}
                                manga={manga}
                                priority={idx < 10}
                                selectable={selectMode}
                                selected={selectedIds.has(manga.id)}
                                onSelectToggle={toggleSelect}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Batch action bar */}
            {selectMode && selectedIds.size > 0 && (
                <div className="liquid-dock fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-30 mx-auto flex max-w-xl items-center justify-between gap-2 rounded-[24px] px-3.5 py-2.5 md:bottom-5">
                    <span className="text-xs font-semibold text-fg">
                        {selectedIds.size} {t`selected`}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleBatchAction('download')}
                            aria-label="Download unread"
                            className="rounded-xl bg-surface-elevated p-2 text-fg hover:bg-surface-hover"
                        >
                            <Download className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleBatchAction('mark_as_read')}
                            aria-label={t`Mark all read`}
                            className="rounded-xl bg-surface-elevated p-2 text-fg hover:bg-surface-hover"
                        >
                            <BookCheck className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleBatchAction('remove_from_library')}
                            className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/25"
                        >
                            {t`Remove`}
                        </button>
                    </div>
                </div>
            )}

            {/* Filter & Display Vaul Bottom Sheet */}
            <BottomSheet open={filterOpen} onOpenChange={setFilterOpen} title={`${t`Filter`} & ${t`Sort`}`}>
                <div className="space-y-5">
                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{t`Filter`}</h3>
                        <div className="flex flex-wrap gap-2">
                            {(
                                [
                                    ['unread', t`Unread`],
                                    ['downloaded', t`Downloaded`],
                                    ['bookmarked', t`Bookmarked`],
                                ] as const
                            ).map(([key, label]) => {
                                const val = options[key];
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() =>
                                            updateOptions({
                                                [key]: val === null ? true : val === true ? false : null,
                                            })
                                        }
                                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                            val === true
                                                ? 'bg-accent text-white'
                                                : val === false
                                                  ? 'bg-rose-500/20 text-rose-300'
                                                  : 'bg-surface-elevated text-muted hover:text-fg'
                                        }`}
                                    >
                                        {label}
                                        {val === true ? ` · ${t`Only`}` : val === false ? ` · ${t`Excluded`}` : ''}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{t`Sort`}</h3>
                            <button
                                type="button"
                                onClick={() => updateOptions({ sortDesc: !options.sortDesc })}
                                className="inline-flex items-center gap-1 rounded-full bg-surface-elevated px-3 py-1 text-xs font-medium text-fg"
                            >
                                <ArrowUpDown className="h-3.5 w-3.5 text-accent" />
                                {options.sortDesc ? t`Descending` : t`Ascending`}
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    ['title', t`Title`],
                                    ['unread', t`Unread count`],
                                    ['latestUploaded', t`Latest chapter`],
                                    ['latestFetched', t`By date fetched`],
                                    ['inLibraryAt', t`Date added`],
                                ] as const
                            ).map(([val, label]) => (
                                <button
                                    key={val}
                                    type="button"
                                    onClick={() => updateOptions({ sortBy: val })}
                                    className={`rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                                        options.sortBy === val
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted hover:text-fg'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{t`Grid columns`}</h3>
                        <div className="flex flex-wrap gap-2">
                            {(['auto', 2, 3, 4, 5, 6] as const).map((cols) => (
                                <button
                                    key={String(cols)}
                                    type="button"
                                    onClick={() => setGridColumns(cols)}
                                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                                        gridColumns === cols
                                            ? 'bg-accent text-white'
                                            : 'bg-surface-elevated text-muted hover:text-fg'
                                    }`}
                                >
                                    {cols === 'auto' ? t`Auto` : cols}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </BottomSheet>
        </div>
    );
}
