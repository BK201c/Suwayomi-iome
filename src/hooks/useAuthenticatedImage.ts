import { useCallback, useEffect, useRef, useState } from 'react';
import { requestManager } from '@/lib/requests/RequestManager.ts';

interface UseAuthenticatedImageOptions {
    eager?: boolean;
    priority?: boolean;
}

export function useAuthenticatedImage<T extends HTMLElement = HTMLDivElement>(
    rawUrl: string | null | undefined,
    { eager = false, priority = false }: UseAuthenticatedImageOptions = {},
) {
    const targetRef = useRef<T | null>(null);
    const [inView, setInView] = useState(eager);
    const [objectUrl, setObjectUrl] = useState<string>('');
    const [loading, setLoading] = useState(Boolean(rawUrl));
    const [errored, setErrored] = useState(false);
    const [retryTick, setRetryTick] = useState(0);

    const resolvedUrl = rawUrl ? requestManager.getValidImgUrlFor(rawUrl) : '';

    useEffect(() => {
        if (eager) {
            setInView(true);
            return;
        }
        const el = targetRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setInView(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '320px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [eager, resolvedUrl]);

    useEffect(() => {
        if (!resolvedUrl) {
            setObjectUrl('');
            setLoading(false);
            setErrored(false);
            return;
        }
        if (!inView) return;

        let cancelled = false;
        let cleanupFn: (() => void) | undefined;
        let abortFn: ((reason?: unknown) => void) | undefined;

        setLoading(true);
        setErrored(false);

        const urlToFetch =
            retryTick > 0
                ? `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}_r=${retryTick}`
                : resolvedUrl;

        requestManager
            .requestImage(urlToFetch, { priority: priority ? 1 : undefined })
            .then(async (req) => {
                abortFn = req.abortRequest;
                cleanupFn = req.cleanup;
                const src = await req.response;
                if (cancelled) {
                    req.cleanup();
                    return;
                }
                setObjectUrl(src);
                setLoading(false);
            })
            .catch(() => {
                if (cancelled) return;
                setErrored(true);
                setLoading(false);
            });

        return () => {
            cancelled = true;
            abortFn?.('Component unmounted');
            cleanupFn?.();
        };
    }, [resolvedUrl, inView, priority, retryTick]);

    const retry = useCallback(() => {
        setRetryTick((k) => k + 1);
    }, []);

    return {
        targetRef,
        src: objectUrl,
        loading,
        errored,
        retry,
    };
}
