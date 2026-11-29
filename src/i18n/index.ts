import { create } from 'zustand';
import { AppStorage } from '@/lib/storage/AppStorage.ts';

export type LocaleCode = 'zh-Hans' | 'en';

export const i18nResources = ['zh-Hans', 'en'] as const;
export type I18nResourceCode = (typeof i18nResources)[number];

export interface MessageDescriptor {
    id?: string;
    message?: string;
    comment?: string;
    values?: Record<string, unknown>;
}

const ZH_MESSAGES: Record<string, string> = {
    // Common
    Library: '书库',
    Updates: '更新',
    History: '历史',
    Browse: '浏览',
    Downloads: '下载',
    More: '更多',
    Settings: '设置',
    Sources: '图源',
    Extensions: '扩展',
    Migrate: '迁移',
    Search: '搜索',
    'Global search': '全局搜索',
    Filter: '筛选',
    Sort: '排序',
    Display: '显示',
    All: '全部',
    Default: '默认',
    Cancel: '取消',
    Confirm: '确认',
    Ok: '确定',
    Close: '关闭',
    Reset: '重置',
    Save: '保存',
    Apply: '应用',
    Delete: '删除',
    Edit: '编辑',
    Add: '添加',
    Remove: '移除',
    Install: '安装',
    Uninstall: '卸载',
    Update: '更新',
    Updating: '更新中',
    Installing: '安装中',
    Uninstalling: '卸载中',
    Refresh: '刷新',
    Retry: '重试',
    Resume: '继续阅读',
    Start: '开始阅读',
    Today: '今天',
    Yesterday: '昨天',
    Multi: '多语言',
    Other: '其他',
    Pinned: '已置顶',
    'Last used': '最近使用',
    'Are you sure?': '确认操作？',
    // Status & Manga
    Cancelled: '已取消',
    Completed: '已完结',
    Licensed: '正版授权',
    Ongoing: '连载中',
    Hiatus: '休刊中',
    'Publishing finished': '连载已结束',
    Unknown: '未知',
    Manga: '漫画',
    Novel: '小说',
    Oneshot: '短篇',
    Doujinshi: '同人志',
    Manhwa: '韩漫',
    Manhua: '国漫',
    OEL: '英文原创',
    Finished: '已完成',
    Releasing: '连载中',
    'Not yet released': '未发布',
    'Currently publishing': '连载中',
    'Not yet published': '未出版',
    // Reader
    'Single page': '单页',
    'Double page': '双页',
    'Continuous vertical': '连续垂直',
    'Continuous horizontal': '连续水平',
    Webtoon: '条漫',
    'Left to right': '从左到右',
    'Right to left': '从右到左',
    'Fit width': '适应宽度',
    'Fit height': '适应高度',
    'Fit screen': '适应屏幕',
    'Original size': '原始大小',
    Layout: '布局',
    General: '常规',
    'Custom filter': '画面滤镜',
    Behaviour: '交互行为',
    Keybinds: '快捷键',
    Multiply: '正片叠底',
    Screen: '滤色',
    Overlay: '叠加',
    Darken: '变暗',
    Lighten: '变亮',
    // Chapters sort
    'By source': '按图源顺序',
    'By chapter number': '按章节号',
    'By upload date': '按上传时间',
    'By date fetched': '按获取时间',
    // Feedback
    'Copied to clipboard': '已复制到剪贴板',
    'Could not copy to clipboard': '复制失败',
    'Added manga to library!': '已添加到书库',
    'Could not add manga to library!': '添加到书库失败',
    'Failed to save changes': '保存修改失败',
};

interface I18nStore {
    locale: LocaleCode;
    setLocale: (locale: LocaleCode) => void;
}

const detectDefaultLocale = (): LocaleCode => {
    const saved = AppStorage.local.getItemParsed<string | null>('iome_locale', null);
    if (saved === 'en' || saved === 'zh-Hans') return saved;
    return navigator.language.toLowerCase().startsWith('zh') ? 'zh-Hans' : 'en';
};

export const useI18nStore = create<I18nStore>((set) => ({
    locale: detectDefaultLocale(),
    setLocale: (locale) => {
        AppStorage.local.setItem('iome_locale', locale);
        set({ locale });
    },
}));

function formatIcuSimple(text: string, values?: Record<string, unknown>): string {
    if (!values) return text;
    // Handle basic `{var, plural, one {...} other {...}}`
    let result = text.replace(
        /\{(\w+),\s*plural,\s*(?:=\d+\s*\{[^}]*\}\s*)*one\s*\{([^}]*)\}\s*other\s*\{([^}]*)\}\s*\}/g,
        (_match, key: string, one: string, other: string) => {
            const count = Number(values[key] ?? 0);
            const chosen = count === 1 ? one : other;
            return chosen.replaceAll('#', String(count));
        },
    );
    for (const [k, v] of Object.entries(values)) {
        result = result.replaceAll(`{${k}}`, String(v ?? ''));
    }
    return result;
}

export function translateDescriptor(
    descriptor: MessageDescriptor | string,
    locale: LocaleCode = useI18nStore.getState().locale,
    values?: Record<string, unknown>,
): string {
    const raw =
        typeof descriptor === 'string'
            ? descriptor
            : (descriptor.message ?? descriptor.id ?? '');
    const mergedValues =
        typeof descriptor === 'string'
            ? values
            : { ...descriptor.values, ...values };
    const translated = locale === 'zh-Hans' && ZH_MESSAGES[raw] ? ZH_MESSAGES[raw] : raw;
    return formatIcuSimple(translated, mergedValues);
}

export function msg(strings: TemplateStringsArray, ...values: unknown[]): MessageDescriptor;
export function msg(descriptor: MessageDescriptor): MessageDescriptor;
export function msg(
    first: TemplateStringsArray | MessageDescriptor,
    ...values: unknown[]
): MessageDescriptor {
    if (Array.isArray(first) && 'raw' in first) {
        const message = (first as TemplateStringsArray).reduce(
            (acc, part, idx) => acc + part + (idx < values.length ? String(values[idx]) : ''),
            '',
        );
        return { id: message, message };
    }
    return first as MessageDescriptor;
}

export const rawT = (
    strings: TemplateStringsArray,
    ...values: unknown[]
): string => {
    const message = strings.reduce(
        (acc, part, idx) => acc + part + (idx < values.length ? String(values[idx]) : ''),
        '',
    );
    return translateDescriptor(message);
};

export function t(strings: TemplateStringsArray, ...values: unknown[]): string;
export function t(descriptor: MessageDescriptor | string, values?: Record<string, unknown>): string;
export function t(
    first: TemplateStringsArray | MessageDescriptor | string,
    ...rest: unknown[]
): string {
    if (Array.isArray(first) && 'raw' in first) {
        return rawT(first as TemplateStringsArray, ...rest);
    }
    return translateDescriptor(
        first as MessageDescriptor | string,
        undefined,
        rest[0] as Record<string, unknown> | undefined,
    );
}

export const i18n = {
    get locale() {
        return useI18nStore.getState().locale;
    },
    t: (descriptor: MessageDescriptor | string, values?: Record<string, unknown>) =>
        translateDescriptor(descriptor, undefined, values),
    _: (descriptor: MessageDescriptor | string, values?: Record<string, unknown>) =>
        translateDescriptor(descriptor, undefined, values),
    loadAndActivate: async ({ locale }: { locale: LocaleCode }) => {
        useI18nStore.getState().setLocale(locale);
    },
};

export const useLingui = () => {
    const locale = useI18nStore((s) => s.locale);
    return {
        locale,
        t,
        i18n,
    };
};
