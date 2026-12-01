import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useToastStore } from '@/base/notification/Notifications.ts';

const LEVEL_STYLES = {
    info: 'border-accent/40 bg-surface text-fg',
    success: 'border-emerald-500/30 bg-surface text-fg',
    warning: 'border-amber-500/40 bg-surface text-fg',
    error: 'border-rose-500/40 bg-surface text-fg',
} as const;

const LEVEL_ICON = {
    info: <Info className="h-4 w-4 shrink-0 text-accent" />,
    success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />,
    warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />,
    error: <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />,
} as const;

export function ToastHost() {
    const items = useToastStore((s) => s.items);
    const dismiss = useToastStore((s) => s.dismiss);

    if (!items.length) return null;

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-50 flex flex-col items-center gap-2 px-4 md:bottom-5 md:items-end"
        >
            {items.map((toast) => (
                <div
                    key={toast.id}
                    className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-xl backdrop-blur-2xl backdrop-saturate-150 transition-all ${LEVEL_STYLES[toast.level]}`}
                >
                    <div className="mt-0.5">{LEVEL_ICON[toast.level]}</div>
                    <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium leading-snug text-fg">{toast.title}</p>
                        {toast.description && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{toast.description}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => dismiss(toast.id)}
                        aria-label="Dismiss notification"
                        className="rounded-lg p-1 text-muted hover:bg-surface-hover hover:text-fg"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            ))}
        </div>
    );
}
