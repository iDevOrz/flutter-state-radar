import { type Language, translate } from '@/lib/language'
import { Monitor, Moon, Sun } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTheme } from '@/hooks/use-theme'
import { type ThemePreference, parseThemePreference } from '@/lib/theme'

const OPTIONS: { value: ThemePreference; label: [string, string]; Icon: typeof Sun }[] = [
  { value: 'light', label: ['浅色', 'Light'], Icon: Sun },
  { value: 'dark', label: ['深色', 'Dark'], Icon: Moon },
  { value: 'system', label: ['跟随系统', 'System'], Icon: Monitor },
]

export function ThemeToggle({ language }: { language: Language }) {
  const [preference, setPreference] = useTheme()

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={preference}
      // 再点一次已选中的项时 Radix 会传空串，这时保持原样
      onValueChange={(value) => value && setPreference(parseThemePreference(value))}
      aria-label={translate(language, '主题', 'Theme')}
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <ToggleGroupItem key={value} value={value} aria-label={translate(language, ...label)} title={translate(language, ...label)}>
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
