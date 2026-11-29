import { create } from 'zustand';
import { AppStorage } from '@/lib/storage/AppStorage.ts';

export type ThemePreset = 'system' | 'indigo' | 'amoled' | 'light';

interface ThemeState {
    preset: ThemePreset;
    gridColumns: 'auto' | 2 | 3 | 4 | 5 | 6;
    showBadges: boolean;
    thumbnailBackdrop: boolean;
    setPreset: (preset: ThemePreset) => void;
    setGridColumns: (cols: ThemeState['gridColumns']) => void;
    setShowBadges: (show: boolean) => void;
    setThumbnailBackdrop: (enabled: boolean) => void;
}

const STORAGE_KEY = 'iome_theme_settings';

interface PersistedTheme {
    preset: ThemePreset;
    gridColumns: ThemeState['gridColumns'];
    showBadges: boolean;
    thumbnailBackdrop: boolean;
}

const DEFAULT_PERSISTED: PersistedTheme = {
    preset: 'indigo',
    gridColumns: 'auto',
    showBadges: true,
    thumbnailBackdrop: true,
};

function loadInitial(): PersistedTheme {
    const saved = AppStorage.local.getItemParsed<Partial<PersistedTheme> | null>(STORAGE_KEY, null);
    return {
        ...DEFAULT_PERSISTED,
        ...saved,
    };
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
        const next = { ...get(), preset };
        AppStorage.local.setItem(STORAGE_KEY, {
            preset: next.preset,
            gridColumns: next.gridColumns,
            showBadges: next.showBadges,
            thumbnailBackdrop: next.thumbnailBackdrop,
        });
        applyThemeToDocument(preset);
        set({ preset });
    },
    setGridColumns: (gridColumns) => {
        const next = { ...get(), gridColumns };
        AppStorage.local.setItem(STORAGE_KEY, {
            preset: next.preset,
            gridColumns: next.gridColumns,
            showBadges: next.showBadges,
            thumbnailBackdrop: next.thumbnailBackdrop,
        });
        set({ gridColumns });
    },
    setShowBadges: (showBadges) => {
        const next = { ...get(), showBadges };
        AppStorage.local.setItem(STORAGE_KEY, {
            preset: next.preset,
            gridColumns: next.gridColumns,
            showBadges: next.showBadges,
            thumbnailBackdrop: next.thumbnailBackdrop,
        });
        set({ showBadges });
    },
    setThumbnailBackdrop: (thumbnailBackdrop) => {
        const next = { ...get(), thumbnailBackdrop };
        AppStorage.local.setItem(STORAGE_KEY, {
            preset: next.preset,
            gridColumns: next.gridColumns,
            showBadges: next.showBadges,
            thumbnailBackdrop: next.thumbnailBackdrop,
        });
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
