import { useEffect, useState } from 'react';
import { Check, Folder } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Categories } from '@/features/category/services/Categories.ts';
import { GET_CATEGORIES_BASE } from '@/lib/graphql/category/CategoryQuery.ts';
import { GET_MANGA_CATEGORIES } from '@/lib/graphql/manga/MangaQuery.ts';
import type {
    GetCategoriesBaseQuery,
    GetCategoriesBaseQueryVariables,
    GetMangaCategoriesQuery,
    GetMangaCategoriesQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { useLingui } from '@/i18n/index.ts';

interface CategorySelectProps {
    mangaId: number;
    addToLibrary?: boolean;
    isVisible?: boolean;
    onExit?: (result: { addToCategories: number[]; removeFromCategories: number[] }) => void;
    onSubmit?: (result: { addToCategories: number[]; removeFromCategories: number[] }) => void;
}

export function CategorySelect({ mangaId, onSubmit, onExit }: CategorySelectProps) {
    const { t } = useLingui();
    const { data: categoriesData, loading: catLoading } = requestManager.useGetCategories<
        GetCategoriesBaseQuery,
        GetCategoriesBaseQueryVariables
    >(GET_CATEGORIES_BASE);
    const { data: mangaData, loading: mangaLoading } = requestManager.useGetManga<
        GetMangaCategoriesQuery,
        GetMangaCategoriesQueryVariables
    >(GET_MANGA_CATEGORIES, mangaId);

    const allCategories = Categories.getUserCreated(categoriesData?.categories.nodes ?? []);
    const initialList = (mangaData?.manga?.categories?.nodes ?? []).map((c) => c.id);
    const initialKey = initialList.join(',');

    const [selected, setSelected] = useState<Set<number>>(() => new Set(initialList));

    // Sync selection once initial category list finishes loading
    useEffect(() => {
        if (!mangaData?.manga) return;
        setSelected(new Set(initialList));
    }, [initialKey, Boolean(mangaData?.manga)]);

    const toggle = (id: number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleConfirm = () => {
        const initialSet = new Set(initialList);
        const addToCategories = [...selected].filter((id) => !initialSet.has(id));
        const removeFromCategories = [...initialSet].filter((id) => !selected.has(id));
        const result = { addToCategories, removeFromCategories };
        onSubmit?.(result);
        onExit?.(result);
    };

    const handleCancel = () => {
        onExit?.({ addToCategories: [], removeFromCategories: [] });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-fg">
                <Folder className="h-5 w-5 text-accent" />
                <span>{t`Select categories`}</span>
            </div>

            {catLoading || mangaLoading ? (
                <div className="py-6 text-center text-xs text-muted">{t`Loading...`}</div>
            ) : allCategories.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted">
                    {t`No categories available`}
                </div>
            ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                    {allCategories.map((cat) => {
                        const checked = selected.has(cat.id);
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() => toggle(cat.id)}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-hover"
                            >
                                <span className="text-fg">{cat.name}</span>
                                <span
                                    className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                                        checked
                                            ? 'border-accent bg-accent text-white'
                                            : 'border-border bg-transparent'
                                    }`}
                                >
                                    {checked && <Check className="h-3.5 w-3.5" />}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
                <button
                    type="button"
                    onClick={handleCancel}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-muted hover:bg-surface-hover hover:text-fg"
                >
                    {t`Cancel`}
                </button>
                <button
                    type="button"
                    onClick={handleConfirm}
                    className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm hover:brightness-110"
                >
                    {t`Confirm`}
                </button>
            </div>
        </div>
    );
}
