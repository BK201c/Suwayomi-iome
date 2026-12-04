import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ApolloProvider } from '@apollo/client/react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { SubpathUtil } from '@/lib/utils/SubpathUtil.ts';
import { AppInitializer } from '@/base/AppInitializer.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { ReactRouter } from '@/lib/react-router/ReactRouter.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { AppShell } from '@/components/layout/AppShell.tsx';
import { ToastHost } from '@/components/ui/ToastHost.tsx';
import { ModalHost } from '@/components/ui/ModalHost.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { LoginScreen } from '@/features/authentication/LoginScreen.tsx';

class AppErrorBoundary extends Component<
    { children: ReactNode },
    { error: Error | null }
> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    render() {
        if (this.state.error) {
            return (
                <div className="flex min-h-dvh items-center justify-center bg-bg px-4 text-fg">
                    <div className="w-full max-w-md space-y-3 rounded-3xl border border-rose-500/30 bg-surface p-6">
                        <h1 className="text-base font-bold text-rose-400">Runtime Error</h1>
                        <p className="text-xs break-words text-muted">{this.state.error.message}</p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
                        >
                            Reload
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

// Route code-splitting for lean initial load
const HomePage = lazy(() => import('@/pages/HomePage.tsx').then((m) => ({ default: m.HomePage })));
const LibraryPage = lazy(() => import('@/pages/LibraryPage.tsx').then((m) => ({ default: m.LibraryPage })));
const MangaDetailsPage = lazy(() =>
    import('@/pages/MangaDetailsPage.tsx').then((m) => ({ default: m.MangaDetailsPage })),
);
const ReaderPage = lazy(() => import('@/pages/ReaderPage.tsx').then((m) => ({ default: m.ReaderPage })));
const BrowsePage = lazy(() => import('@/pages/BrowsePage.tsx').then((m) => ({ default: m.BrowsePage })));
const SourceMangasPage = lazy(() =>
    import('@/pages/SourceMangasPage.tsx').then((m) => ({ default: m.SourceMangasPage })),
);
const GlobalSearchPage = lazy(() =>
    import('@/pages/GlobalSearchPage.tsx').then((m) => ({ default: m.GlobalSearchPage })),
);
const UpdatesPage = lazy(() => import('@/pages/UpdatesPage.tsx').then((m) => ({ default: m.UpdatesPage })));
const HistoryPage = lazy(() => import('@/pages/HistoryPage.tsx').then((m) => ({ default: m.HistoryPage })));
const DownloadsPage = lazy(() => import('@/pages/DownloadsPage.tsx').then((m) => ({ default: m.DownloadsPage })));
const MorePage = lazy(() => import('@/pages/MorePage.tsx').then((m) => ({ default: m.MorePage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage })));

function RouterBridge() {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        ReactRouter.setNavigate(navigate);
    }, [navigate]);

    // Scroll to top cleanly on top-level/detail navigation
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    return null;
}

function ShellLayout() {
    const location = useLocation();
    return (
        <AppShell>
            <Suspense fallback={<LoadingPlaceholder />}>
                <div key={location.pathname} className="ios-page-enter">
                    <Outlet />
                </div>
            </Suspense>
        </AppShell>
    );
}

function AppContent() {
    const { initialized, error } = AppInitializer.useStatus();
    const isAuthenticated = AuthManager.useIsAuthenticated();
    const { isInitialized: isAuthInitialized } = AuthManager.useSession();

    useEffect(() => {
        AppInitializer.start();
    }, []);

    const handleRetry = () => {
        AppInitializer.reset();
        AppInitializer.start();
    };

    if (!isAuthInitialized || (!initialized && !error && isAuthenticated)) {
        return (
            <div className="flex min-h-dvh flex-col items-center justify-center bg-bg text-fg">
                <LoadingPlaceholder label="Connecting to Suwayomi server..." />
            </div>
        );
    }

    if (error || !isAuthenticated) {
        return <LoginScreen connectionError={error} onRetry={handleRetry} />;
    }

    return (
        <>
            <RouterBridge />
            <Routes>
                {/* Fullscreen / immersive routes without bottom nav bar */}
                <Route
                    path="/manga/:mangaId/chapter/:chapterIndex"
                    element={
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <ReaderPage />
                        </Suspense>
                    }
                />
                <Route
                    path="/manga/:mangaId"
                    element={
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <MangaDetailsPage />
                        </Suspense>
                    }
                />
                <Route
                    path="/sources/:sourceId"
                    element={
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <SourceMangasPage />
                        </Suspense>
                    }
                />
                <Route
                    path="/sources/all/search"
                    element={
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <GlobalSearchPage />
                        </Suspense>
                    }
                />
                <Route
                    path={AppRoutes.settings.path}
                    element={
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <SettingsPage />
                        </Suspense>
                    }
                />

                {/* AppShell tab routes */}
                <Route element={<ShellLayout />}>
                    <Route path={AppRoutes.root.path} element={<HomePage />} />
                    <Route path={AppRoutes.library.path()} element={<LibraryPage />} />
                    <Route path={AppRoutes.updates.path} element={<UpdatesPage />} />
                    <Route path={AppRoutes.sources.path} element={<BrowsePage />} />
                    <Route path={AppRoutes.downloads.path} element={<DownloadsPage />} />
                    <Route path={AppRoutes.history.path} element={<HistoryPage />} />
                    <Route path={AppRoutes.more.path} element={<MorePage />} />
                    <Route path="*" element={<Navigate to={AppRoutes.root.path} replace />} />
                </Route>
            </Routes>
        </>
    );
}

export function App() {
    return (
        <AppErrorBoundary>
            <ApolloProvider client={requestManager.graphQLClient.client}>
                <BrowserRouter basename={SubpathUtil.getRouterBasename()}>
                    <AppContent />
                    <ModalHost />
                    <ToastHost />
                </BrowserRouter>
            </ApolloProvider>
        </AppErrorBoundary>
    );
}
