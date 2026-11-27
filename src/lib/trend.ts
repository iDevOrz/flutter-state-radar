// 走势图的指标定义和数据整理（纯函数）。
import type { HistoryData, LibraryMetrics, SnapshotValues } from '@/lib/radar-types'

export type TrendMetricKey = 'weeklyDownloads' | 'issueRatio' | 'prRatio' | 'openIssues' | 'docCoverage' | 'stars'

export interface TrendMetric {
  key: TrendMetricKey
  /** percent：0–1 的比例，画成 0–100%；count：计数。 */
  kind: 'percent' | 'count'
  /** 各库量级差太多的指标用对数轴，否则小库贴在底上看不出变化。 */
  scale: 'linear' | 'log'
}

export const TREND_METRICS: TrendMetric[] = [
  {
    key: 'weeklyDownloads',
    kind: 'count',
    scale: 'log',
  },
  {
    key: 'issueRatio',
    kind: 'percent',
    scale: 'linear',
  },
  {
    key: 'prRatio',
    kind: 'percent',
    scale: 'linear',
  },
  {
    key: 'openIssues',
    kind: 'count',
    scale: 'log',
  },
  {
    key: 'docCoverage',
    kind: 'percent',
    scale: 'linear',
  },
  {
    key: 'stars',
    kind: 'count',
    scale: 'log',
  },
]

/** 一行 = 一个日期；time 是时间戳（横轴按真实时间间隔排），其余键是库 id。 */
export type TrendRow = { time: number } & Record<string, number | null>

/** 把某个指标整理成按日期排列的行，没有任何库有值的日期不出现。 */
export function buildTrendRows(metric: TrendMetric, history: HistoryData, libraries: LibraryMetrics[]): TrendRow[] {
  const byDate = new Map<string, Record<string, number | null>>()
  const put = (date: string, id: string, value: number | null | undefined) => {
    const normalized = normalize(metric, value)
    if (normalized == null) {
      return
    }
    byDate.set(date, { ...byDate.get(date), [id]: normalized })
  }

  if (metric.key === 'weeklyDownloads') {
    libraries.forEach((lib) => lib.weeklyDownloads.forEach((week) => put(week.date, lib.id, week.count)))
  } else {
    const field = metric.key as keyof SnapshotValues
    history.snapshots.forEach((snapshot) =>
      libraries.forEach((lib) => put(snapshot.date, lib.id, snapshot.libraries[lib.id]?.[field])),
    )
  }

  return [...byDate]
    .map(([date, values]) => ({ ...values, time: Date.parse(date) }) as TrendRow)
    .sort((a, b) => a.time - b.time)
}

const PERCENT_STEP = 5
const PERCENT_MAX = 100

/**
 * 比例指标的纵轴范围：上限固定 100%，下限取可见数据最小值往下取整到 5 的倍数。
 * 交给 Recharts 自动算会凑整到 105%。没有数据时给 0–100。
 */
export function percentDomain(rows: TrendRow[], visibleIds: string[]): [number, number] {
  const values = rows.flatMap((row) =>
    visibleIds.map((id) => row[id]).filter((v): v is number => typeof v === 'number'),
  )
  if (values.length === 0) {
    return [0, PERCENT_MAX]
  }
  const lower = Math.floor(Math.min(...values) / PERCENT_STEP) * PERCENT_STEP
  return [Math.max(0, Math.min(lower, PERCENT_MAX - PERCENT_STEP)), PERCENT_MAX]
}

/** 比例转成 0–100；对数轴上 0 画不出来，记为缺失。 */
function normalize(metric: TrendMetric, value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) {
    return null
  }
  if (metric.kind === 'percent') {
    return Math.round(value * 10000) / 100
  }
  return metric.scale === 'log' && value <= 0 ? null : value
}
