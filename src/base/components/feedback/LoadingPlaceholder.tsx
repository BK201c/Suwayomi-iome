export function LoadingPlaceholder({ label }: { label?: string }) {
    return (
        <div className="flex min-h-[200px] w-full flex-col items-center justify-center gap-3 p-6 text-muted">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
            {label && <span className="text-xs">{label}</span>}
        </div>
    );
}
