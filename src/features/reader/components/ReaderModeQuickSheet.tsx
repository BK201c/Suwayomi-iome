import { Check } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet.tsx';
import type { TsumiruReadingMode } from '@/features/reader/settings/readerSettingsStore.ts';
import { useLingui } from '@/i18n/index.ts';

interface ReaderModeQuickSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    value: TsumiruReadingMode;
    onChange: (mode: TsumiruReadingMode) => void;
}

export function ReaderModeQuickSheet({
    open,
    onOpenChange,
    value,
    onChange,
}: ReaderModeQuickSheetProps) {
    const { t } = useLingui();

    const options: { id: TsumiruReadingMode; label: string }[] = [
        { id: 'default', label: t`Default` },
        { id: 'single_ltr', label: t`Single Page (LTR)` },
        { id: 'single_rtl', label: t`Single Page (RTL)` },
        { id: 'single_vertical', label: t`Single Page (Vertical)` },
        { id: 'webtoon', label: t`Long strip` },
        { id: 'continuous_vertical', label: t`Long strip with gaps` },
        { id: 'continuous_horizontal_ltr', label: t`Continuous Horizontal (LTR)` },
        { id: 'continuous_horizontal_rtl', label: t`Continuous Horizontal (RTL)` },
    ];

    return (
        <BottomSheet open={open} onOpenChange={onOpenChange} title={t`Reading mode`}>
            <div className="space-y-1.5">
                {options.map((opt) => {
                    const active = value === opt.id;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                                onChange(opt.id);
                                onOpenChange(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                                active
                                    ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                    : 'bg-surface-elevated/60 text-fg hover:bg-surface-hover'
                            }`}
                        >
                            <span>{opt.label}</span>
                            {active && <Check className="h-4 w-4 text-accent" />}
                        </button>
                    );
                })}
            </div>
        </BottomSheet>
    );
}
