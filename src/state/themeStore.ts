import { create } from 'zustand';
import { AppStorage } from '@/lib/storage/AppStorage.ts';

export type ThemePreset = 'system' | 'indigo' | 'amoled' | 'light';
export type ThemeUiStyle = 'liquid-glass' | 'classic' | 'solid';

interface ThemeState {
    preset: ThemePreset;
    uiStyle: ThemeUiStyle;
    gridColumns: 'auto' | 2 | 3 | 4 | 5 | 6;
    showDownloadBadge: boolean;
    showUnreadBadge: boolean;
    thumbnailBackdrop: boolean;
    setPreset: (preset: ThemePreset) => void;
    setUiStyle: (uiStyle: ThemeUiStyle) => void;
    setGridColumns: (cols: ThemeState['gridColumns']) => void;
    setShowDownloadBadge: (show: boolean) => void;
    setShowUnreadBadge: (show: boolean) => void;
    setThumbnailBackdrop: (enabled: boolean) => void;
}

const STORAGE_KEY = 'iome_theme_settings';

interface PersistedTheme {
    preset: ThemePreset;
    uiStyle: ThemeUiStyle;
    gridColumns: ThemeState['gridColumns'];
    showDownloadBadge: boolean;
    showUnreadBadge: boolean;
    thumbnailBackdrop: boolean;
}

interface LegacyPersistedTheme extends Partial<PersistedTheme> {
    showBadges?: boolean;
}

const VALID_UI_STYLES: ThemeUiStyle[] = ['liquid-glass', 'classic', 'solid'];

const DEFAULT_PERSISTED: PersistedTheme = {
    preset: 'indigo',
    uiStyle: 'liquid-glass',
    gridColumns: 'auto',
    showDownloadBadge: true,
    showUnreadBadge: true,
    thumbnailBackdrop: true,
};

function loadInitial(): PersistedTheme {
    const saved = AppStorage.local.getItemParsed<LegacyPersistedTheme | null>(STORAGE_KEY, null);
    const legacyBadges = saved?.showBadges;
    const savedStyle = saved?.uiStyle;
    return {
        preset: saved?.preset ?? DEFAULT_PERSISTED.preset,
        uiStyle:
            savedStyle && VALID_UI_STYLES.includes(savedStyle)
                ? savedStyle
                : DEFAULT_PERSISTED.uiStyle,
        gridColumns: saved?.gridColumns ?? DEFAULT_PERSISTED.gridColumns,
        showDownloadBadge: saved?.showDownloadBadge ?? legacyBadges ?? DEFAULT_PERSISTED.showDownloadBadge,
        showUnreadBadge: saved?.showUnreadBadge ?? legacyBadges ?? DEFAULT_PERSISTED.showUnreadBadge,
        thumbnailBackdrop: saved?.thumbnailBackdrop ?? DEFAULT_PERSISTED.thumbnailBackdrop,
    };
}

function persistTheme(state: PersistedTheme): void {
    AppStorage.local.setItem(STORAGE_KEY, {
        preset: state.preset,
        uiStyle: state.uiStyle,
        gridColumns: state.gridColumns,
        showDownloadBadge: state.showDownloadBadge,
        showUnreadBadge: state.showUnreadBadge,
        thumbnailBackdrop: state.thumbnailBackdrop,
    });
}

export function applyUiStyleToDocument(uiStyle: ThemeUiStyle): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.style = uiStyle;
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
    setUiStyle: (uiStyle) => {
        persistTheme({ ...get(), uiStyle });
        applyUiStyleToDocument(uiStyle);
        set({ uiStyle });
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
    const state = useThemeStore.getState();
    applyThemeToDocument(state.preset);
    applyUiStyleToDocument(state.uiStyle);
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
