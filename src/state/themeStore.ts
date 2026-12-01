import { create } from 'zustand';
import { AppStorage } from '@/lib/storage/AppStorage.ts';

export type ThemePreset = 'system' | 'indigo' | 'amoled' | 'light';

interface ThemeState {
    preset: ThemePreset;
    gridColumns: 'auto' | 2 | 3 | 4 | 5 | 6;
    showDownloadBadge: boolean;
    showUnreadBadge: boolean;
    thumbnailBackdrop: boolean;
    setPreset: (preset: ThemePreset) => void;
    setGridColumns: (cols: ThemeState['gridColumns']) => void;
    setShowDownloadBadge: (show: boolean) => void;
    setShowUnreadBadge: (show: boolean) => void;
    setThumbnailBackdrop: (enabled: boolean) => void;
}

const STORAGE_KEY = 'iome_theme_settings';

interface PersistedTheme {
    preset: ThemePreset;
    gridColumns: ThemeState['gridColumns'];
    showDownloadBadge: boolean;
    showUnreadBadge: boolean;
    thumbnailBackdrop: boolean;
}

interface LegacyPersistedTheme extends Partial<PersistedTheme> {
    showBadges?: boolean;
}

const DEFAULT_PERSISTED: PersistedTheme = {
    preset: 'indigo',
    gridColumns: 'auto',
    showDownloadBadge: true,
    showUnreadBadge: true,
    thumbnailBackdrop: true,
};

function loadInitial(): PersistedTheme {
    const saved = AppStorage.local.getItemParsed<LegacyPersistedTheme | null>(STORAGE_KEY, null);
    const legacyBadges = saved?.showBadges;
    return {
        preset: saved?.preset ?? DEFAULT_PERSISTED.preset,
        gridColumns: saved?.gridColumns ?? DEFAULT_PERSISTED.gridColumns,
        showDownloadBadge: saved?.showDownloadBadge ?? legacyBadges ?? DEFAULT_PERSISTED.showDownloadBadge,
        showUnreadBadge: saved?.showUnreadBadge ?? legacyBadges ?? DEFAULT_PERSISTED.showUnreadBadge,
        thumbnailBackdrop: saved?.thumbnailBackdrop ?? DEFAULT_PERSISTED.thumbnailBackdrop,
    };
}

function persistTheme(state: PersistedTheme): void {
    AppStorage.local.setItem(STORAGE_KEY, {
        preset: state.preset,
        gridColumns: state.gridColumns,
        showDownloadBadge: state.showDownloadBadge,
        showUnreadBadge: state.showUnreadBadge,
        thumbnailBackdrop: state.thumbnailBackdrop,
    });
}

export function applyThemeToDocument(preset: ThemePreset): 'indigo' | 'amoled' | 'light' {
    const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved: 'indigo' | 'amoled' | 'light' =
        preset === 'system' ? (prefersDark ? 'indigo' : 'light') : preset;

    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved !== 'light');

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
        metaThemeColor.setAttribute(
            'content',
            resolved === 'amoled' ? '#000000' : resolved === 'light' ? '#f6f7fb' : '#0b0d1a',
        );
    }

    return resolved;
}

const initial = loadInitial();

export const useThemeStore = create<ThemeState>((set, get) => ({
    ...initial,
    setPreset: (preset) => {
        persistTheme({ ...get(), preset });
        applyThemeToDocument(preset);
        set({ preset });
    },
    setGridColumns: (gridColumns) => {
        persistTheme({ ...get(), gridColumns });
        set({ gridColumns });
    },
    setShowDownloadBadge: (showDownloadBadge) => {
        persistTheme({ ...get(), showDownloadBadge });
        set({ showDownloadBadge });
    },
    setShowUnreadBadge: (showUnreadBadge) => {
        persistTheme({ ...get(), showUnreadBadge });
        set({ showUnreadBadge });
    },
    setThumbnailBackdrop: (thumbnailBackdrop) => {
        persistTheme({ ...get(), thumbnailBackdrop });
        set({ thumbnailBackdrop });
    },
}));

export function initThemeSync(): () => void {
    applyThemeToDocument(useThemeStore.getState().preset);
    if (typeof window === 'undefined' || !('matchMedia' in window)) return () => {};
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
        if (useThemeStore.getState().preset === 'system') {
            applyThemeToDocument('system');
        }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
}
