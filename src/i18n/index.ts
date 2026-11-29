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
    // Navigation & Common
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
    Auto: '自动',
    Cancel: '取消',
    Confirm: '确认',
    Ok: '确定',
    Close: '关闭',
    Back: '返回',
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
    Select: '选择',
    'Load more': '加载更多',
    'Loading...': '加载中...',
    Today: '今天',
    Yesterday: '昨天',
    Multi: '多语言',
    Other: '其他',
    Pinned: '已置顶',
    'Last used': '最近使用',
    'Are you sure?': '确认操作？',
    // Auth & Login
    'Sign in to continue': '登录以继续使用',
    'Unable to reach server': '无法连接到服务器',
    Username: '用户名',
    Password: '密码',
    'Sign in': '登录',
    'Sign out': '退出登录',
    'Login failed': '登录失败',
    'Connecting to Suwayomi server...': '正在连接 Suwayomi 服务器...',
    // Library
    'Loading library...': '正在加载书库...',
    'No matching manga': '没有匹配的漫画',
    'Your library is empty': '书库为空',
    'Try clearing the search query or filters.': '请尝试清空搜索词或筛选条件。',
    'Add manga from Browse to start building your collection.': '前往“浏览”添加漫画即可开始收集。',
    'Updating library': '正在更新书库',
    'Library update started': '已开始更新书库',
    selected: '已选择',
    Unread: '未读',
    Downloaded: '已下载',
    Bookmarked: '已加书签',
    Only: '仅显示',
    Excluded: '已排除',
    Ascending: '升序',
    Descending: '降序',
    Title: '标题',
    'Unread count': '未读数',
    'Latest chapter': '最新章节',
    'Date added': '添加时间',
    'Grid columns': '网格列数',
    columns: '列',
    // Manga Details
    'Loading manga...': '正在加载漫画详情...',
    'Loading chapters...': '正在加载章节列表...',
    'Manga not found.': '未找到该漫画。',
    'Go back': '返回上一页',
    'In Library': '已在书库',
    'Add to Library': '加入书库',
    Categories: '分类',
    'Select categories': '选择分类',
    'No categories available': '暂无可用分类',
    'Updated categories': '已更新分类',
    'Mark all read': '全部标为已读',
    'Marked all chapters read': '已将全部章节标为已读',
    'Updated manga info & chapters': '已刷新漫画信息与章节',
    'Added to download queue': '已加入下载队列',
    'Read more': '展开简介',
    'Show less': '收起',
    Chapters: '章节',
    Source: '来源顺序',
    'Chapter #': '章节号',
    'Upload date': '上传日期',
    Page: '第',
    pageUnit: '页',
    'Open source URL': '在原站打开',
    'Bookmark chapter': '章节书签',
    'Toggle read': '切换已读状态',
    'Delete download': '删除已下载',
    'Download chapter': '下载章节',
    // Reader
    'Loading pages...': '正在加载漫画页面...',
    'Loading chapter...': '正在加载章节...',
    'Failed to load chapter pages.': '章节页面加载失败。',
    'Reader Settings': '阅读器设置',
    'Reading mode': '阅读模式',
    'Single Page (LTR)': '单页（从左到右）',
    'Single Page (RTL)': '单页（从右到左）',
    'Page background': '页面背景',
    Black: '纯黑',
    Theme: '跟随主题',
    White: '纯白',
    'Image sizing': '画面缩放',
    'Fit width': '适应宽度',
    'Original width': '原始宽度',
    'Previous Chapter': '上一章',
    'Next Chapter': '下一章',
    'End of': '已读完',
    // Browse & Sources & Search
    'Loading sources...': '正在加载图源...',
    'Loading extensions...': '正在加载扩展...',
    'No sources available': '暂无可用图源',
    'Install an extension in the Extensions tab first.': '请先在“扩展”标签页安装扩展插件。',
    'Extension repository updated': '已刷新扩展仓库',
    'Filter sources...': '筛选图源...',
    'Filter extensions...': '筛选扩展...',
    'Latest supported': '支持最新更新',
    Popular: '热门',
    Latest: '最新',
    'Fetching source entries...': '正在获取图源目录...',
    'No results returned from source.': '该图源未返回结果。',
    'Search this source...': '搜索当前图源...',
    'Searching across installed sources...': '正在检索已安装图源...',
    'Enter a title to search across installed sources.': '输入关键词即可跨图源全局搜索。',
    'Show more': '展开更多',
    // Updates / History / Downloads / More / Settings
    'Loading updates...': '正在加载最近更新...',
    'No recent chapter updates.': '暂无最近更新章节。',
    'Loading reading history...': '正在加载阅读历史...',
    'No reading history yet.': '暂无阅读历史记录。',
    'Loading download queue...': '正在加载下载队列...',
    'Download queue is empty.': '当前下载队列为空。',
    Pause: '暂停',
    'Server Info': '服务器信息',
    Server: '服务端',
    Version: '版本',
    Appearance: '外观主题',
    'Indigo Night': '深邃靛夜',
    'AMOLED Black': 'AMOLED 纯黑',
    Light: '浅色模式',
    'System Auto': '跟随系统',
    'Blurred cover hero': '详情页封面模糊背景',
    'Ambient artwork backdrop on manga pages': '在漫画详情页顶部展示模糊封面氛围图',
    'Unread & download badges': '未读与下载角标',
    'Show pill counters on library covers': '在书库封面上显示未读数与下载数角标',
    'Library grid density': '书库网格列数',
    'Columns per row': '每行显示的封面数量',
    Language: '界面语言',
    'Clear local Apollo cache': '清理本地 Apollo 缓存',
    'Cleared GraphQL cache': '已清理本地缓存',
    // Status & Types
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
    // Reader constants
    'Single page': '单页',
    'Double page': '双页',
    'Continuous vertical': '连续垂直',
    'Continuous horizontal': '连续水平',
    Webtoon: '条漫',
    'Left to right': '从左到右',
    'Right to left': '从右到左',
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
    'Failed to update': '更新失败',
    'Today at {timeString}': '今天 {timeString}',
    'Yesterday at {timeString}': '昨天 {timeString}',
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
