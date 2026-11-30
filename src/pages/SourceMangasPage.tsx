import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, X } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_SOURCE_BROWSE } from '@/lib/graphql/source/SourceQuery.ts';
import type {
    GetSourceBrowseQuery,
    GetSourceBrowseQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { MangaCoverCard } from '@/components/manga/MangaCoverCard.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { useLingui } from '@/i18n/index.ts';

type SourceFeed = 'popular' | 'latest' | 'search';

function PaginatedResultGrid({
    loadPage,
    pages,
}: {
    loadPage: (page: number) => Promise<unknown>;
    pages: ReturnType<typeof requestManager.useGetSourcePopularMangas>[1];
}) {
    const { t } = useLingui();
    const lastPage = pages[pages.length - 1];
    const isLoading = !pages.length || !!lastPage?.isLoading;
    const hasNextPage = !!lastPage?.data?.fetchSourceManga?.hasNextPage;
    const mangas = pages.flatMap((p) => p.data?.fetchSourceManga?.mangas ?? []);

    if (isLoading && !mangas.length) {
        return <LoadingPlaceholder label={t`Fetching source entries...`} />;
    }

    if (mangas.length === 0) {
        return (
            <div className="flex min-h-[45dvh] items-center justify-center text-sm text-muted">
                {t`No results returned from source.`}
            </div>
        );
    }

    return (
        <>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3.5 md:grid-cols-5 lg:grid-cols-6">
                {mangas.map((manga, idx) => (
                    <MangaCoverCard
                        key={`${manga.id}-${idx}`}
                        manga={manga}
                        showInLibraryBadge
                        priority={idx < 8}
                    />
                ))}
            </div>

            {hasNextPage && (
                <div className="flex justify-center py-6">
                    <button
                        type="button"
                        disabled={!!lastPage?.isLoading}
                        onClick={() => loadPage(pages.length)}
                        className="rounded-full bg-surface-elevated px-6 py-2.5 text-xs font-semibold text-fg ring-1 ring-border hover:bg-surface-hover disabled:opacity-50"
                    >
                        {lastPage?.isLoading ? t`Loading...` : t`Load more`}
                    </button>
                </div>
            )}
        </>
    );
}

function PopularFeed({ sourceId }: { sourceId: string }) {
    const [loadPage, pages] = requestManager.useGetSourcePopularMangas(sourceId, 1);
    return <PaginatedResultGrid loadPage={loadPage} pages={pages} />;
}

function LatestFeed({ sourceId }: { sourceId: string }) {
    const [loadPage, pages] = requestManager.useGetSourceLatestMangas(sourceId, 1);
    return <PaginatedResultGrid loadPage={loadPage} pages={pages} />;
}

function SearchFeed({ sourceId, query }: { sourceId: string; query: string }) {
    const [loadPage, pages] = requestManager.useSourceSearch(sourceId, query, undefined, 1);
    return <PaginatedResultGrid loadPage={loadPage} pages={pages} />;
}

export function SourceMangasPage() {
    const { sourceId = '0' } = useParams<{ sourceId: string }>();
    const navigate = useNavigate();
    const { t } = useLingui();

    const [feed, setFeed] = useState<SourceFeed>('popular');
    const [searchInput, setSearchInput] = useState('');
    const [submittedQuery, setSubmittedQuery] = useState('');

    const { data: sourceData } = requestManager.useGetSource<
        GetSourceBrowseQuery,
        GetSourceBrowseQueryVariables
    >(GET_SOURCE_BROWSE, sourceId);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchInput.trim();
        if (!trimmed) return;
        setSubmittedQuery(trimmed);
        setFeed('search');
    };

    const source = sourceData?.source;

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top)]">
                <div className="flex h-13 items-center gap-2 px-3 sm:px-4">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label={t`Back`}
                        className="rounded-xl p-2 text-fg hover:bg-surface-hover"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <h1 className="truncate text-base font-bold text-fg">
                        {source?.displayName ?? 'Source'}
                    </h1>
                </div>

                <div className="space-y-2.5 px-4 pb-3">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex items-center gap-2 rounded-xl bg-surface-elevated px-3 py-1.5"
                    >
                        <Search className="h-4 w-4 shrink-0 text-muted" />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder={t`Search this source...`}
                            className="w-full bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-sm"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchInput('');
                                    setSubmittedQuery('');
                                    if (feed === 'search') setFeed('popular');
                                }}
                                aria-label={t`Close`}
                                className="rounded-lg p-1 text-muted hover:text-fg"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </form>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setFeed('popular')}
                            className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                                feed === 'popular'
                                    ? 'bg-accent text-white'
                                    : 'bg-surface-elevated text-muted hover:text-fg'
                            }`}
                        >
                            {t`Popular`}
                        </button>
                        {source?.supportsLatest && (
                            <button
                                type="button"
                                onClick={() => setFeed('latest')}
                                className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                                    feed === 'latest'
                                        ? 'bg-accent text-white'
                                        : 'bg-surface-elevated text-muted hover:text-fg'
                                }`}
                            >
                                {t`Latest`}
                            </button>
                        )}
                        {submittedQuery && (
                            <button
                                type="button"
                                onClick={() => setFeed('search')}
                                className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                                    feed === 'search'
                                        ? 'bg-accent text-white'
                                        : 'bg-surface-elevated text-muted hover:text-fg'
                                }`}
                            >
                                {t`Search`}: {submittedQuery}
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="px-3 pt-3 sm:px-4">
                {feed === 'popular' && <PopularFeed sourceId={sourceId} />}
                {feed === 'latest' && <LatestFeed sourceId={sourceId} />}
                {feed === 'search' && submittedQuery && (
                    <SearchFeed key={submittedQuery} sourceId={sourceId} query={submittedQuery} />
                )}
            </main>
        </div>
    );
}
