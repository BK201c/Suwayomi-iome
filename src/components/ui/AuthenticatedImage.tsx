import { ImageOff, RotateCw } from 'lucide-react';
import { useAuthenticatedImage } from '@/hooks/useAuthenticatedImage.ts';
import { t } from '@/i18n/index.ts';

interface AuthenticatedImageProps {
    src?: string | null;
    alt: string;
    className?: string;
    wrapperClassName?: string;
    priority?: boolean;
    compact?: boolean;
    aspectClassName?: string;
    fallbackIcon?: React.ReactNode;
}

export function AuthenticatedImage({
    src,
    alt,
    className = 'h-full w-full object-cover',
    wrapperClassName = '',
    priority = false,
    compact = false,
    aspectClassName = '',
    fallbackIcon,
}: AuthenticatedImageProps) {
    const { targetRef, src: resolvedSrc, loading, errored, retry } = useAuthenticatedImage<HTMLDivElement>(src, {
        eager: priority,
        priority,
    });

    return (
        <div
            ref={targetRef}
            className={`relative overflow-hidden bg-surface-elevated ${aspectClassName} ${wrapperClassName}`}
        >
            {loading && !errored && <div className="absolute inset-0 animate-pulse bg-surface-elevated" />}

            {resolvedSrc && !errored ? (
                <img
                    src={resolvedSrc}
                    alt={alt}
                    decoding="async"
                    className={`transition-opacity duration-200 ${loading ? 'opacity-0' : 'opacity-100'} ${className}`}
                />
            ) : !loading ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 overflow-hidden p-1 text-muted">
                    {!errored && (fallbackIcon ?? <ImageOff className="h-5 w-5 opacity-55" />)}
                    {errored && src && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                retry();
                            }}
                            aria-label={t`Retry`}
                            className="inline-flex max-w-full items-center justify-center gap-1 rounded-full bg-surface px-2 py-1 text-[11px] font-medium text-fg shadow-xs hover:bg-surface-hover"
                        >
                            <RotateCw className="h-3.5 w-3.5 shrink-0" />
                            {!compact && <span className="truncate">{t`Retry`}</span>}
                        </button>
                    )}
                </div>
            ) : null}
        </div>
    );
}
