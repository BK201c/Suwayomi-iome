import type { AppTheme, AppThemes } from '@/features/theme/services/AppThemes.ts';

export enum ThemeMode {
  SYSTEM = 'system',
  DARK = 'dark',
  LIGHT = 'light',
}

export type MetadataThemeSettings = {
  locale: string;
  appTheme: AppThemes;
  themeMode: ThemeMode;
  shouldUsePureBlackMode: boolean;
  customThemes: Record<string, AppTheme>;
  mangaThumbnailBackdrop: boolean;
  mangaDynamicColorSchemes: boolean;
  mangaGridItemWidth: number;
};
