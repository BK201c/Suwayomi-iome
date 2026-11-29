import { useState } from 'react';
import { ImageOff, RotateCw } from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';

interface AuthenticatedImageProps {
    src?: string | null;
    alt: string;
    className?: string;
    wrapperClassName?: string;
    priority?: boolean;
    aspectClassName?: string;
    fallbackIcon?: React.ReactNode;
}

export function AuthenticatedImage({
    src,
    alt,
    className = 'h-full w-full object-cover',
    wrapperClassName = '',
    priority = false,
    aspectClassName = '',
    fallbackIcon,
}: AuthenticatedImageProps) {
    const [retryKey, setRetryKey] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [errored, setErrored] = useState(false);

    const resolvedUrl = src ? requestManager.getValidImgUrlFor(src) : '';
    const finalSrc = resolvedUrl
        ? retryKey > 0
            ? `${resolvedUrl}${resolvedUrl.includes('?') ? '&' : '?'}_r=${retryKey}`
            : resolvedUrl
        : '';

    return (
        <div className={`relative overflow-hidden bg-surface-elevated ${aspectClassName} ${wrapperClassName}`}>
            {!loaded && !errored && finalSrc && (
                <div className="absolute inset-0 animate-pulse bg-surface-elevated" />
            )}

            {finalSrc && !errored ? (
                <img
                    src={finalSrc}
                    alt={alt}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : undefined}
                    decoding="async"
                    onLoad={() => setLoaded(true)}
                    onError={() => {
                        setErrored(true);
                        setLoaded(true);
                    }}
                    className={`transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
                />
            ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted">
                    {fallbackIcon ?? <ImageOff className="h-6 w-6 opacity-60" />}
                    {errored && finalSrc && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setErrored(false);
                                setLoaded(false);
                                setRetryKey((k) => k + 1);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-fg shadow-xs hover:bg-surface-hover"
                        >
                            <RotateCw className="h-3 w-3" />
                            Retry
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
