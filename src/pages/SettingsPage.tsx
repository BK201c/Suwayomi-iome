import { ArrowLeft, Globe, LogOut, Palette, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useThemeStore, type ThemePreset } from '@/state/themeStore.ts';
import { useI18nStore, type LocaleCode, useLingui } from '@/i18n/index.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';

export function SettingsPage() {
    const navigate = useNavigate();
    const { t } = useLingui();
    const {
        preset,
        setPreset,
        showBadges,
        setShowBadges,
        thumbnailBackdrop,
        setThumbnailBackdrop,
        gridColumns,
        setGridColumns,
    } = useThemeStore();
    const { locale, setLocale } = useI18nStore();
    const { isAuthRequired } = AuthManager.useSession();

    const themes: { id: ThemePreset; label: string; swatch: string }[] = [
        { id: 'indigo', label: t`Indigo Night`, swatch: 'bg-[#0b0d1a] ring-[#7c7bff]' },
        { id: 'amoled', label: t`AMOLED Black`, swatch: 'bg-black ring-[#8281ff]' },
        { id: 'light', label: t`Light`, swatch: 'bg-[#f6f7fb] ring-[#5856d6]' },
        { id: 'system', label: t`System Auto`, swatch: 'bg-gradient-to-br from-[#0b0d1a] to-[#f6f7fb] ring-accent' },
    ];

    const locales: { id: LocaleCode; label: string }[] = [
        { id: 'zh-Hans', label: '简体中文' },
        { id: 'en', label: 'English' },
    ];

    return (
        <div className="min-h-dvh">
            <header className="frosted-bar sticky top-0 z-20 border-b border-border pt-[env(safe-area-inset-top,0px)]">
                <div className="flex h-13 items-center gap-2 px-3 sm:px-4">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label={t`Back`}
                        className="rounded-xl p-2 text-fg hover:bg-surface-hover"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <h1 className="text-lg font-bold tracking-tight text-fg">{t`Settings`}</h1>
                </div>
            </header>

            <main className="mx-auto max-w-2xl space-y-6 px-4 pt-4 pb-10">
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Palette className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Appearance`}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {themes.map((item) => {
                            const active = preset === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setPreset(item.id)}
                                    className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-semibold transition-all ${
                                        active
                                            ? 'border-accent bg-accent-soft text-accent'
                                            : 'border-border bg-surface text-muted hover:text-fg'
                                    }`}
                                >
                                    <span className={`h-8 w-8 rounded-full ring-2 ${item.swatch}`} />
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Display`}</span>
                    </div>
                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                        <label className="flex cursor-pointer items-center justify-between px-4 py-3.5">
                            <div>
                                <div className="text-sm font-medium text-fg">{t`Blurred cover hero`}</div>
                                <div className="text-xs text-muted">{t`Ambient artwork backdrop on manga pages`}</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={thumbnailBackdrop}
                                onChange={(e) => setThumbnailBackdrop(e.target.checked)}
                                className="h-4.5 w-4.5 accent-accent"
                            />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between px-4 py-3.5">
                            <div>
                                <div className="text-sm font-medium text-fg">{t`Unread & download badges`}</div>
                                <div className="text-xs text-muted">{t`Show pill counters on library covers`}</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={showBadges}
                                onChange={(e) => setShowBadges(e.target.checked)}
                                className="h-4.5 w-4.5 accent-accent"
                            />
                        </label>
                        <div className="flex items-center justify-between px-4 py-3.5">
                            <div>
                                <div className="text-sm font-medium text-fg">{t`Library grid density`}</div>
                                <div className="text-xs text-muted">{t`Columns per row`}</div>
                            </div>
                            <select
                                value={String(gridColumns)}
                                onChange={(e) => {
                                    const v = e.target.value;
                                    setGridColumns(v === 'auto' ? 'auto' : (Number(v) as 2 | 3 | 4 | 5 | 6));
                                }}
                                className="rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-base font-medium text-fg sm:text-xs"
                            >
                                <option value="auto">{t`Auto`}</option>
                                {[2, 3, 4, 5, 6].map((n) => (
                                    <option key={n} value={n}>
                                        {n} {t`columns`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </section>

                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                        <Globe className="h-3.5 w-3.5 text-accent" />
                        <span>{t`Language`}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {locales.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setLocale(item.id)}
                                className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold ${
                                    locale === item.id
                                        ? 'border-accent bg-accent-soft text-accent'
                                        : 'border-border bg-surface text-muted hover:text-fg'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="space-y-2.5">
                    <button
                        type="button"
                        onClick={async () => {
                            await requestManager.graphQLClient.client.clearStore();
                            Notifications.success(t`Cleared GraphQL cache`);
                        }}
                        className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-left text-sm font-medium text-fg hover:bg-surface-hover"
                    >
                        {t`Clear local Apollo cache`}
                    </button>

                    {isAuthRequired && (
                        <button
                            type="button"
                            onClick={() => AuthManager.removeTokens()}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-400"
                        >
                            <LogOut className="h-4 w-4" />
                            {t`Sign out`}
                        </button>
                    )}
                </section>
            </main>
        </div>
    );
}
