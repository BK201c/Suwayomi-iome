/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { AppStorage } from '@/lib/storage/AppStorage.ts';
import { SubpathUtil } from '@/lib/utils/SubpathUtil.ts';
import { AuthMode } from '@/lib/graphql/generated/graphql-base.types.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import type { ServerAuthProbeResult } from '@/features/authentication/Auth.types.ts';

const BASE_URL_STORAGE_KEY = 'serverBaseURL';
const AUTH_PROBE_QUERY = 'query { downloadStatus { __typename } }';
const AUTH_MODE_QUERY = 'query { settings { authMode } }';
const USER_LOGIN_QUERY = `
    mutation USER_LOGIN($password: String!, $username: String!) {
        login(input: { password: $password, username: $username }) {
            accessToken
            refreshToken
        }
    }
`;
const REFRESH_TOKEN_QUERY = `
    mutation REFRESH_ACCESS_TOKEN($refreshToken: String!) {
        refreshToken(input: { refreshToken: $refreshToken }) {
            accessToken
        }
    }
`;

let activeAutoLoginPromise: Promise<boolean> | null = null;

export function getServerBaseUrl(): string {
    const { hostname, port, protocol } = window.location;

    const fallbackOrigin = `${protocol}//${hostname}${port.length ? `:${port}` : ''}`;
    const defaultUrl = import.meta.env.DEV
        ? import.meta.env.VITE_SERVER_URL_DEFAULT || fallbackOrigin
        : fallbackOrigin;

    const serverBaseURL = AppStorage.local.getItemParsed(BASE_URL_STORAGE_KEY, defaultUrl);

    return SubpathUtil.maybeAddAsSuffix(serverBaseURL);
}

export function isCrossOriginUrl(targetUrl: string): boolean {
    try {
        const resolved = new URL(targetUrl, window.location.href);
        return resolved.origin !== window.location.origin;
    } catch {
        return false;
    }
}

export function getFetchCredentials(targetUrl: string, authMode?: AuthMode | null): RequestCredentials {
    if (authMode === AuthMode.SimpleLogin && isCrossOriginUrl(targetUrl)) {
        return 'include';
    }
    return 'same-origin';
}

export function encodeBasicCredentials(username: string, password: string): string {
    const bytes = new TextEncoder().encode(`${username}:${password}`);
    let binary = '';
    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }
    return btoa(binary);
}

interface GraphQLProbeOutcome {
    reachable: boolean;
    status: number;
    wwwAuthenticate: string | null;
    authorized: boolean;
    unauthorized: boolean;
    errorMessage?: string;
    networkError?: Error;
}

function hasUnauthorizedGraphQLError(errors: unknown): string | null {
    if (!Array.isArray(errors)) return null;
    for (const err of errors) {
        if (err && typeof err === 'object' && 'message' in err) {
            const msg = String((err as { message?: unknown }).message ?? '');
            if (msg.toLowerCase().includes('unauthor')) {
                return msg;
            }
        }
    }
    return null;
}

export async function probeProtectedGraphql(
    baseUrl: string,
    options: {
        headers?: Record<string, string>;
        credentials?: RequestCredentials;
    } = {},
): Promise<GraphQLProbeOutcome> {
    const url = `${baseUrl}/api/graphql`;
    try {
        const res = await fetch(url, {
            method: 'POST',
            credentials: options.credentials ?? 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            body: JSON.stringify({ query: AUTH_PROBE_QUERY }),
        });

        const wwwAuthenticate = res.headers.get('www-authenticate');
        if (res.status !== 200) {
            return {
                reachable: true,
                status: res.status,
                wwwAuthenticate,
                authorized: false,
                unauthorized: res.status === 401 || res.status === 403,
                errorMessage: `HTTP ${res.status}${res.statusText ? `: ${res.statusText}` : ''}`,
            };
        }

        const json = (await res.json().catch(() => null)) as {
            data?: { downloadStatus?: { __typename?: string } };
            errors?: Array<{ message?: string }>;
        } | null;

        if (!json) {
            return {
                reachable: true,
                status: res.status,
                wwwAuthenticate,
                authorized: false,
                unauthorized: false,
                errorMessage: 'Unexpected non-JSON GraphQL response',
            };
        }

        const unauthMsg = hasUnauthorizedGraphQLError(json.errors);
        if (unauthMsg) {
            return {
                reachable: true,
                status: res.status,
                wwwAuthenticate,
                authorized: false,
                unauthorized: true,
                errorMessage: unauthMsg,
            };
        }

        if (Array.isArray(json.errors) && json.errors.length > 0) {
            const firstMsg = json.errors[0]?.message ?? 'GraphQL request failed';
            return {
                reachable: true,
                status: res.status,
                wwwAuthenticate,
                authorized: false,
                unauthorized: false,
                errorMessage: firstMsg,
            };
        }

        const ok = json.data?.downloadStatus?.__typename === 'DownloadStatus';
        return {
            reachable: true,
            status: res.status,
            wwwAuthenticate,
            authorized: ok,
            unauthorized: false,
            errorMessage: ok ? undefined : 'Unexpected GraphQL response',
        };
    } catch (err) {
        return {
            reachable: false,
            status: 0,
            wwwAuthenticate: null,
            authorized: false,
            unauthorized: false,
            networkError: err instanceof Error ? err : new Error('Failed to connect to Suwayomi server'),
        };
    }
}

async function queryServerAuthMode(
    baseUrl: string,
    credentials: RequestCredentials,
    headers?: Record<string, string>,
): Promise<AuthMode | null> {
    try {
        const res = await fetch(`${baseUrl}/api/graphql`, {
            method: 'POST',
            credentials,
            headers: {
                'Content-Type': 'application/json',
                ...headers,
            },
            body: JSON.stringify({ query: AUTH_MODE_QUERY }),
        });
        if (!res.ok) return null;
        const json = (await res.json().catch(() => null)) as {
            data?: { settings?: { authMode?: AuthMode } };
        } | null;
        return json?.data?.settings?.authMode ?? null;
    } catch {
        return null;
    }
}

async function detectSimpleVsUiMode(baseUrl: string): Promise<AuthMode> {
    try {
        const res = await fetch(`${baseUrl}/`, {
            method: 'GET',
            redirect: 'manual',
            credentials: 'omit',
        });
        if (res.type === 'opaqueredirect') {
            return AuthMode.SimpleLogin;
        }
        if (res.status >= 300 && res.status < 400) {
            const location = res.headers.get('location') ?? '';
            if (location.includes('login.html')) {
                return AuthMode.SimpleLogin;
            }
        }
    } catch {
        // Cross-origin root probe may fail in dev; fall back to stored preference or UI_LOGIN
    }

    if (AuthManager.getAuthMode() === AuthMode.SimpleLogin) {
        return AuthMode.SimpleLogin;
    }
    return AuthMode.UiLogin;
}

export async function probeServerAuth(baseUrl: string = getServerBaseUrl()): Promise<ServerAuthProbeResult> {
    const preferredMode = AuthManager.getAuthMode();
    const probeCreds = getFetchCredentials(baseUrl, preferredMode ?? AuthMode.SimpleLogin);
    const probe = await probeProtectedGraphql(baseUrl, { credentials: probeCreds });

    if (!probe.reachable) {
        return {
            reachable: false,
            authRequired: null,
            detectedAuthMode: null,
            error: probe.networkError,
        };
    }

    if (
        (probe.status === 401 || probe.status === 404) &&
        probe.wwwAuthenticate?.toLowerCase().includes('basic')
    ) {
        return {
            reachable: true,
            authRequired: true,
            detectedAuthMode: AuthMode.BasicAuth,
        };
    }

    if (probe.status === 401 || probe.status === 403) {
        return {
            reachable: true,
            authRequired: true,
            detectedAuthMode: AuthMode.BasicAuth,
        };
    }

    if (probe.authorized) {
        const serverMode = await queryServerAuthMode(baseUrl, probeCreds);
        if (serverMode === AuthMode.SimpleLogin) {
            return {
                reachable: true,
                authRequired: true,
                detectedAuthMode: AuthMode.SimpleLogin,
                sessionAlreadyValid: true,
            };
        }
        if (serverMode && serverMode !== AuthMode.None) {
            return {
                reachable: true,
                authRequired: false,
                detectedAuthMode: serverMode,
            };
        }
        return {
            reachable: true,
            authRequired: false,
            detectedAuthMode: AuthMode.None,
        };
    }

    if (probe.unauthorized) {
        const detected = await detectSimpleVsUiMode(baseUrl);
        return {
            reachable: true,
            authRequired: true,
            detectedAuthMode: detected,
        };
    }

    return {
        reachable: false,
        authRequired: null,
        detectedAuthMode: null,
        error: new Error(probe.errorMessage ?? 'Failed to connect to Suwayomi server'),
    };
}

export async function loginWithUi(
    username: string,
    password: string,
    baseUrl: string = getServerBaseUrl(),
): Promise<{ accessToken: string; refreshToken: string }> {
    const res = await fetch(`${baseUrl}/api/graphql`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            operationName: 'USER_LOGIN',
            query: USER_LOGIN_QUERY,
            variables: { username, password },
        }),
    });

    if (!res.ok) {
        throw new Error(`HTTP ${res.status}${res.statusText ? `: ${res.statusText}` : ''}`);
    }

    const json = (await res.json().catch(() => null)) as {
        data?: { login?: { accessToken?: string; refreshToken?: string } };
        errors?: Array<{ message?: string }>;
    } | null;

    if (!json) {
        throw new Error('Invalid login response');
    }

    if (Array.isArray(json.errors) && json.errors.length > 0) {
        throw new Error(json.errors[0]?.message || 'Login failed');
    }

    const accessToken = json.data?.login?.accessToken;
    const refreshToken = json.data?.login?.refreshToken;
    if (!accessToken || !refreshToken) {
        throw new Error('Login failed');
    }

    return { accessToken, refreshToken };
}

export async function refreshUiTokenDirect(
    refreshToken: string,
    baseUrl: string = getServerBaseUrl(),
): Promise<string> {
    const res = await fetch(`${baseUrl}/api/graphql`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            operationName: 'REFRESH_ACCESS_TOKEN',
            query: REFRESH_TOKEN_QUERY,
            variables: { refreshToken },
        }),
    });

    if (!res.ok) {
        throw new Error(`HTTP ${res.status}${res.statusText ? `: ${res.statusText}` : ''}`);
    }

    const json = (await res.json().catch(() => null)) as {
        data?: { refreshToken?: { accessToken?: string } };
        errors?: Array<{ message?: string }>;
    } | null;

    if (Array.isArray(json?.errors) && json.errors.length > 0) {
        throw new Error(json.errors[0]?.message || 'Token refresh failed');
    }

    const accessToken = json?.data?.refreshToken?.accessToken;
    if (!accessToken) {
        throw new Error('No refreshed access token returned');
    }

    return accessToken;
}

export async function loginWithSimple(
    username: string,
    password: string,
    baseUrl: string = getServerBaseUrl(),
): Promise<void> {
    const loginUrl = `${baseUrl}/login.html`;
    const credentials = getFetchCredentials(baseUrl, AuthMode.SimpleLogin);

    let csrfToken: string | undefined;
    try {
        const pageRes = await fetch(loginUrl, {
            method: 'GET',
            credentials,
        });
        if (pageRes.ok) {
            const html = await pageRes.text();
            csrfToken = html.match(/name=["']csrf-token["']\s+value=["']([^"']*)["']/i)?.[1];
        }
    } catch {
        // Proceed without CSRF token if GET failed; POST will surface real error
    }

    const body = new URLSearchParams({
        user: username,
        pass: password,
        ...(csrfToken ? { 'csrf-token': csrfToken } : {}),
    });

    const postRes = await fetch(loginUrl, {
        method: 'POST',
        credentials,
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
        },
        body: body.toString(),
    });

    const responseText = await postRes.text().catch(() => '');
    if (responseText.includes('name="user"') && responseText.includes('name="pass"')) {
        throw new Error('Incorrect username or password');
    }

    if (postRes.status >= 400) {
        throw new Error(`Login failed (HTTP ${postRes.status})`);
    }

    const verify = await probeProtectedGraphql(baseUrl, { credentials });
    if (!verify.authorized) {
        throw new Error(verify.errorMessage || 'Simple login session could not be verified');
    }
}

export async function loginWithBasic(
    username: string,
    password: string,
    baseUrl: string = getServerBaseUrl(),
): Promise<string> {
    const basicToken = encodeBasicCredentials(username, password);
    const verify = await probeProtectedGraphql(baseUrl, {
        headers: { Authorization: `Basic ${basicToken}` },
    });

    if (!verify.reachable) {
        throw verify.networkError ?? new Error('Unable to reach server');
    }

    if (verify.status === 401 || verify.status === 403 || verify.unauthorized) {
        throw new Error('Incorrect username or password');
    }

    if (!verify.authorized) {
        throw new Error(verify.errorMessage || 'Basic authentication failed');
    }

    return basicToken;
}

export async function signInWithMode(params: {
    authMode: AuthMode;
    username: string;
    password: string;
    rememberCredentials: boolean;
    autoLogin: boolean;
    baseUrl?: string;
}): Promise<void> {
    const baseUrl = params.baseUrl ?? getServerBaseUrl();
    const { authMode, username, password, rememberCredentials, autoLogin } = params;

    if (authMode === AuthMode.None) {
        const probe = await probeServerAuth(baseUrl);
        if (!probe.reachable) {
            throw probe.error ?? new Error('Unable to reach server');
        }
        if (probe.authRequired) {
            if (probe.detectedAuthMode) {
                AuthManager.setDetectedAuthMode(probe.detectedAuthMode);
            }
            throw new Error('Server requires authentication');
        }
        AuthManager.setManualLogout(false);
        AuthManager.removeTokens();
        AuthManager.setAuthMode(AuthMode.None);
        AuthManager.setDetectedAuthMode(AuthMode.None);
        AuthManager.setAuthRequired(false);
        AuthManager.setAuthInitialized(true);
        return;
    }

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
        throw new Error('Username and password are required');
    }

    if (authMode === AuthMode.UiLogin) {
        const { accessToken, refreshToken } = await loginWithUi(trimmedUsername, password, baseUrl);
        AuthManager.setBasicToken(null);
        AuthManager.setSimpleAuthenticated(false);
        AuthManager.setAuthMode(AuthMode.UiLogin);
        AuthManager.setDetectedAuthMode(AuthMode.UiLogin);
        AuthManager.setAuthRequired(true);
        AuthManager.setTokens(accessToken, refreshToken);
    } else if (authMode === AuthMode.SimpleLogin) {
        await loginWithSimple(trimmedUsername, password, baseUrl);
        AuthManager.removeAccessToken();
        AuthManager.removeRefreshToken();
        AuthManager.setBasicToken(null);
        AuthManager.setAuthMode(AuthMode.SimpleLogin);
        AuthManager.setDetectedAuthMode(AuthMode.SimpleLogin);
        AuthManager.setAuthRequired(true);
        AuthManager.setSimpleAuthenticated(true);
    } else if (authMode === AuthMode.BasicAuth) {
        const basicToken = await loginWithBasic(trimmedUsername, password, baseUrl);
        AuthManager.removeAccessToken();
        AuthManager.removeRefreshToken();
        AuthManager.setSimpleAuthenticated(false);
        AuthManager.setAuthMode(AuthMode.BasicAuth);
        AuthManager.setDetectedAuthMode(AuthMode.BasicAuth);
        AuthManager.setAuthRequired(true);
        AuthManager.setBasicToken(basicToken);
    }

    AuthManager.setManualLogout(false);

    if (rememberCredentials || autoLogin) {
        AuthManager.setSavedCredentials({
            authMode,
            username: trimmedUsername,
            password,
            autoLogin,
        });
    } else {
        AuthManager.setSavedCredentials(null);
    }

    AuthManager.setAuthInitialized(true);
}

export async function trySilentAutoLogin(overrideMode?: AuthMode | null): Promise<boolean> {
    if (activeAutoLoginPromise) {
        return activeAutoLoginPromise;
    }

    if (!AuthManager.canAutoLogin()) {
        return false;
    }

    const saved = AuthManager.getSavedCredentials();
    if (!saved) {
        return false;
    }

    const targetMode =
        overrideMode && overrideMode !== AuthMode.None
            ? overrideMode
            : saved.authMode !== AuthMode.None
              ? saved.authMode
              : AuthManager.getDetectedAuthMode() ?? AuthMode.UiLogin;

    activeAutoLoginPromise = (async () => {
        try {
            await signInWithMode({
                authMode: targetMode,
                username: saved.username,
                password: saved.password,
                rememberCredentials: true,
                autoLogin: saved.autoLogin,
            });
            return true;
        } catch {
            return false;
        } finally {
            activeAutoLoginPromise = null;
        }
    })();

    return activeAutoLoginPromise;
}
