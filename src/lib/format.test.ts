import { describe, expect, test } from 'vitest'
import { daysSince, formatCompact, formatCount, formatDate, formatPercent, toPercentValue } from './format'

describe('formatPercent / toPercentValue', () => {
  test('比例转成两位小数的百分比', () => {
    expect(formatPercent(0.977372)).toBe('97.74%')
    expect(toPercentValue(0.977372)).toBe(97.74)
  })

  test('缺失值显示为「—」，图表值为 null', () => {
    expect(formatPercent(null)).toBe('—')
    expect(toPercentValue(undefined)).toBeNull()
  })
})

describe('formatCount / formatCompact', () => {
  test('计数加千分位', () => {
    expect(formatCount(12493)).toBe('12,493')
    expect(formatCount(null)).toBe('—')
  })

  test('大数字按 M / K 缩写', () => {
    expect(formatCompact(2402059)).toBe('2.40M')
    expect(formatCompact(48873)).toBe('48.9K')
    expect(formatCompact(512)).toBe('512')
    expect(formatCompact(null)).toBe('—')
  })
})

describe('formatDate / daysSince', () => {
  test('ISO 时间只取日期', () => {
    expect(formatDate('2026-11-25T23:55:29Z')).toBe('2026-11-25')
    expect(formatDate(null)).toBe('—')
  })

  test('按整天计算距今天数', () => {
    const now = new Date('2026-11-27T00:00:00Z')

    expect(daysSince('2026-11-25T12:00:00Z', now)).toBe(1)
    expect(daysSince('not a date', now)).toBeNull()
    expect(daysSince(null, now)).toBeNull()
  })
})
