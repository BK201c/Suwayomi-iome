export enum AppThemes {
    DEFAULT = 'default',
    INDIGO_NIGHT = 'indigo',
    AMOLED = 'amoled',
    LIGHT = 'light',
}

export interface AppTheme {
    id: string;
    customName: string;
    light?: Record<string, unknown>;
    dark?: Record<string, unknown>;
}
