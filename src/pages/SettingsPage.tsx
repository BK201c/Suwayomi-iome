import { useState } from 'react';
import { ArrowLeft, Globe, Layers, LogOut, Palette, RefreshCw, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useThemeStore, type ThemePreset, type ThemeUiStyle } from '@/state/themeStore.ts';
import { useI18nStore, type LocaleCode, useLingui } from '@/i18n/index.ts';
import { AuthManager } from '@/features/authentication/AuthManager.ts';
import { PageHeader } from '@/components/layout/PageHeader.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import {
    BackupRestorePanel,
    DownloadsExtensionsPanel,
    LibraryCategoriesPanel,
    ServerNetworkPanel,
} from '@/features/settings/components/ServerSettingsPanels.tsx';

type SettingsTab = 'appearance' | 'categories' | 'downloads' | 'backup' | 'server';

const VALID_TABS: SettingsTab[] = ['appearance', 'categories', 'downloads', 'backup', 'server'];

export function SettingsPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { t } = useLingui();
    const {
        preset,
        setPreset,
        uiStyle,
        setUiStyle,
        showDownloadBadge,
        setShowDownloadBadge,
        showUnreadBadge,
        setShowUnreadBadge,
        thumbnailBackdrop,
        setThumbnailBackdrop,
        gridColumns,
        setGridColumns,
    } = useThemeStore();
    const { locale, setLocale } = useI18nStore();
    const { isAuthRequired } = AuthManager.useSession();
    const [isClearingCache, setIsClearingCache] = useState(false);

    const handleClearCacheAndReload = async () => {
        if (isClearingCache) return;
        setIsClearingCache(true);
        try {
            await requestManager.graphQLClient.client.clearStore().catch(() => {});

            if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }

            if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((reg) => reg.unregister().catch(() => false)));
            }

            await fetch(window.location.pathname, { cache: 'reload' }).catch(() => {});

            const reloadUrl = new URL(window.location.href);
            reloadUrl.searchParams.set('_cb', String(Date.now()));
            window.location.replace(reloadUrl.toString());
        } catch {
            Notifications.error(t`Failed to update`);
            setIsClearingCache(false);
        }
    };

    const paramTab = searchParams.get('tab') as SettingsTab | null;
    const activeTab: SettingsTab =
        paramTab && VALID_TABS.includes(paramTab) ? paramTab : 'appearance';

    const setActiveTab = (tab: SettingsTab) => {
        setSearchParams(tab === 'appearance' ? {} : { tab }, { replace: true });
    };

    const tabs: { id: SettingsTab; label: string }[] = [
        { id: 'appearance', label: t`Appearance & Local` },
        { id: 'categories', label: t`Library & Categories` },
        { id: 'downloads', label: t`Downloads & Extensions` },
        { id: 'backup', label: t`Backup & Restore` },
        { id: 'server', label: t`Server & Network` },
    ];

    const themes: { id: ThemePreset; label: string; swatch: string }[] = [
        { id: 'indigo', label: t`Indigo Night`, swatch: 'bg-[#0b0d1a] ring-[#7c7bff]' },
        { id: 'amoled', label: t`AMOLED Black`, swatch: 'bg-black ring-[#8281ff]' },
        { id: 'light', label: t`Light`, swatch: 'bg-[#f6f7fb] ring-[#5856d6]' },
        { id: 'system', label: t`System Auto`, swatch: 'bg-gradient-to-br from-[#0b0d1a] to-[#f6f7fb] ring-accent' },
    ];

    const uiStyles: {
        id: ThemeUiStyle;
        label: string;
        description: string;
        previewClass: string;
    }[] = [
        {
            id: 'liquid-glass',
            label: t`Liquid Glass`,
            description: t`Floating glass dock & specular refraction`,
            previewClass:
                'rounded-full border border-white/40 bg-accent/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_4px_12px_rgba(0,0,0,0.2)] backdrop-blur-md',
        },
        {
            id: 'classic',
            label: t`Classic Frosted`,
            description: t`Docked translucent navigation bars`,
            previewClass: 'rounded-lg border border-border bg-surface-elevated/80 backdrop-blur-md',
        },
        {
            id: 'solid',
            label: t`Minimal Solid`,
            description: t`Crisp opaque surfaces with zero blur`,
            previewClass: 'rounded-lg border border-border bg-surface-elevated',
        },
    ];

    const locales: { id: LocaleCode; label: string }[] = [
        { id: 'zh-Hans', label: '简体中文' },
        { id: 'en', label: 'English' },
    ];

    return (
        <div className="min-h-dvh">
            <PageHeader maxWidthClass="max-w-2xl" innerClassName="justify-start">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    aria-label={t`Back`}
                    className="liquid-glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-fg"
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <h1 className="text-lg font-bold tracking-tight text-fg">{t`Settings`}</h1>
            </PageHeader>

            <main className="mx-auto max-w-2xl space-y-6 px-4 pt-1 pb-12">
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    {tabs.map((tab) => {
                        const active = tab.id === activeTab;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    active
                                        ? 'bg-accent text-white shadow-xs'
                                        : 'border border-border bg-surface text-muted hover:text-fg'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
                {activeTab === 'appearance' && (
                    <>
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
                                <Layers className="h-3.5 w-3.5 text-accent" />
                                <span>{t`Interface Style`}</span>
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                {uiStyles.map((item) => {
                                    const active = uiStyle === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setUiStyle(item.id)}
                                            aria-pressed={active}
                                            className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all sm:flex-col sm:items-start sm:gap-2.5 ${
                                                active
                                                    ? 'border-accent bg-accent-soft text-fg'
                                                    : 'border-border bg-surface text-muted hover:text-fg'
                                            }`}
                                        >
                                            <div className="flex h-9 w-14 shrink-0 items-end justify-center rounded-xl bg-bg/80 p-1.5 ring-1 ring-border/60 sm:w-full">
                                                <span className={`block h-3.5 w-full ${item.previewClass}`} />
                                            </div>
                                            <div className="min-w-0">
                                                <div
                                                    className={`text-xs font-semibold ${
                                                        active ? 'text-accent' : 'text-fg'
                                                    }`}
                                                >
                                                    {item.label}
                                                </div>
                                                <div className="mt-0.5 text-[11px] leading-snug text-muted">
                                                    {item.description}
                                                </div>
                                            </div>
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
                            <div className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
                                {[
                                    {
                                        title: t`Blurred cover hero`,
                                        subtitle: t`Ambient artwork backdrop on manga pages`,
                                        checked: thumbnailBackdrop,
                                        onToggle: () => setThumbnailBackdrop(!thumbnailBackdrop),
                                    },
                                    {
                                        title: t`Download badge`,
                                        subtitle: t`Show downloaded chapter count on library covers`,
                                        checked: showDownloadBadge,
                                        onToggle: () => setShowDownloadBadge(!showDownloadBadge),
                                    },
                                    {
                                        title: t`Unread badge`,
                                        subtitle: t`Show unread chapter count on library covers`,
                                        checked: showUnreadBadge,
                                        onToggle: () => setShowUnreadBadge(!showUnreadBadge),
                                    },
                                ].map((item) => (
                                    <button
                                        key={item.title}
                                        type="button"
                                        role="switch"
                                        aria-checked={item.checked}
                                        onClick={item.onToggle}
                                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface-hover"
                                    >
                                        <div>
                                            <div className="text-sm font-medium text-fg">{item.title}</div>
                                            <div className="text-xs text-muted">{item.subtitle}</div>
                                        </div>
                                        <span
                                            className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${
                                                item.checked
                                                    ? 'bg-accent'
                                                    : 'bg-surface-elevated ring-1 ring-border'
                                            }`}
                                        >
                                            <span
                                                className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                                                    item.checked ? 'translate-x-4.5' : 'translate-x-1'
                                                }`}
                                            />
                                        </span>
                                    </button>
                                ))}
                                <div className="flex items-center justify-between px-4 py-3.5">
                                    <div>
                                        <div className="text-sm font-medium text-fg">
                                            {t`Library grid density`}
                                        </div>
                                        <div className="text-xs text-muted">{t`Columns per row`}</div>
                                    </div>
                                    <select
                                        value={String(gridColumns)}
                                        onChange={(e) => {
                                            const v = e.target.value;
                                            setGridColumns(
                                                v === 'auto'
                                                    ? 'auto'
                                                    : (Number(v) as 2 | 3 | 4 | 5 | 6),
                                            );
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
                                disabled={isClearingCache}
                                onClick={handleClearCacheAndReload}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-fg hover:bg-surface-hover disabled:opacity-50"
                            >
                                <RefreshCw className={`h-4 w-4 ${isClearingCache ? 'animate-spin text-accent' : ''}`} />
                                {isClearingCache ? t`Clearing cache...` : t`Clear cache & force reload`}
                            </button>

                            {isAuthRequired && (
                                <button
                                    type="button"
                                    onClick={() => AuthManager.signOut()}
                                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-400 hover:bg-rose-500/20"
                                >
                                    <LogOut className="h-4 w-4" />
                                    {t`Sign out`}
                                </button>
                            )}
                        </section>
                    </>
                )}

                {activeTab === 'categories' && <LibraryCategoriesPanel />}
                {activeTab === 'downloads' && <DownloadsExtensionsPanel />}
                {activeTab === 'backup' && <BackupRestorePanel />}
                {activeTab === 'server' && <ServerNetworkPanel />}
            </main>
        </div>
    );
}
