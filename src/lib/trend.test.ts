import { describe, expect, test } from 'vitest'
import { libraryColor } from './library-colors'
import type { HistoryData, LibraryMetrics } from './radar-types'
import { TREND_METRICS, type TrendMetricKey, buildTrendRows, percentDomain } from './trend'

const metric = (key: TrendMetricKey) => TREND_METRICS.find((m) => m.key === key)!

const lib = (id: string, weeklyDownloads: { date: string; count: number }[] = []) =>
  ({ id, weeklyDownloads }) as unknown as LibraryMetrics

const history: HistoryData = {
  snapshots: [
    { date: '2026-10-01', source: 'backfill', libraries: { a: { issueRatio: 0.97735, openIssues: 0 } } },
    { date: '2026-11-27', source: 'daily', libraries: { a: { issueRatio: 0.9, openIssues: 5 }, b: { issueRatio: 0.5 } } },
    { date: '2026-11-28', source: 'daily', libraries: { b: {} } },
  ],
}

describe('buildTrendRows', () => {
  test('比例指标转成 0–100，按日期排序，带上时间戳', () => {
    const rows = buildTrendRows(metric('issueRatio'), history, [lib('a'), lib('b')])

    expect(rows).toEqual([
      { time: Date.parse('2026-10-01'), a: 97.74 },
      { time: Date.parse('2026-11-27'), a: 90, b: 50 },
    ])
  })

  test('对数轴指标把 0 当缺失，整行都缺失的日期不出现', () => {
    const rows = buildTrendRows(metric('openIssues'), history, [lib('a'), lib('b')])

    expect(rows).toEqual([{ time: Date.parse('2026-11-27'), a: 5 }])
  })

  test('周下载量取自各库的 weeklyDownloads，按日期合并', () => {
    const libraries = [
      lib('a', [
        { date: '2026-11-18', count: 10 },
        { date: '2026-11-25', count: 20 },
      ]),
      lib('b', [{ date: '2026-11-25', count: 3 }]),
    ]

    const rows = buildTrendRows(metric('weeklyDownloads'), { snapshots: [] }, libraries)

    expect(rows).toEqual([
      { time: Date.parse('2026-11-18'), a: 10 },
      { time: Date.parse('2026-11-25'), a: 20, b: 3 },
    ])
  })

  test('历史里没有的库不产生数据', () => {
    expect(buildTrendRows(metric('stars'), history, [lib('c')])).toEqual([])
  })
})

describe('percentDomain', () => {
  const rows = [
    { time: 1, a: 57.3, b: 98 },
    { time: 2, a: 58, b: 100 },
  ]

  test('上限固定 100，下限按可见库的最小值往下取整到 5', () => {
    expect(percentDomain(rows, ['a', 'b'])).toEqual([55, 100])
    expect(percentDomain(rows, ['b'])).toEqual([95, 100])
  })

  test('全是 100% 时下限留出一档', () => {
    expect(percentDomain([{ time: 1, a: 100 }], ['a'])).toEqual([95, 100])
  })

  test('没有可见数据时给 0–100', () => {
    expect(percentDomain(rows, [])).toEqual([0, 100])
  })
})

describe('libraryColor', () => {
  test('超出调色板长度后循环', () => {
    expect(libraryColor(11)).toBe(libraryColor(0))
  })
})
