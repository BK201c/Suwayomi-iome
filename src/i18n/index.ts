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
    Home: '首页',
    Library: '书库',
    Updates: '更新',
    History: '历史',
    Browse: '浏览',
    Downloads: '下载',
    Download: '下载',
    Done: '完成',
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
    'Select all': '全选',
    'Deselect all': '取消全选',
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
    'UI Login': 'UI 登录',
    'Simple Login': '简单登录',
    'Basic Auth': 'Basic 验证',
    'No Auth': '无验证',
    Detected: '已检测',
    'Verify and connect directly without credentials.': '无需账号密码，直接尝试连接服务器。',
    'Connect without auth': '无验证连接',
    'Remember password': '记住密码',
    'Auto login': '自动登录',
    'Show password': '显示密码',
    'Hide password': '隐藏密码',
    // Home
    'Continue reading': '继续阅读',
    Details: '详情',
    'Ready to read': '开始阅读',
    'Pick a series from your favorites or browse sources to start reading.': '从收藏中挑选一部漫画，或前往浏览图源开始阅读。',
    'Recently read': '最近阅读',
    Favorites: '收藏',
    'Recently updated': '最近更新',
    '{count, plural, one {1 chapter updated} other {# chapters updated}}': '更新 {count} 话',
    'See all': '查看全部',
    'Sources & Extensions': '图源与扩展',
    'Download queue': '下载队列',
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
    '{count, plural, one {Added 1 chapter to download queue} other {Added # chapters to download queue}}':
        '已将 {count} 个章节加入下载队列',
    '{count, plural, one {Delete downloaded files for 1 chapter?} other {Delete downloaded files for # chapters?}}':
        '确定删除 {count} 个章节的已下载文件吗？',
    '{count, plural, one {Deleted 1 downloaded chapter} other {Deleted # downloaded chapters}}':
        '已删除 {count} 个已下载章节',
    '{count, plural, one {You are about to download one chapter} other {You are about to download # chapters.\nSuwayomi is not a mass downloader and too many downloads can get you banned from sources and/or cause performance issues.}}':
        '即将下载 {count} 个章节。\nSuwayomi 并非批量下载工具，过多并发下载可能导致被图源封禁或影响性能。',
    // Reader
    'Loading pages...': '正在加载漫画页面...',
    'Loading chapter...': '正在加载章节...',
    'Failed to load chapter pages.': '章节页面加载失败。',
    'Reader Settings': '阅读器设置',
    'Reading mode': '阅读模式',
    'Single Page (LTR)': '单页（从左到右）',
    'Single Page (RTL)': '单页（从右到左）',
    'Single Page (Vertical)': '单页（垂直）',
    'Continuous Horizontal (LTR)': '连续水平（从左到右）',
    'Continuous Horizontal (RTL)': '连续水平（从右到左）',
    'Long strip': '条漫',
    'Long strip with gaps': '连续垂直',
    'Page background': '页面背景',
    Black: '纯黑',
    Gray: '深灰',
    Theme: '跟随主题',
    White: '纯白',
    'Image sizing': '画面缩放',
    'Fit width': '适应宽度',
    'Original width': '原始宽度',
    'Previous Chapter': '上一章',
    'Next Chapter': '下一章',
    'End of': '已读完',
    'Chapter completed': '本话已读完',
    'For this series': '当前作品',
    Pager: '翻页阅读',
    'Tap zones': '点击区域',
    'Tap invert': '反转点击方向',
    'L-shaped': 'L 形',
    Kindlish: 'Kindle 风格',
    Edge: '边缘',
    'Right and left': '左右分栏',
    Disabled: '禁用',
    None: '无',
    Horizontal: '水平',
    Vertical: '垂直',
    Both: '双向',
    'Side padding': '两侧留白',
    'Scale type': '缩放模式',
    Stretch: '拉伸填充',
    'Smart fit': '智能适应',
    'Ratio 4:3': '4:3 宽度',
    'Ratio 3:2': '3:2 宽度',
    'Ratio 16:9': '16:9 宽度',
    'Ratio 20:9': '20:9 宽度',
    'Max width limit': '最大宽度限制',
    'Full width': '全宽',
    'Page layout': '页面布局',
    'Single page layout': '单页',
    'Double pages': '双页',
    'Center margin': '双页中缝',
    'Wide page': '宽页',
    'Double & wide': '双页与宽页',
    'Smaller tap zones': '缩小翻页点击区',
    'Crop borders': '裁剪白边',
    'Split wide pages': '拆分宽页',
    'Invert split order': '反转拆分顺序',
    'Rotate wide pages': '旋转宽页',
    'Invert rotation': '反向旋转',
    'Animate page transitions': '翻页动画',
    'Invert double pages': '反转双页顺序',
    'Offset double pages': '错开双页（封面单独成页）',
    'True dual-page spread': '真实双页跨页',
    'Double-tap to zoom': '双击缩放',
    'Pinch to zoom': '双指缩放',
    'Disable zoom in': '禁止放大',
    'Disable zoom out': '禁止缩小',
    'Navigate to pan': '先平移再翻页',
    'Smooth auto-scroll': '平滑自动滚动',
    'Scroll amount': '按键/点击滚动幅度',
    Tiny: '10%',
    Small: '25%',
    Medium: '75%',
    Large: '95%',
    'Auto-scroll': '自动滚动',
    'Auto-advance': '自动翻页',
    'Auto-scroll interval': '自动滚动速度',
    'Auto-advance interval': '自动翻页间隔',
    'Show page number': '显示页码',
    'Force horizontal seekbar': '强制使用底部横向进度条',
    'Landscape vertical seekbar': '横屏手机保留侧边进度条',
    'Left-handed seekbar': '左手侧边进度条',
    'Ignore safe area': '忽略安全区（延伸至刘海）',
    'Keep screen on': '保持屏幕常亮',
    'Show actions on long tap': '长按页面显示操作菜单',
    'Always show chapter transition': '始终显示章节过渡卡片',
    'Show menu on open': '打开阅读器时显示控制栏',
    'Flash on page change': '切页防残影闪烁',
    'Flash duration': '闪烁时长',
    'Flash interval': '闪烁间隔页数',
    'Flash color': '闪烁颜色',
    'White then black': '先白后黑',
    'Auto webtoon mode': '自动识别条漫模式',
    'Always show tap zone hints': '始终显示点击区域提示',
    'Swipe to change chapter': '边界滑动切换章节',
    'Custom brightness': '自定义画面亮度',
    'Custom color filter': '自定义色彩滤镜',
    Red: '红',
    Green: '绿',
    Blue: '蓝',
    Alpha: '透明度',
    'Blend mode': '混合模式',
    Grayscale: '灰度模式',
    'Inverted colors': '反色模式',
    'Chapter list': '章节列表',
    'Retry failed pages': '重试失败页面',
    'Open in browser': '在浏览器中打开',
    'Share link': '分享链接',
    'Page actions': '页面操作',
    'Copy image': '复制图片',
    'Save image': '保存图片',
    'Share image': '分享图片',
    'Open image': '在新标签页打开图片',
    'First page': '第一页',
    'Second page': '第二页',
    'Combined spread': '拼接双页',
    'Missing chapters': '缺失章节提示',
    'Missing chapters warning': '当前章节与目标章节之间相差 {count} 个连续章节编号。确定继续跳转吗？',
    'Missing {count} chapter(s)': '中间缺少 {count} 个章节',
    'Tap next': '下一页',
    'Tap previous': '上一页',
    'Tap menu': '呼出菜单',
    'Bookmark updated': '已更新书签',
    'Image copied': '已复制图片到剪贴板',
    'Image copy failed': '复制图片失败',
    'Image saved': '已触发下载图片',
    Continue: '继续',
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
    'Interface Style': '界面风格',
    'Liquid Glass': '液态玻璃 (Liquid Glass)',
    'Floating glass dock & specular refraction': '悬浮玻璃胶囊与镜面折射光影',
    'Classic Frosted': '经典磨砂',
    'Docked translucent navigation bars': '贴边半透明磨砂导航栏',
    'Minimal Solid': '纯净实色',
    'Crisp opaque surfaces with zero blur': '无模糊高对比度纯实底表面',
    'Indigo Night': '深邃靛夜',
    'AMOLED Black': 'AMOLED 纯黑',
    Light: '浅色模式',
    'System Auto': '跟随系统',
    'Blurred cover hero': '详情页封面模糊背景',
    'Ambient artwork backdrop on manga pages': '在漫画详情页顶部展示模糊封面氛围图',
    'Download badge': '显示下载角标',
    'Show downloaded chapter count on library covers': '在书库封面上显示已下载章节数角标',
    'Unread badge': '显示未读角标',
    'Show unread chapter count on library covers': '在书库封面上显示未读章节数角标',
    'Library grid density': '书库网格列数',
    'Columns per row': '每行显示的封面数量',
    Language: '界面语言',
    'Clear cache & force reload': '清理本地缓存并强制刷新',
    'Clearing cache...': '正在清理本地缓存并刷新...',
    // Server & More Management
    'App & Appearance': '应用与外观',
    'Appearance & Display': '外观与显示',
    'All sources': '跨图源检索',
    'Maintenance & Cache': '维护与清理',
    'About & Updates': '关于与更新',
    'Server Management': '服务器管理',
    'Server Actions': '服务端快捷操作',
    'Update entire library': '更新全部书库',
    'Clear download queue': '清空下载队列',
    'Cleared download queue': '已清空下载队列',
    'Clear server cache': '清理服务端缓存',
    'Cleared server cache': '已清理服务端缓存',
    'Server & Network': '服务器与网络',
    'Library & Categories': '书库与分类',
    'Downloads & Extensions': '下载与扩展',
    'Backup & Restore': '备份与恢复',
    'Appearance & Local': '外观与本地',
    'New category name': '新分类名称',
    'Add category': '添加分类',
    'Delete category': '删除分类',
    'Default category': '默认分类',
    'Include in update': '包含在全局更新中',
    'Include in download': '包含在自动下载中',
    'Library Auto-Update': '书库自动更新',
    'Global update interval (hours)': '全局更新间隔（小时，0为关闭）',
    'Update manga metadata': '更新时刷新漫画详情',
    'Skip unread chapters': '跳过未读章节',
    'Skip unstarted manga': '跳过未开始阅读的作品',
    'Skip completed manga': '跳过已完结作品',
    'Download Settings': '下载设置',
    'Downloads path': '下载目录路径',
    'Save as CBZ': '打包保存为 CBZ',
    'Auto download new chapters': '新章节自动下载',
    'Exclude unread entries': '忽略含未读章节的作品',
    'Auto download limit': '自动下载数量上限（0不限）',
    'Ignore re-uploads': '忽略重新上传的章节',
    'Sources & Extension Repos': '图源与扩展仓库',
    'Max parallel sources': '并发图源数',
    'Local source path': '本地图源目录',
    'Extension repositories': '扩展仓库',
    'Repository URL': '仓库地址（index.min.json）',
    'Add repository': '添加仓库',
    'No repositories added': '暂未添加扩展仓库',
    'Manual Backup & Restore': '手动备份与恢复',
    'Create & download backup': '生成并下载备份',
    'Restore from backup file': '从备份文件恢复',
    'Select .tachibk / .proto.gz': '选择 .tachibk / .proto.gz 文件',
    'Backup restore started': '已开始恢复备份',
    'Backup restored': '备份恢复完成',
    'Backup restore failed': '备份恢复失败',
    'Missing sources in backup': '备份中缺少以下图源：',
    'Auto Backup': '自动备份',
    'Backup path': '备份目录路径',
    'Backup interval (hours)': '自动备份间隔（小时，0为关闭）',
    'Backup time (HH:MM)': '备份时间（HH:MM）',
    'Backup retention (days)': '备份保留天数（TTL）',
    'Include categories': '包含分类',
    'Include chapters': '包含章节',
    'Include history': '包含阅读历史',
    'Include manga': '包含漫画',
    'Include tracking': '包含进度追踪',
    'Include server settings': '包含服务器设置',
    'Include client data': '包含客户端数据',
    'Network & Auth': '网络与认证',
    'Bind IP': '监听 IP',
    'Port': '监听端口',
    'Auth mode': '认证模式',
    'SOCKS Proxy': 'SOCKS 代理',
    'Enable SOCKS proxy': '启用 SOCKS 代理',
    'Proxy version': '代理版本',
    'Proxy host': '代理主机',
    'Proxy port': '代理端口',
    'FlareSolverr (Cloudflare)': 'FlareSolverr 过盾服务',
    'Enable FlareSolverr': '启用 FlareSolverr',
    'FlareSolverr URL': 'FlareSolverr 地址',
    'Timeout (seconds)': '超时时间（秒）',
    'Fallback only': '仅在请求失败时兜底使用',
    'System & WebUI': '系统与 WebUI',
    'Debug logs': '开启调试日志',
    'System tray': '启用系统托盘',
    'WebUI channel': 'WebUI 更新通道',
    'Check WebUI update': '检查 WebUI 更新',
    'Check Server update': '检查服务端更新',
    'Update WebUI': '立即更新 WebUI',
    'Up to date': '已是最新版本',
    'Update available': '发现新版本',
    'WebUI Update': 'WebUI 更新',
    'Check for updates': '检查更新',
    'Checking...': '检查中...',
    'Download & update': '立即下载更新',
    'Downloading & updating...': '正在下载更新...',
    'Reload page': '刷新页面应用更新',
    'Local version': '当前版本',
    'Remote version': '远程版本',
    'WebUI is already up to date': 'WebUI 已是最新版本',
    'New WebUI version available': '发现 WebUI 新版本',
    'WebUI updated successfully': 'WebUI 更新完成，请刷新页面',
    'Container self-update unavailable': '当前部署模式未启用容器在线自更新',
    'Update already in progress': '后台正在执行更新，请稍后再试',
    'Settings saved': '设置已保存',
    Platform: '运行平台',
    WebUI: 'WebUI 版本',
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
