import { useSyncExternalStore } from 'react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';
import { i18n, t } from '@/i18n/index.ts';

interface AppInitStatus {
    initialized: boolean;
    error: Error | null;
}

const listeners = new Set<() => void>();
let status: AppInitStatus = { initialized: false, error: null };
let startPromise: Promise<void> | null = null;

function notify() {
    for (const listener of listeners) listener();
}

function setStatus(next: Partial<AppInitStatus>) {
    status = { ...status, ...next };
    notify();
}

export class AppInitializer {
    static getStatus(): AppInitStatus {
        return status;
    }

    static useStatus(): AppInitStatus {
        return useSyncExternalStore(
            (cb) => {
                listeners.add(cb);
                return () => listeners.delete(cb);
            },
            () => status,
        );
    }

    static reset(): void {
        startPromise = null;
        setStatus({ initialized: false, error: null });
    }

    static async start(): Promise<void> {
        if (status.initialized) return;
        if (startPromise) return startPromise;

        startPromise = (async () => {
            try {
                const hasAccessToken = !!AuthManager.getAccessToken();

                // Step 1: check connectivity & auth status when not yet authenticated
                if (!AuthManager.isAuthInitialized() || (!hasAccessToken && AuthManager.isAuthRequired() !== false)) {
                    await requestManager.getAbout().response;
                    if (!AuthManager.isAuthInitialized()) {
                        AuthManager.setAuthRequired(false);
                        AuthManager.setAuthInitialized(true);
                        requestManager.processQueues();
                    }
                }

                // Step 2: preload essential server state
                if (!AuthManager.isAuthRequired() || AuthManager.getAccessToken()) {
                    await Promise.allSettled([
                        ...(hasAccessToken ? [requestManager.getAbout().response] : []),
                        requestManager.getGlobalMeta().response,
                        requestManager.getServerSettings().response,
                        requestManager.getDownloadStatus().response,
                    ]);
                    // Warm up extension metadata non-blockingly
                    requestManager.getExtensionListFetch().response.catch(
                        defaultPromiseErrorHandler('AppInitializer::getExtensionListFetch'),
                    );
                }

                AuthManager.setAuthInitialized(true);
                setStatus({ initialized: true, error: null });
            } catch (err) {
                const error = err instanceof Error ? err : new Error(t`Failed to connect to Suwayomi server`);
                AuthManager.setAuthInitialized(true);
                setStatus({ initialized: false, error });
            } finally {
                startPromise = null;
            }
        })();

        return startPromise;
    }
}

export { i18n };
