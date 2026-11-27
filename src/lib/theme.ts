// 浅色 / 深色 / 跟随系统。默认跟随系统，用户手动选过的存在 localStorage。
// index.html 里有一段内联脚本在首屏渲染前做同样的事（避免先白后黑闪一下），改这里的键名时要一起改。

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'flutter-state-radar-theme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'
const PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system']

/** 存储里的值不认识（没存过、被改坏）时按跟随系统处理。 */
export function parseThemePreference(value: unknown): ThemePreference {
  return PREFERENCES.includes(value as ThemePreference) ? (value as ThemePreference) : 'system'
}

export function resolveTheme(preference: ThemePreference, isSystemDark: boolean): ResolvedTheme {
  if (preference === 'system') {
    return isSystemDark ? 'dark' : 'light'
  }
  return preference
}

/** 切换 <html> 上的 dark class（shadcn 的深色变量挂在 .dark 下），同时告诉浏览器原生控件用哪套配色。 */
export function applyTheme(root: HTMLElement, theme: ResolvedTheme): void {
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

/** localStorage 在隐私模式等情况下可能抛错，读写失败时退回默认值、不影响页面。 */
export function readStoredPreference(storage: Pick<Storage, 'getItem'>): ThemePreference {
  try {
    return parseThemePreference(storage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'system'
  }
}

export function storePreference(storage: Pick<Storage, 'setItem' | 'removeItem'>, preference: ThemePreference): void {
  try {
    if (preference === 'system') {
      storage.removeItem(THEME_STORAGE_KEY)
    } else {
      storage.setItem(THEME_STORAGE_KEY, preference)
    }
  } catch {
    // 存不下就只在本次会话生效
  }
}
