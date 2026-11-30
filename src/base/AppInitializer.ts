import { useSyncExternalStore } from 'react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import {
    getFetchCredentials,
    getServerBaseUrl,
    probeProtectedGraphql,
    probeServerAuth,
    refreshUiTokenDirect,
    trySilentAutoLogin,
} from '@/features/authentication/AuthService.ts';
import { AuthMode } from '@/lib/graphql/generated/graphql-base.types.ts';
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

async function resolveSession(): Promise<void> {
    if (AuthManager.isAuthInitialized() && AuthManager.isAuthenticated()) {
        return;
    }

    const baseUrl = getServerBaseUrl();

    // Fast path: verify an existing Basic Auth token in sessionStorage
    const basicToken = AuthManager.getBasicToken();
    if (!AuthManager.isManualLogout() && AuthManager.getAuthMode() === AuthMode.BasicAuth && basicToken) {
        const check = await probeProtectedGraphql(baseUrl, {
            headers: { Authorization: `Basic ${basicToken}` },
        });
        if (!check.reachable) {
            throw check.networkError ?? new Error(t`Unable to reach server`);
        }
        if (check.authorized) {
            AuthManager.setAuthRequired(true);
            AuthManager.setDetectedAuthMode(AuthMode.BasicAuth);
            AuthManager.setAuthInitialized(true);
            requestManager.processQueues();
            return;
        }
        AuthManager.setBasicToken(null);
    }

    const probe = await probeServerAuth(baseUrl);
    if (!probe.reachable) {
        throw probe.error ?? new Error(t`Unable to reach server`);
    }

    AuthManager.setDetectedAuthMode(probe.detectedAuthMode);

    if (!probe.authRequired) {
        AuthManager.setAuthMode(probe.detectedAuthMode ?? AuthMode.None);
        AuthManager.setAuthRequired(false);
        AuthManager.setAuthInitialized(true);
        requestManager.processQueues();
        return;
    }

    AuthManager.setAuthRequired(true);

    if (!AuthManager.isManualLogout()) {
        // Restore existing Simple Login browser cookie session
        if (probe.detectedAuthMode === AuthMode.SimpleLogin && probe.sessionAlreadyValid) {
            AuthManager.setAuthMode(AuthMode.SimpleLogin);
            AuthManager.setSimpleAuthenticated(true);
            AuthManager.setAuthInitialized(true);
            requestManager.processQueues();
            return;
        }

        // Restore existing UI Login refresh token
        const refreshToken = AuthManager.getRefreshToken();
        if (probe.detectedAuthMode === AuthMode.UiLogin && refreshToken) {
            try {
                const accessToken = await refreshUiTokenDirect(refreshToken, baseUrl);
                AuthManager.setAuthMode(AuthMode.UiLogin);
                AuthManager.setAccessToken(accessToken);
                AuthManager.setAuthInitialized(true);
                requestManager.processQueues();
                return;
            } catch {
                AuthManager.removeAccessToken();
                AuthManager.removeRefreshToken();
            }
        }

        // Fall back to saved auto-login credentials (UI / Simple / Basic)
        if (AuthManager.canAutoLogin()) {
            const saved = AuthManager.getSavedCredentials();
            const modeForAutoLogin =
                probe.detectedAuthMode === AuthMode.BasicAuth
                    ? AuthMode.BasicAuth
                    : saved?.authMode && saved.authMode !== AuthMode.None
                      ? saved.authMode
                      : probe.detectedAuthMode;

            const ok = await trySilentAutoLogin(modeForAutoLogin);
            if (ok) {
                requestManager.processQueues();
                return;
            }
        }
    }

    // Also verify if SimpleLogin cookie was set outside manualLogout edge cases
    if (
        !AuthManager.isManualLogout() &&
        AuthManager.getAuthMode() === AuthMode.SimpleLogin &&
        !AuthManager.isSimpleAuthenticated()
    ) {
        const check = await probeProtectedGraphql(baseUrl, {
            credentials: getFetchCredentials(baseUrl, AuthMode.SimpleLogin),
        });
        if (check.authorized) {
            AuthManager.setSimpleAuthenticated(true);
            AuthManager.setAuthInitialized(true);
            requestManager.processQueues();
            return;
        }
    }

    AuthManager.setAuthInitialized(true);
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
                await resolveSession();

                // Step 2: preload essential server state once ready
                if (!AuthManager.isAuthRequired() || AuthManager.isAuthenticated()) {
                    const [, , settingsResult] = await Promise.allSettled([
                        requestManager.getAbout().response,
                        requestManager.getGlobalMeta().response,
                        requestManager.getServerSettings().response,
                        requestManager.getDownloadStatus().response,
                    ]);

                    if (settingsResult.status === 'fulfilled') {
                        const serverAuthMode = settingsResult.value.data?.settings?.authMode;
                        if (serverAuthMode) {
                            AuthManager.setDetectedAuthMode(serverAuthMode);
                            if (serverAuthMode === AuthMode.None) {
                                AuthManager.setAuthRequired(false);
                                AuthManager.setAuthMode(AuthMode.None);
                            }
                        }
                    }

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
