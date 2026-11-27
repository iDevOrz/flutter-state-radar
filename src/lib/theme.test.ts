import { describe, expect, test, vi } from 'vitest'
import {
  THEME_STORAGE_KEY,
  applyTheme,
  parseThemePreference,
  readStoredPreference,
  resolveTheme,
  storePreference,
} from './theme'

describe('parseThemePreference', () => {
  test('认识的值原样返回，其余按跟随系统', () => {
    expect(parseThemePreference('dark')).toBe('dark')
    expect(parseThemePreference('light')).toBe('light')
    expect(parseThemePreference(null)).toBe('system')
    expect(parseThemePreference('blue')).toBe('system')
  })
})

describe('resolveTheme', () => {
  test('跟随系统时看系统是否为深色', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  test('手动选择时忽略系统设置', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

describe('applyTheme', () => {
  test('切换 dark class 和 colorScheme', () => {
    const classList = { toggle: vi.fn() }
    const root = { classList, style: {} as CSSStyleDeclaration } as unknown as HTMLElement

    applyTheme(root, 'dark')

    expect(classList.toggle).toHaveBeenCalledWith('dark', true)
    expect(root.style.colorScheme).toBe('dark')
  })
})

describe('readStoredPreference / storePreference', () => {
  test('读出存过的偏好', () => {
    expect(readStoredPreference({ getItem: () => 'dark' })).toBe('dark')
  })

  test('读取抛错时按跟随系统', () => {
    const storage = {
      getItem: () => {
        throw new Error('denied')
      },
    }

    expect(readStoredPreference(storage)).toBe('system')
  })

  test('选浅色 / 深色时存下来，选跟随系统时删掉', () => {
    const storage = { setItem: vi.fn(), removeItem: vi.fn() }

    storePreference(storage, 'light')
    storePreference(storage, 'system')

    expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'light')
    expect(storage.removeItem).toHaveBeenCalledWith(THEME_STORAGE_KEY)
  })

  test('写入抛错时不影响页面', () => {
    const storage = {
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: vi.fn(),
    }

    expect(() => storePreference(storage, 'dark')).not.toThrow()
  })
})
