import { useEffect, useRef, useState } from 'react';
import {
    CloudCog,
    Download,
    FolderTree,
    HardDriveDownload,
    HardDriveUpload,
    Plus,
    RefreshCw,
    Server,
    Shield,
    Trash2,
} from 'lucide-react';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { GET_CATEGORIES_SETTINGS } from '@/lib/graphql/category/CategoryQuery.ts';
import type {
    GetCategoriesSettingsQuery,
    GetCategoriesSettingsQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import {
    AuthMode,
    BackupRestoreState,
    IncludeOrExclude,
    type PartialSettingsTypeInput,
    WebUiChannel,
} from '@/lib/graphql/generated/graphql-base.types.ts';
import { Confirmation } from '@/base/AppAwaitableComponent.ts';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useLingui } from '@/i18n/index.ts';

function SectionCard({
    icon: Icon,
    title,
    children,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
                <Icon className="h-3.5 w-3.5 text-accent" />
                <span>{title}</span>
            </div>
            <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-surface">
                {children}
            </div>
        </section>
    );
}

function SwitchRow({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"
        >
            <span className="text-sm font-medium text-fg">{label}</span>
            <span
                className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${
                    checked ? 'bg-accent' : 'bg-surface-elevated ring-1 ring-border'
                }`}
            >
                <span
                    className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
                        checked ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                />
            </span>
        </button>
    );
}

function TextSettingRow({
    label,
    value,
    placeholder,
    type = 'text',
    onCommit,
}: {
    label: string;
    value: string;
    placeholder?: string;
    type?: 'text' | 'password';
    onCommit: (next: string) => void;
}) {
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);

    return (
        <div className="space-y-1.5 px-4 py-3.5">
            <div className="text-xs font-medium text-muted">{label}</div>
            <div className="flex items-center gap-2">
                <input
                    type={type}
                    value={draft}
                    placeholder={placeholder}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => {
                        if (draft !== value) onCommit(draft);
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-base text-fg outline-none focus:border-accent sm:text-sm"
                />
                {draft !== value && (
                    <button
                        type="button"
                        onClick={() => onCommit(draft)}
                        className="shrink-0 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white"
                    >
                        Save
                    </button>
                )}
            </div>
        </div>
    );
}

function NumberSettingRow({
    label,
    value,
    min = 0,
    max = 65535,
    onCommit,
}: {
    label: string;
    value: number;
    min?: number;
    max?: number;
    onCommit: (next: number) => void;
}) {
    const [draft, setDraft] = useState(String(value));
    useEffect(() => setDraft(String(value)), [value]);

    const commit = () => {
        const parsed = Number(draft);
        if (!Number.isFinite(parsed)) {
            setDraft(String(value));
            return;
        }
        const clamped = Math.max(min, Math.min(max, Math.round(parsed)));
        setDraft(String(clamped));
        if (clamped !== value) onCommit(clamped);
    };

    return (
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-sm font-medium text-fg">{label}</span>
            <input
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                className="w-24 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-right text-base font-medium tabular-nums text-fg outline-none focus:border-accent sm:text-sm"
            />
        </div>
    );
}

export function useServerSettingsHelper() {
    const { t } = useLingui();
    const { data, loading, error } = requestManager.useGetServerSettings();
    const [mutateSettings] = requestManager.useUpdateServerSettings();

    const updateServerSetting = async <K extends keyof PartialSettingsTypeInput>(
        key: K,
        value: PartialSettingsTypeInput[K],
    ) => {
        try {
            await mutateSettings({
                variables: {
                    input: {
                        settings: { [key]: value },
                    },
                },
            });
            Notifications.success(t`Settings saved`);
        } catch (err) {
            Notifications.error(t`Failed to save changes`, getErrorMessage(err));
        }
    };

    return {
        settings: data?.settings,
        loading,
        error,
        updateServerSetting,
    };
}

export function LibraryCategoriesPanel() {
    const { t } = useLingui();
    const { settings, loading, updateServerSetting } = useServerSettingsHelper();
    const { data: catData, loading: catLoading } = requestManager.useGetCategories<
        GetCategoriesSettingsQuery,
        GetCategoriesSettingsQueryVariables
    >(GET_CATEGORIES_SETTINGS);

    const [newCatName, setNewCatName] = useState('');
    const [creating, setCreating] = useState(false);

    const categories = catData?.categories.nodes ?? [];

    const handleAddCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newCatName.trim();
        if (!name || creating) return;
        setCreating(true);
        try {
            await requestManager.createCategory({ name }).response;
            setNewCatName('');
            Notifications.success(t`Settings saved`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteCategory = async (id: number, name: string) => {
        try {
            await Confirmation.show({
                title: t`Delete category`,
                message: `${t`Delete`} "${name}"?`,
                actions: { confirm: { title: t`Delete` } },
            });
            await requestManager.deleteCategory(id).response;
        } catch {
            // Cancelled or handled
        }
    };

    return (
        <div className="space-y-6">
            <SectionCard icon={FolderTree} title={t`Categories`}>
                <form onSubmit={handleAddCategory} className="flex items-center gap-2 px-4 py-3">
                    <input
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder={t`New category name`}
                        className="min-w-0 flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-base text-fg outline-none focus:border-accent sm:text-sm"
                    />
                    <button
                        type="submit"
                        disabled={!newCatName.trim() || creating}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white disabled:opacity-45"
                    >
                        <Plus className="h-4 w-4" />
                        <span>{t`Add`}</span>
                    </button>
                </form>

                {catLoading && !categories.length ? (
                    <div className="p-4">
                        <LoadingPlaceholder />
                    </div>
                ) : (
                    categories.map((cat) => (
                        <div key={cat.id} className="space-y-2.5 px-4 py-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-semibold text-fg">
                                    {cat.name}
                                </span>
                                {cat.id !== 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                        aria-label={t`Delete category`}
                                        className="rounded-xl p-1.5 text-muted hover:bg-rose-500/15 hover:text-rose-400"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        requestManager.updateCategory(cat.id, {
                                            default: !cat.default,
                                        }).response
                                    }
                                    className={`rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                                        cat.default
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted'
                                    }`}
                                >
                                    {t`Default category`}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        requestManager.updateCategory(cat.id, {
                                            includeInUpdate:
                                                cat.includeInUpdate === IncludeOrExclude.Include
                                                    ? IncludeOrExclude.Exclude
                                                    : IncludeOrExclude.Include,
                                        }).response
                                    }
                                    className={`rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                                        cat.includeInUpdate === IncludeOrExclude.Include
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted'
                                    }`}
                                >
                                    {t`Include in update`}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        requestManager.updateCategory(cat.id, {
                                            includeInDownload:
                                                cat.includeInDownload === IncludeOrExclude.Include
                                                    ? IncludeOrExclude.Exclude
                                                    : IncludeOrExclude.Include,
                                        }).response
                                    }
                                    className={`rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                                        cat.includeInDownload === IncludeOrExclude.Include
                                            ? 'bg-accent-soft text-accent ring-1 ring-accent/40'
                                            : 'bg-surface-elevated text-muted'
                                    }`}
                                >
                                    {t`Include in download`}
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </SectionCard>

            {loading && !settings ? (
                <LoadingPlaceholder />
            ) : settings ? (
                <SectionCard icon={RefreshCw} title={t`Library Auto-Update`}>
                    <NumberSettingRow
                        label={t`Global update interval (hours)`}
                        value={settings.globalUpdateInterval}
                        min={0}
                        max={720}
                        onCommit={(val) => updateServerSetting('globalUpdateInterval', val)}
                    />
                    <SwitchRow
                        label={t`Update manga metadata`}
                        checked={settings.updateMangas}
                        onChange={(val) => updateServerSetting('updateMangas', val)}
                    />
                    <SwitchRow
                        label={t`Skip unread chapters`}
                        checked={settings.excludeUnreadChapters}
                        onChange={(val) => updateServerSetting('excludeUnreadChapters', val)}
                    />
                    <SwitchRow
                        label={t`Skip unstarted manga`}
                        checked={settings.excludeNotStarted}
                        onChange={(val) => updateServerSetting('excludeNotStarted', val)}
                    />
                    <SwitchRow
                        label={t`Skip completed manga`}
                        checked={settings.excludeCompleted}
                        onChange={(val) => updateServerSetting('excludeCompleted', val)}
                    />
                </SectionCard>
            ) : null}
        </div>
    );
}

export function DownloadsExtensionsPanel() {
    const { t } = useLingui();
    const { settings, loading, updateServerSetting } = useServerSettingsHelper();
    const { data: reposData, loading: reposLoading } = requestManager.useGetExtensionStores();
    const [addRepo] = requestManager.useAddExtensionStore();
    const [removeRepo] = requestManager.useRemoveExtensionStore();
    const [repoUrl, setRepoUrl] = useState('');
    const [addingRepo, setAddingRepo] = useState(false);

    const repos = reposData?.extensionStores.nodes ?? [];

    const handleAddRepo = async (e: React.FormEvent) => {
        e.preventDefault();
        const url = repoUrl.trim();
        if (!url || addingRepo) return;
        setAddingRepo(true);
        try {
            await addRepo({ variables: { input: { indexUrl: url } } });
            setRepoUrl('');
            Notifications.success(t`Settings saved`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setAddingRepo(false);
        }
    };

    const handleClearDownloads = async () => {
        try {
            await requestManager.clearDownloads().response;
            Notifications.success(t`Cleared download queue`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    return (
        <div className="space-y-6">
            {loading && !settings ? (
                <LoadingPlaceholder />
            ) : settings ? (
                <>
                    <SectionCard icon={Download} title={t`Download Settings`}>
                        <TextSettingRow
                            label={t`Downloads path`}
                            value={settings.downloadsPath}
                            onCommit={(val) => updateServerSetting('downloadsPath', val)}
                        />
                        <SwitchRow
                            label={t`Save as CBZ`}
                            checked={settings.downloadAsCbz}
                            onChange={(val) => updateServerSetting('downloadAsCbz', val)}
                        />
                        <SwitchRow
                            label={t`Auto download new chapters`}
                            checked={settings.autoDownloadNewChapters}
                            onChange={(val) => updateServerSetting('autoDownloadNewChapters', val)}
                        />
                        <SwitchRow
                            label={t`Exclude unread entries`}
                            checked={settings.excludeEntryWithUnreadChapters}
                            onChange={(val) =>
                                updateServerSetting('excludeEntryWithUnreadChapters', val)
                            }
                        />
                        <NumberSettingRow
                            label={t`Auto download limit`}
                            value={settings.autoDownloadNewChaptersLimit}
                            min={0}
                            max={500}
                            onCommit={(val) =>
                                updateServerSetting('autoDownloadNewChaptersLimit', val)
                            }
                        />
                        <SwitchRow
                            label={t`Ignore re-uploads`}
                            checked={settings.autoDownloadIgnoreReUploads}
                            onChange={(val) =>
                                updateServerSetting('autoDownloadIgnoreReUploads', val)
                            }
                        />
                        <button
                            type="button"
                            onClick={handleClearDownloads}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                        >
                            <span>{t`Clear download queue`}</span>
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </SectionCard>

                    <SectionCard icon={Server} title={t`Sources & Extension Repos`}>
                        <NumberSettingRow
                            label={t`Max parallel sources`}
                            value={settings.maxSourcesInParallel}
                            min={1}
                            max={30}
                            onCommit={(val) => updateServerSetting('maxSourcesInParallel', val)}
                        />
                        <TextSettingRow
                            label={t`Local source path`}
                            value={settings.localSourcePath}
                            onCommit={(val) => updateServerSetting('localSourcePath', val)}
                        />
                    </SectionCard>
                </>
            ) : null}

            <SectionCard icon={CloudCog} title={t`Extension repositories`}>
                <form onSubmit={handleAddRepo} className="flex items-center gap-2 px-4 py-3">
                    <input
                        type="url"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder={t`Repository URL`}
                        className="min-w-0 flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-base text-fg outline-none focus:border-accent sm:text-sm"
                    />
                    <button
                        type="submit"
                        disabled={!repoUrl.trim() || addingRepo}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white disabled:opacity-45"
                    >
                        <Plus className="h-4 w-4" />
                        <span>{t`Add`}</span>
                    </button>
                </form>
                {reposLoading && !repos.length ? (
                    <div className="p-4">
                        <LoadingPlaceholder />
                    </div>
                ) : repos.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-muted">{t`No repositories added`}</div>
                ) : (
                    repos.map((repo) => (
                        <div
                            key={repo.indexUrl}
                            className="flex items-center justify-between gap-3 px-4 py-3.5"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-medium text-fg">
                                    {repo.name || repo.badgeLabel || 'Extension Repo'}
                                </div>
                                <div className="truncate text-xs text-muted">{repo.indexUrl}</div>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    removeRepo({ variables: { input: { indexUrl: repo.indexUrl } } })
                                }
                                aria-label={t`Remove`}
                                className="shrink-0 rounded-xl p-2 text-muted hover:bg-rose-500/15 hover:text-rose-400"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))
                )}
            </SectionCard>
        </div>
    );
}

export function BackupRestorePanel() {
    const { t } = useLingui();
    const { settings, loading, updateServerSetting } = useServerSettingsHelper();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [creating, setCreating] = useState(false);
    const [restoreId, setRestoreId] = useState<string | null>(null);

    const { data: restoreData } = requestManager.useGetBackupRestoreStatus(restoreId ?? '', {
        skip: !restoreId,
        pollInterval: 1000,
    });

    const restoreStatus = restoreData?.restoreStatus;
    useEffect(() => {
        if (!restoreId || !restoreStatus) return;
        if (restoreStatus.state === BackupRestoreState.Success) {
            Notifications.success(t`Backup restored`);
            setRestoreId(null);
        } else if (restoreStatus.state === BackupRestoreState.Failure) {
            Notifications.error(t`Backup restore failed`);
            setRestoreId(null);
        }
    }, [restoreId, restoreStatus, t]);

    const handleCreateBackup = async () => {
        if (creating) return;
        setCreating(true);
        try {
            const { data } = await requestManager.createBackupFile({}).response;
            const url = data?.createBackup?.url;
            if (url) {
                const fullUrl = url.startsWith('http')
                    ? url
                    : `${requestManager.getBaseUrl()}${url.startsWith('/') ? '' : '/'}${url}`;
                const a = document.createElement('a');
                a.href = fullUrl;
                a.download = '';
                document.body.appendChild(a);
                a.click();
                a.remove();
            }
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        } finally {
            setCreating(false);
        }
    };

    const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const { data: valData } = await requestManager.validateBackupFile(file).response;
            const missingSources = valData?.validateBackup?.missingSources ?? [];
            const msg = missingSources.length
                ? `${t`Missing sources in backup`}\n${missingSources.map((s) => `${s.name} (${s.id})`).join('\n')}`
                : `${file.name}`;
            await Confirmation.show({
                title: t`Restore from backup file`,
                message: msg,
                actions: { confirm: { title: t`Confirm` } },
            });
            const { data: resData } = await requestManager.restoreBackupFile({ backup: file }).response;
            const id = resData?.restoreBackup?.id;
            if (id) setRestoreId(id);
            Notifications.info(t`Backup restore started`);
        } catch (err) {
            if (err instanceof Error && err.message === 'Cancelled') return;
            Notifications.error(t`Backup restore failed`, getErrorMessage(err));
        }
    };

    return (
        <div className="space-y-6">
            <SectionCard icon={HardDriveDownload} title={t`Manual Backup & Restore`}>
                <button
                    type="button"
                    onClick={handleCreateBackup}
                    disabled={creating}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover disabled:opacity-50"
                >
                    <span>{t`Create & download backup`}</span>
                    <HardDriveDownload
                        className={`h-4 w-4 text-accent ${creating ? 'animate-pulse' : ''}`}
                    />
                </button>
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-fg hover:bg-surface-hover"
                >
                    <div>
                        <div>{t`Restore from backup file`}</div>
                        <div className="text-xs text-muted">{t`Select .tachibk / .proto.gz`}</div>
                    </div>
                    <HardDriveUpload className="h-4 w-4 text-accent" />
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".tachibk,.proto.gz,.gz"
                    onChange={handleBackupFileSelected}
                    className="hidden"
                />
                {restoreStatus && (
                    <div className="px-4 py-3 text-xs text-muted">
                        {restoreStatus.state} ({restoreStatus.mangaProgress}/{restoreStatus.totalManga})
                    </div>
                )}
            </SectionCard>

            {loading && !settings ? (
                <LoadingPlaceholder />
            ) : settings ? (
                <SectionCard icon={RefreshCw} title={t`Auto Backup`}>
                    <TextSettingRow
                        label={t`Backup path`}
                        value={settings.backupPath}
                        onCommit={(val) => updateServerSetting('backupPath', val)}
                    />
                    <NumberSettingRow
                        label={t`Backup interval (hours)`}
                        value={settings.backupInterval}
                        min={0}
                        max={720}
                        onCommit={(val) => updateServerSetting('backupInterval', val)}
                    />
                    <TextSettingRow
                        label={t`Backup time (HH:MM)`}
                        value={settings.backupTime}
                        onCommit={(val) => updateServerSetting('backupTime', val)}
                    />
                    <NumberSettingRow
                        label={t`Backup retention (days)`}
                        value={settings.backupTTL}
                        min={0}
                        max={365}
                        onCommit={(val) => updateServerSetting('backupTTL', val)}
                    />
                    <SwitchRow
                        label={t`Include categories`}
                        checked={settings.autoBackupIncludeCategories}
                        onChange={(val) => updateServerSetting('autoBackupIncludeCategories', val)}
                    />
                    <SwitchRow
                        label={t`Include chapters`}
                        checked={settings.autoBackupIncludeChapters}
                        onChange={(val) => updateServerSetting('autoBackupIncludeChapters', val)}
                    />
                    <SwitchRow
                        label={t`Include history`}
                        checked={settings.autoBackupIncludeHistory}
                        onChange={(val) => updateServerSetting('autoBackupIncludeHistory', val)}
                    />
                    <SwitchRow
                        label={t`Include manga`}
                        checked={settings.autoBackupIncludeManga}
                        onChange={(val) => updateServerSetting('autoBackupIncludeManga', val)}
                    />
                    <SwitchRow
                        label={t`Include tracking`}
                        checked={settings.autoBackupIncludeTracking}
                        onChange={(val) => updateServerSetting('autoBackupIncludeTracking', val)}
                    />
                    <SwitchRow
                        label={t`Include server settings`}
                        checked={settings.autoBackupIncludeServerSettings}
                        onChange={(val) =>
                            updateServerSetting('autoBackupIncludeServerSettings', val)
                        }
                    />
                    <SwitchRow
                        label={t`Include client data`}
                        checked={settings.autoBackupIncludeClientData}
                        onChange={(val) => updateServerSetting('autoBackupIncludeClientData', val)}
                    />
                </SectionCard>
            ) : null}
        </div>
    );
}

export function ServerNetworkPanel() {
    const { t } = useLingui();
    const { settings, loading, updateServerSetting } = useServerSettingsHelper();
    const [clearServerCache] = requestManager.useClearServerCache();

    if (loading && !settings) return <LoadingPlaceholder />;
    if (!settings) return null;

    const handleClearServerCache = async () => {
        try {
            await clearServerCache({
                variables: {
                    input: { cachedPages: true, cachedThumbnails: true, downloadedThumbnails: false },
                },
            });
            Notifications.success(t`Cleared server cache`);
        } catch (err) {
            Notifications.error(t`Failed to update`, getErrorMessage(err));
        }
    };

    return (
        <div className="space-y-6">
            <SectionCard icon={Server} title={t`Network & Auth`}>
                <TextSettingRow
                    label={t`Bind IP`}
                    value={settings.ip}
                    onCommit={(val) => updateServerSetting('ip', val)}
                />
                <NumberSettingRow
                    label={t`Port`}
                    value={settings.port}
                    min={1}
                    max={65535}
                    onCommit={(val) => updateServerSetting('port', val)}
                />
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <span className="text-sm font-medium text-fg">{t`Auth mode`}</span>
                    <select
                        value={settings.authMode}
                        onChange={(e) => updateServerSetting('authMode', e.target.value as AuthMode)}
                        className="rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-base font-medium text-fg sm:text-xs"
                    >
                        <option value={AuthMode.None}>NONE</option>
                        <option value={AuthMode.BasicAuth}>BASIC_AUTH</option>
                        <option value={AuthMode.SimpleLogin}>SIMPLE_LOGIN</option>
                        <option value={AuthMode.UiLogin}>UI_LOGIN</option>
                    </select>
                </div>
                {settings.authMode !== AuthMode.None && (
                    <>
                        <TextSettingRow
                            label={t`Username`}
                            value={settings.authUsername}
                            onCommit={(val) => updateServerSetting('authUsername', val)}
                        />
                        <TextSettingRow
                            label={t`Password`}
                            type="password"
                            value={settings.authPassword}
                            onCommit={(val) => updateServerSetting('authPassword', val)}
                        />
                    </>
                )}
            </SectionCard>

            <SectionCard icon={Shield} title={t`SOCKS Proxy`}>
                <SwitchRow
                    label={t`Enable SOCKS proxy`}
                    checked={settings.socksProxyEnabled}
                    onChange={(val) => updateServerSetting('socksProxyEnabled', val)}
                />
                {settings.socksProxyEnabled && (
                    <>
                        <NumberSettingRow
                            label={t`Proxy version`}
                            value={settings.socksProxyVersion}
                            min={4}
                            max={5}
                            onCommit={(val) => updateServerSetting('socksProxyVersion', val)}
                        />
                        <TextSettingRow
                            label={t`Proxy host`}
                            value={settings.socksProxyHost}
                            onCommit={(val) => updateServerSetting('socksProxyHost', val)}
                        />
                        <TextSettingRow
                            label={t`Proxy port`}
                            value={settings.socksProxyPort}
                            onCommit={(val) => updateServerSetting('socksProxyPort', val)}
                        />
                        <TextSettingRow
                            label={t`Username`}
                            value={settings.socksProxyUsername}
                            onCommit={(val) => updateServerSetting('socksProxyUsername', val)}
                        />
                        <TextSettingRow
                            label={t`Password`}
                            type="password"
                            value={settings.socksProxyPassword}
                            onCommit={(val) => updateServerSetting('socksProxyPassword', val)}
                        />
                    </>
                )}
            </SectionCard>

            <SectionCard icon={CloudCog} title={t`FlareSolverr (Cloudflare)`}>
                <SwitchRow
                    label={t`Enable FlareSolverr`}
                    checked={settings.flareSolverrEnabled}
                    onChange={(val) => updateServerSetting('flareSolverrEnabled', val)}
                />
                {settings.flareSolverrEnabled && (
                    <>
                        <TextSettingRow
                            label={t`FlareSolverr URL`}
                            value={settings.flareSolverrUrl}
                            onCommit={(val) => updateServerSetting('flareSolverrUrl', val)}
                        />
                        <NumberSettingRow
                            label={t`Timeout (seconds)`}
                            value={settings.flareSolverrTimeout}
                            min={5}
                            max={300}
                            onCommit={(val) => updateServerSetting('flareSolverrTimeout', val)}
                        />
                        <SwitchRow
                            label={t`Fallback only`}
                            checked={settings.flareSolverrAsResponseFallback}
                            onChange={(val) =>
                                updateServerSetting('flareSolverrAsResponseFallback', val)
                            }
                        />
                    </>
                )}
            </SectionCard>

            <SectionCard icon={Server} title={t`System & WebUI`}>
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <span className="text-sm font-medium text-fg">{t`WebUI channel`}</span>
                    <select
                        value={settings.webUIChannel}
                        onChange={(e) =>
                            updateServerSetting('webUIChannel', e.target.value as WebUiChannel)
                        }
                        className="rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-base font-medium text-fg sm:text-xs"
                    >
                        <option value={WebUiChannel.Bundled}>BUNDLED</option>
                        <option value={WebUiChannel.Stable}>STABLE</option>
                        <option value={WebUiChannel.Preview}>PREVIEW</option>
                    </select>
                </div>
                <SwitchRow
                    label={t`Debug logs`}
                    checked={settings.debugLogsEnabled}
                    onChange={(val) => updateServerSetting('debugLogsEnabled', val)}
                />
                <SwitchRow
                    label={t`System tray`}
                    checked={settings.systemTrayEnabled}
                    onChange={(val) => updateServerSetting('systemTrayEnabled', val)}
                />
                <button
                    type="button"
                    onClick={handleClearServerCache}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium text-fg hover:bg-surface-hover"
                >
                    <span>{t`Clear server cache`}</span>
                    <Trash2 className="h-4 w-4 text-muted" />
                </button>
            </SectionCard>
        </div>
    );
}
