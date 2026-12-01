import { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { FetchSourceMangaType } from '@/lib/graphql/generated/graphql-base.types.ts';
import { GET_SOURCE_MANGAS_FETCH } from '@/lib/graphql/source/SourceMutation.ts';
import type {
    GetSourceMangasFetchMutation,
    GetSourceMangasFetchMutationVariables,
    MangaBaseFieldsFragment,
} from '@/lib/graphql/generated/graphql.ts';
import { MangaCoverCard } from '@/components/manga/MangaCoverCard.tsx';
import { PageHeader } from '@/components/layout/PageHeader.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { useLingui } from '@/i18n/index.ts';

interface SourceSearchResult {
    sourceId: string;
    sourceName: string;
    mangas: MangaBaseFieldsFragment[];
    error?: string;
}

export function GlobalSearchPage() {
    const navigate = useNavigate();
    const { t } = useLingui();
    const { data: sourcesData } = requestManager.useGetSourceList();

    const [query, setQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<SourceSearchResult[]>([]);

    const runSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed || !sourcesData?.sources.nodes.length) return;

        setSearching(true);
        setResults([]);

        const sources = sourcesData.sources.nodes.slice(0, 12);
        const settled = await Promise.all(
            sources.map(async (src): Promise<SourceSearchResult> => {
                try {
                    const res = await requestManager.graphQLClient.client.mutate<
                        GetSourceMangasFetchMutation,
                        GetSourceMangasFetchMutationVariables
                    >({
                        mutation: GET_SOURCE_MANGAS_FETCH,
                        variables: {
                            input: {
                                type: FetchSourceMangaType.Search,
                                source: src.id,
                                query: trimmed,
                                page: 1,
                            },
                        },
                    });
                    return {
                        sourceId: src.id,
                        sourceName: src.displayName,
                        mangas: res.data?.fetchSourceManga?.mangas ?? [],
                    };
                } catch (err) {
                    return {
                        sourceId: src.id,
                        sourceName: src.displayName,
                        mangas: [],
                        error: err instanceof Error ? err.message : 'Error',
                    };
                }
            }),
        );

        setResults(settled.filter((r) => r.mangas.length > 0));
        setSearching(false);
    };

    return (
        <div className="min-h-dvh">
            <PageHeader maxWidthClass="max-w-4xl">
                <form onSubmit={runSearch} className="flex flex-1 items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label={t`Back`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-fg hover:bg-surface-hover"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="flex flex-1 items-center gap-2 rounded-full border border-border bg-surface-elevated/85 px-3 py-1.5 backdrop-blur-md">
                        <Search className="h-4 w-4 shrink-0 text-muted" />
                        <input
                            type="search"
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t`Global search`}
                            className="w-full bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={searching}
                        className="shrink-0 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white shadow-xs"
                    >
                        {t`Search`}
                    </button>
                </form>
            </PageHeader>

            <main className="mx-auto max-w-5xl space-y-6 px-3 pt-4 sm:px-4">
                {searching ? (
                    <LoadingPlaceholder label={t`Searching across installed sources...`} />
                ) : results.length === 0 ? (
                    <div className="flex min-h-[45dvh] items-center justify-center text-sm text-muted">
                        {t`Enter a title to search across installed sources.`}
                    </div>
                ) : (
                    results.map((group) => (
                        <section key={group.sourceId} className="space-y-2">
                            <h2 className="px-1 text-sm font-bold text-fg">{group.sourceName}</h2>
                            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-2">
                                {group.mangas.map((m) => (
                                    <div key={m.id} className="w-32 shrink-0 sm:w-36">
                                        <MangaCoverCard manga={m} showInLibraryBadge />
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))
                )}
            </main>
        </div>
    );
}
