import { useState } from 'react';
import { Lock, RefreshCw, WifiOff } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { AppInitializer } from '@/base/AppInitializer.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

interface LoginScreenProps {
    connectionError?: Error | null;
    onRetry?: () => void;
}

export function LoginScreen({ connectionError, onRetry }: LoginScreenProps) {
    const { t } = useLingui();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState<string | null>(null);
    const [loginMutation, { loading }] = requestManager.useLoginUser();

    const { isAuthRequired } = AuthManager.useSession();
    const isAuthenticated = AuthManager.useIsAuthenticated();
    const showConnectionError = !!connectionError && (!isAuthRequired || isAuthenticated);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginError(null);
        try {
            const res = await loginMutation({
                variables: { username, password },
            });
            const payload = res.data?.login;
            if (!payload?.accessToken || !payload?.refreshToken) {
                throw res.error ?? new Error(t`Login failed`);
            }
            AuthManager.setAuthRequired(true);
            AuthManager.setTokens(payload.accessToken, payload.refreshToken);
            AuthManager.setAuthInitialized(true);
            requestManager.processQueues();
            AppInitializer.reset();
            await AppInitializer.start();
        } catch (err) {
            const msg = getErrorMessage(err);
            setLoginError(msg || t`Login failed`);
        }
    };

    return (
        <main className="flex min-h-dvh items-center justify-center bg-bg px-4 py-8 text-fg">
            <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-6 shadow-2xl">
                <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                        {showConnectionError ? <WifiOff className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                    </div>
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-fg">Suwayomi iome</h1>
                        <p className="text-xs text-muted">
                            {showConnectionError ? t`Unable to reach server` : t`Sign in to continue`}
                        </p>
                    </div>
                </div>

                {showConnectionError ? (
                    <div className="space-y-4">
                        <div className="max-h-28 overflow-y-auto break-words rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-300">
                            {getErrorMessage(connectionError)}
                        </div>
                        <button
                            type="button"
                            onClick={onRetry}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.99]"
                        >
                            <RefreshCw className="h-4 w-4" />
                            {t`Retry`}
                        </button>
                        {isAuthRequired && (
                            <button
                                type="button"
                                onClick={() => AuthManager.removeTokens()}
                                className="inline-flex w-full items-center justify-center rounded-2xl border border-border bg-surface-elevated px-4 py-2.5 text-xs font-medium text-muted hover:text-fg"
                            >
                                {t`Sign out`}
                            </button>
                        )}
                    </div>
                ) : (
                    <form onSubmit={handleLogin} className="space-y-3.5">
                        <div>
                            <label htmlFor="suwayomi-user" className="mb-1 block text-xs font-medium text-muted">
                                {t`Username`}
                            </label>
                            <input
                                id="suwayomi-user"
                                type="text"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-base text-fg outline-none focus:border-accent sm:text-sm"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="suwayomi-pass" className="mb-1 block text-xs font-medium text-muted">
                                {t`Password`}
                            </label>
                            <input
                                id="suwayomi-pass"
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-base text-fg outline-none focus:border-accent sm:text-sm"
                                required
                            />
                        </div>
                        {loginError && (
                            <p className="max-h-28 overflow-y-auto break-words rounded-xl bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-400">
                                {loginError}
                            </p>
                        )}
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex w-full items-center justify-center rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
                        >
                            {loading ? t`Loading...` : t`Sign in`}
                        </button>
                    </form>
                )}
            </div>
        </main>
    );
}
