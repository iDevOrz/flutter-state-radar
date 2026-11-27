import { useEffect, useState } from 'react'
import {
  DARK_QUERY,
  type ThemePreference,
  applyTheme,
  readStoredPreference,
  resolveTheme,
  storePreference,
} from '@/lib/theme'

/** 当前的主题偏好和修改方法。选「跟随系统」时会跟着系统设置实时切换。 */
export function useTheme(): [ThemePreference, (preference: ThemePreference) => void] {
  const [preference, setPreference] = useState<ThemePreference>(() => readStoredPreference(window.localStorage))

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY)
    const apply = () => applyTheme(document.documentElement, resolveTheme(preference, media.matches))
    apply()
    if (preference !== 'system') {
      return undefined
    }
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [preference])

  const update = (next: ThemePreference) => {
    storePreference(window.localStorage, next)
    setPreference(next)
  }

  return [preference, update]
}
