/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { BaseClient } from '@/lib/requests/client/BaseClient.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { getFetchCredentials } from '@/features/authentication/AuthService.ts';
import { AuthMode } from '@/lib/graphql/generated/graphql-base.types.ts';
import type { AbortableApolloMutationResponse } from '@/lib/requests/RequestManager.ts';
import type { RefreshAccessTokenMutation } from '@/lib/graphql/generated/graphql.ts';

export enum HttpMethod {
    GET = 'GET',
    POST = 'POST',
    PATCH = 'PATCH',
    DELETE = 'DELETE',
}

export interface IRestClient {
    get(url: string): Promise<Response>;
    delete(url: string): Promise<Response>;
    post(url: string, data?: any): Promise<Response>;
    put(url: string, data?: any): Promise<Response>;
    patch(url: string, data?: any): Promise<Response>;
}

export class RestClient
    extends BaseClient<typeof fetch, RequestInit, (url: string, data: any) => Promise<Response>>
    implements IRestClient
{
    protected client!: typeof fetch;

    private config: RequestInit = {
        credentials: 'same-origin',
    };

    public readonly fetcher = async (
        url: string,
        {
            data,
            httpMethod = HttpMethod.GET,
            config,
            checkResponseIsJson = true,
            retriedAuth = false,
        }: {
            data?: any;
            httpMethod?: HttpMethod;
            config?: RequestInit;
            checkResponseIsJson?: boolean;
            retriedAuth?: boolean;
        } = {},
    ): Promise<Response> =>
        this.enqueueRequest(async () => {
            if (AuthManager.shouldRefreshAccessToken()) {
                await BaseClient.refreshAccessToken(this.handleRefreshToken);
            }

            const isBlobOrData = url.startsWith('blob:') || url.startsWith('data:');
            const addBaseUrl = !isBlobOrData && !url.startsWith('http');

            const updatedUrl = addBaseUrl ? `${this.getBaseUrl()}${url}` : url;
            const authMode = AuthManager.getAuthMode();
            const authHeaders = AuthManager.getAuthHeaders();
            const credentials = getFetchCredentials(updatedUrl, authMode);

            await this.awaitRateLimit(updatedUrl);

            let result: Response;
            const mergedHeaders = {
                ...authHeaders,
                ...this.config.headers,
                ...config?.headers,
            };

            switch (httpMethod) {
                case HttpMethod.GET:
                    result = await this.client(updatedUrl, {
                        ...this.config,
                        credentials,
                        ...config,
                        method: httpMethod,
                        headers: mergedHeaders,
                    });
                    break;
                case HttpMethod.POST:
                case HttpMethod.PATCH:
                case HttpMethod.DELETE:
                    result = await this.client(updatedUrl, {
                        ...this.config,
                        credentials,
                        ...config,
                        method: httpMethod,
                        headers: mergedHeaders,
                        body: JSON.stringify(data),
                    });
                    break;
                default:
                    throw new Error(`Unexpected HttpMethod "${httpMethod}"`);
            }

            if (result.status === 401) {
                if (retriedAuth) {
                    AuthManager.removeTokens();
                    throw new Error(`status ${result.status}: ${result.statusText}`);
                }

                if (authMode === AuthMode.UiLogin) {
                    await BaseClient.refreshAccessToken(this.handleRefreshToken);
                } else {
                    const recovered = await BaseClient.recoverSession();
                    if (!recovered) {
                        throw new Error(`status ${result.status}: ${result.statusText}`);
                    }
                }
                return this.fetcher(url, { data, httpMethod, config, checkResponseIsJson, retriedAuth: true });
            }

            if (result.status === 429) {
                this.addRateLimit(updatedUrl, result.headers.get('Retry-After'));
                return this.fetcher(url, { data, httpMethod, config, checkResponseIsJson, retriedAuth });
            }

            if (result.status !== 200) {
                throw new Error(`status ${result.status}: ${result.statusText}`);
            }

            if (checkResponseIsJson && result.headers.get('content-type') !== 'application/json') {
                throw new Error('Response is not json');
            }

            return result;
        });

    constructor(
        handleRefreshToken: (refreshToken: string) => AbortableApolloMutationResponse<RefreshAccessTokenMutation>,
    ) {
        super(handleRefreshToken);

        this.createClient();
    }

    private createClient(): void {
        this.client = fetch.bind(window);
    }

    public updateConfig(config: RequestInit): void {
        this.config = { ...this.config, ...config };
    }

    public getClient(): typeof fetch {
        return this.client;
    }

    get get() {
        return (url: string) => this.fetcher(url);
    }

    get post() {
        return (url: string, data?: any) => this.fetcher(url, { data, httpMethod: HttpMethod.POST });
    }

    get put() {
        return (url: string, data?: any) => this.fetcher(url, { data, httpMethod: HttpMethod.POST });
    }

    get patch() {
        return (url: string, data?: any) => this.fetcher(url, { data, httpMethod: HttpMethod.PATCH });
    }

    get delete() {
        return (url: string) => this.fetcher(url, { httpMethod: HttpMethod.DELETE });
    }
}
