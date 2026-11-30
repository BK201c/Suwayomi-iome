import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, RefreshCw, WifiOff } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { signInWithMode } from '@/features/authentication/AuthService.ts';
import { AuthMode } from '@/lib/graphql/generated/graphql-base.types.ts';
import { AppInitializer } from '@/base/AppInitializer.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

interface LoginScreenProps {
    connectionError?: Error | null;
    onRetry?: () => void;
}

const AUTH_MODE_ORDER: AuthMode[] = [
    AuthMode.UiLogin,
    AuthMode.SimpleLogin,
    AuthMode.BasicAuth,
    AuthMode.None,
];

export function LoginScreen({ connectionError, onRetry }: LoginScreenProps) {
    const { t } = useLingui();
    const { isAuthRequired, authMode: storedMode, detectedAuthMode } = AuthManager.useSession();
    const isAuthenticated = AuthManager.useIsAuthenticated();
    const saved = AuthManager.getSavedCredentials();

    const getInitialMode = (): AuthMode => {
        if (detectedAuthMode && detectedAuthMode !== AuthMode.None) return detectedAuthMode;
        if (saved?.authMode && saved.authMode !== AuthMode.None) return saved.authMode;
        if (storedMode && storedMode !== AuthMode.None) return storedMode;
        return AuthMode.UiLogin;
    };

    const [selectedMode, setSelectedMode] = useState<AuthMode>(getInitialMode);
    const [modeTouched, setModeTouched] = useState(false);
    const [username, setUsername] = useState(saved?.username ?? '');
    const [password, setPassword] = useState(saved?.password ?? '');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberCredentials, setRememberCredentials] = useState(!!saved);
    const [autoLogin, setAutoLogin] = useState(saved?.autoLogin ?? false);
    const [loading, setLoading] = useState(false);
    const [loginError, setLoginError] = useState<string | null>(null);

    useEffect(() => {
        if (!modeTouched && detectedAuthMode && detectedAuthMode !== AuthMode.None) {
            setSelectedMode(detectedAuthMode);
        }
    }, [detectedAuthMode, modeTouched]);

    const showConnectionError = !!connectionError && (!isAuthRequired || isAuthenticated);

    const getModeLabel = (mode: AuthMode): string => {
        switch (mode) {
            case AuthMode.UiLogin:
                return t`UI Login`;
            case AuthMode.SimpleLogin:
                return t`Simple Login`;
            case AuthMode.BasicAuth:
                return t`Basic Auth`;
            case AuthMode.None:
                return t`No Auth`;
        }
    };

    const handleRememberChange = (checked: boolean) => {
        setRememberCredentials(checked);
        if (!checked) {
            setAutoLogin(false);
        }
    };

    const handleAutoLoginChange = (checked: boolean) => {
        setAutoLogin(checked);
        if (checked) {
            setRememberCredentials(true);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        setLoginError(null);
        setLoading(true);
        try {
            await signInWithMode({
                authMode: selectedMode,
                username,
                password,
                rememberCredentials,
                autoLogin,
            });
            requestManager.processQueues();
            AppInitializer.reset();
            await AppInitializer.start();
        } catch (err) {
            const msg = getErrorMessage(err);
            setLoginError(msg || t`Login failed`);
        } finally {
            setLoading(false);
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
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.99]"
                        >
                            <RefreshCw className="h-4 w-4" />
                            {t`Retry`}
                        </button>
                        {isAuthRequired && (
                            <button
                                type="button"
                                onClick={() => AuthManager.signOut()}
                                className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-border bg-surface-elevated px-4 py-2.5 text-xs font-medium text-muted hover:text-fg"
                            >
                                {t`Sign out`}
                            </button>
                        )}
                    </div>
                ) : (
                    <form onSubmit={handleLogin} className="space-y-3.5">
                        <div>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted">{t`Auth mode`}</span>
                                {detectedAuthMode && (
                                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                                        {t`Detected`}: {getModeLabel(detectedAuthMode)}
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t`Auth mode`}>
                                {AUTH_MODE_ORDER.map((mode) => {
                                    const active = selectedMode === mode;
                                    return (
                                        <button
                                            key={mode}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            onClick={() => {
                                                setModeTouched(true);
                                                setSelectedMode(mode);
                                                setLoginError(null);
                                            }}
                                            className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                                                active
                                                    ? 'border-accent bg-accent-soft text-accent'
                                                    : 'border-border bg-surface-elevated text-muted hover:text-fg'
                                            }`}
                                        >
                                            {getModeLabel(mode)}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {selectedMode === AuthMode.None ? (
                            <p className="rounded-2xl border border-border/70 bg-surface-elevated px-3.5 py-3 text-xs leading-relaxed text-muted">
                                {t`Verify and connect directly without credentials.`}
                            </p>
                        ) : (
                            <>
                                <div>
                                    <label
                                        htmlFor="suwayomi-user"
                                        className="mb-1 block text-xs font-medium text-muted"
                                    >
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
                                    <label
                                        htmlFor="suwayomi-pass"
                                        className="mb-1 block text-xs font-medium text-muted"
                                    >
                                        {t`Password`}
                                    </label>
                                    <div className="relative flex items-center">
                                        <input
                                            id="suwayomi-pass"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pr-11 pl-3.5 text-base text-fg outline-none focus:border-accent sm:text-sm"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={showPassword ? t`Hide password` : t`Show password`}
                                            className="absolute right-0.5 flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-fg"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-0.5">
                                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-fg select-none">
                                        <input
                                            type="checkbox"
                                            checked={rememberCredentials}
                                            onChange={(e) => handleRememberChange(e.target.checked)}
                                            className="h-4 w-4 rounded border-border accent-accent"
                                        />
                                        <span>{t`Remember password`}</span>
                                    </label>

                                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-fg select-none">
                                        <input
                                            type="checkbox"
                                            checked={autoLogin}
                                            onChange={(e) => handleAutoLoginChange(e.target.checked)}
                                            className="h-4 w-4 rounded border-border accent-accent"
                                        />
                                        <span>{t`Auto login`}</span>
                                    </label>
                                </div>
                            </>
                        )}

                        {loginError && (
                            <p className="max-h-28 overflow-y-auto break-words rounded-xl bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-400">
                                {loginError}
                            </p>
                        )}
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
                        >
                            {loading
                                ? t`Loading...`
                                : selectedMode === AuthMode.None
                                  ? t`Connect without auth`
                                  : t`Sign in`}
                        </button>
                    </form>
                )}
            </div>
        </main>
    );
}
