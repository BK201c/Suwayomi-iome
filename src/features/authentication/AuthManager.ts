/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useMemo, useSyncExternalStore } from 'react';
import { AppStorage } from '@/lib/storage/AppStorage.ts';
import { assertIsDefined } from '@/base/Asserts.ts';
import type { DecodedJwt, SavedCredentials, TokenPayload } from '@/features/authentication/Auth.types.ts';
import { AuthMode } from '@/lib/graphql/generated/graphql-base.types.ts';
import { epochToDate } from '@/base/utils/DateHelper.ts';
import dayjs from 'dayjs';
import { getUniqueId } from '@/lib/HelperFunctions.ts';

export class AuthManager {
    static readonly REFRESH_TOKEN_KEY = 'auth-refresh-token';
    static readonly AUTH_MODE_KEY = 'auth-mode';
    static readonly SAVED_CREDENTIALS_KEY = 'auth-saved-credentials';
    static readonly BASIC_TOKEN_SESSION_KEY = 'auth-basic-token';
    static readonly SIMPLE_SESSION_KEY = 'auth-simple-session';
    static readonly MANUAL_LOGOUT_SESSION_KEY = 'auth-manual-logout';

    private static notifierValue: string = '';

    private static subscribers = new Map<string, () => void>();

    private static accessToken: TokenPayload | null = null;

    private static basicToken: string | null = AppStorage.session.getItemParsed<string | null>(
        AuthManager.BASIC_TOKEN_SESSION_KEY,
        null,
    );

    private static simpleAuthenticated: boolean = AppStorage.session.getItemParsed<boolean>(
        AuthManager.SIMPLE_SESSION_KEY,
        false,
    );

    private static authMode: AuthMode | null = AppStorage.local.getItemParsed<AuthMode | null>(
        AuthManager.AUTH_MODE_KEY,
        null,
    );

    private static detectedAuthMode: AuthMode | null = null;

    private static authInitialized: boolean = false;

    private static authRequired: boolean | null = null;

    private static refreshingToken: boolean = false;

    private static subscribe = (callback: () => void): (() => void) => {
        const key = getUniqueId();
        AuthManager.subscribers.set(key, callback);

        return () => AuthManager.unsubscribe(key);
    };

    private static getNotifierSnapshot = (): string => AuthManager.notifierValue;

    private static unsubscribe(key: string): void {
        this.subscribers.delete(key);
    }

    private static notify(): void {
        this.notifierValue = getUniqueId();
        this.subscribers.forEach((callback) => callback());
    }

    static useSession(): {
        accessToken: typeof AuthManager.accessToken;
        refreshToken: ReturnType<typeof AuthManager.getRefreshToken>;
        basicToken: typeof AuthManager.basicToken;
        simpleAuthenticated: typeof AuthManager.simpleAuthenticated;
        authMode: typeof AuthManager.authMode;
        detectedAuthMode: typeof AuthManager.detectedAuthMode;
        isAuthRequired: typeof AuthManager.authRequired;
        isInitialized: typeof AuthManager.authInitialized;
        isRefreshingToken: typeof AuthManager.refreshingToken;
    } {
        useSyncExternalStore(AuthManager.subscribe, AuthManager.getNotifierSnapshot);

        return useMemo(
            () => ({
                accessToken: AuthManager.accessToken,
                refreshToken: AuthManager.getRefreshToken(),
                basicToken: AuthManager.basicToken,
                simpleAuthenticated: AuthManager.simpleAuthenticated,
                authMode: AuthManager.authMode,
                detectedAuthMode: AuthManager.detectedAuthMode,
                isAuthRequired: AuthManager.authRequired,
                isInitialized: AuthManager.authInitialized,
                isRefreshingToken: AuthManager.refreshingToken,
            }),
            [
                AuthManager.accessToken,
                AuthManager.getRefreshToken(),
                AuthManager.basicToken,
                AuthManager.simpleAuthenticated,
                AuthManager.authMode,
                AuthManager.detectedAuthMode,
                AuthManager.authRequired,
                AuthManager.authInitialized,
                AuthManager.refreshingToken,
            ],
        );
    }

    static useIsAuthenticated(): boolean {
        const {
            isAuthRequired,
            authMode,
            accessToken,
            refreshToken,
            basicToken,
            simpleAuthenticated,
        } = AuthManager.useSession();

        if (isAuthRequired === false) return true;
        if (isAuthRequired !== true) return false;

        switch (authMode) {
            case AuthMode.None:
                return true;
            case AuthMode.BasicAuth:
                return !!basicToken;
            case AuthMode.SimpleLogin:
                return simpleAuthenticated;
            case AuthMode.UiLogin:
            default:
                return !!accessToken || !!refreshToken;
        }
    }

    static isAuthenticated(): boolean {
        if (AuthManager.authRequired === false) return true;
        if (AuthManager.authRequired !== true) return false;

        switch (AuthManager.authMode) {
            case AuthMode.None:
                return true;
            case AuthMode.BasicAuth:
                return !!AuthManager.basicToken;
            case AuthMode.SimpleLogin:
                return AuthManager.simpleAuthenticated;
            case AuthMode.UiLogin:
            default:
                return !!AuthManager.accessToken || !!AuthManager.getRefreshToken();
        }
    }

    static isAuthInitialized(): boolean {
        return AuthManager.authInitialized;
    }

    static isAuthRequired(): boolean | null {
        return AuthManager.authRequired;
    }

    static getAuthMode(): AuthMode | null {
        return AuthManager.authMode;
    }

    static getDetectedAuthMode(): AuthMode | null {
        return AuthManager.detectedAuthMode;
    }

    static isRefreshingToken(): boolean {
        return AuthManager.refreshingToken;
    }

    static isAccessTokenExpired(): boolean {
        return (
            Date.now() >=
            (AuthManager.accessToken?.expireTimestamp ?? Date.now()) - dayjs.duration(30, 'seconds').asMilliseconds()
        );
    }

    static shouldRefreshAccessToken(): boolean {
        return (
            AuthManager.authRequired === true &&
            AuthManager.authMode === AuthMode.UiLogin &&
            !!AuthManager.getRefreshToken() &&
            !AuthManager.isRefreshingToken() &&
            AuthManager.isAccessTokenExpired()
        );
    }

    static getAccessToken(): string | null {
        return AuthManager.accessToken?.token ?? null;
    }

    static getRefreshToken(): string | null {
        return AppStorage.local.getItemParsed(AuthManager.REFRESH_TOKEN_KEY, null);
    }

    static getBasicToken(): string | null {
        return AuthManager.basicToken;
    }

    static isSimpleAuthenticated(): boolean {
        return AuthManager.simpleAuthenticated;
    }

    static getAuthHeaders(): Record<string, string> {
        if (AuthManager.authRequired !== true) {
            return {};
        }

        if (AuthManager.authMode === AuthMode.BasicAuth && AuthManager.basicToken) {
            return { Authorization: `Basic ${AuthManager.basicToken}` };
        }

        if (AuthManager.authMode === AuthMode.UiLogin && AuthManager.accessToken?.token) {
            return { Authorization: `Bearer ${AuthManager.accessToken.token}` };
        }

        return {};
    }

    static getTokens(): { accessToken: string | null; refreshToken: string | null } {
        return {
            accessToken: AuthManager.getAccessToken(),
            refreshToken: AuthManager.getRefreshToken(),
        };
    }

    static getSavedCredentials(): SavedCredentials | null {
        const raw = AppStorage.local.getItemParsed<SavedCredentials | null>(
            AuthManager.SAVED_CREDENTIALS_KEY,
            null,
        );
        if (!raw || typeof raw.username !== 'string' || typeof raw.password !== 'string') {
            return null;
        }
        return raw;
    }

    static setSavedCredentials(credentials: SavedCredentials | null): void {
        AppStorage.local.setItem(AuthManager.SAVED_CREDENTIALS_KEY, credentials ?? undefined);
        AuthManager.notify();
    }

    static isManualLogout(): boolean {
        return AppStorage.session.getItemParsed<boolean>(AuthManager.MANUAL_LOGOUT_SESSION_KEY, false);
    }

    static setManualLogout(value: boolean): void {
        AppStorage.session.setItem(AuthManager.MANUAL_LOGOUT_SESSION_KEY, value ? true : undefined);
        AuthManager.notify();
    }

    static canAutoLogin(): boolean {
        if (AuthManager.isManualLogout()) return false;
        const saved = AuthManager.getSavedCredentials();
        return !!(saved?.autoLogin && saved.username.trim() && saved.password);
    }

    static setAuthMode(mode: AuthMode | null): void {
        AuthManager.authMode = mode;
        AppStorage.local.setItem(AuthManager.AUTH_MODE_KEY, mode ?? undefined);
        AuthManager.notify();
    }

    static setDetectedAuthMode(mode: AuthMode | null): void {
        AuthManager.detectedAuthMode = mode;
        AuthManager.notify();
    }

    static setAuthInitialized(value: boolean): void {
        AuthManager.authInitialized = value;
        AuthManager.notify();
    }

    static setAuthRequired(value: boolean | null): void {
        AuthManager.authRequired = value;
        AuthManager.notify();
    }

    static setIsRefreshingToken(value: boolean): void {
        AuthManager.refreshingToken = value;
        AuthManager.notify();
    }

    static setBasicToken(token: string | null): void {
        AuthManager.basicToken = token;
        AppStorage.session.setItem(AuthManager.BASIC_TOKEN_SESSION_KEY, token ?? undefined);
        AuthManager.notify();
    }

    static setSimpleAuthenticated(value: boolean): void {
        AuthManager.simpleAuthenticated = value;
        AppStorage.session.setItem(AuthManager.SIMPLE_SESSION_KEY, value ? true : undefined);
        AuthManager.notify();
    }

    private static decodeToken<T extends object>(token: string): DecodedJwt<T> {
        const parts = token.split('.');

        if (parts.length !== 3) {
            throw new Error('Invalid JWT');
        }

        // oxlint-disable-next-line unicorn/consistent-function-scoping
        const decode = (part: string) => {
            const base64 = part.replaceAll('-', '+').replaceAll('_', '/');
            const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');

            const json = decodeURIComponent(
                atob(padded)
                    .split('')
                    .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
                    .join(''),
            );

            return JSON.parse(json);
        };

        return {
            header: decode(parts[0]),
            payload: decode(parts[1]),
        };
    }

    static setAccessToken(token: string): void {
        const {
            payload: { exp },
        } = AuthManager.decodeToken(token);

        assertIsDefined(exp);

        AuthManager.accessToken = {
            token,
            expireTimestamp: epochToDate(exp).valueOf(),
        };
        AuthManager.notify();
    }

    static setRefreshToken(token: string): void {
        AppStorage.local.setItem(AuthManager.REFRESH_TOKEN_KEY, token);
        AuthManager.notify();
    }

    static setTokens(accessToken: string, refreshToken: string): void {
        AuthManager.setAccessToken(accessToken);
        AuthManager.setRefreshToken(refreshToken);
    }

    static removeAccessToken(): void {
        AuthManager.accessToken = null;
        AuthManager.notify();
    }

    static removeRefreshToken(): void {
        AppStorage.local.setItem(AuthManager.REFRESH_TOKEN_KEY, undefined);
        AuthManager.notify();
    }

    static removeTokens(): void {
        AuthManager.removeAccessToken();
        AuthManager.removeRefreshToken();
        AuthManager.setBasicToken(null);
        AuthManager.setSimpleAuthenticated(false);
    }

    static signOut(): void {
        AuthManager.setManualLogout(true);
        AuthManager.removeTokens();
    }

    static shouldQueueRequests(): boolean {
        const isLoginRequired = AuthManager.authRequired === true && !AuthManager.isAuthenticated();

        return !AuthManager.authInitialized || AuthManager.refreshingToken || isLoginRequired;
    }
}
