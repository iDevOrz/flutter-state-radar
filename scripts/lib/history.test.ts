import { describe, expect, test } from 'vitest'
import type { HistoryData, LibraryMetrics, Snapshot } from '../../src/lib/radar-types.ts'
import { mergeBackfill, parseHistory, snapshotFromMetrics, upsertDailySnapshot } from './history.ts'

const daily = (date: string, stars = 1): Snapshot => ({ date, source: 'daily', libraries: { bloc: { stars } } })
const backfill = (date: string, openIssues = 1, id = 'bloc'): Snapshot => ({
  date,
  source: 'backfill',
  libraries: { [id]: { openIssues } },
})

describe('parseHistory', () => {
  test('过滤掉不合法的快照并按日期排序', () => {
    const raw = { snapshots: [daily('2026-02-01'), { date: 1 }, null, backfill('2026-01-01')] }

    expect(parseHistory(raw).snapshots.map((s) => s.date)).toEqual(['2026-01-01', '2026-02-01'])
  })

  test('结构不对时当作空历史', () => {
    expect(parseHistory(null)).toEqual({ snapshots: [] })
    expect(parseHistory({ snapshots: 'x' })).toEqual({ snapshots: [] })
  })
})

describe('snapshotFromMetrics', () => {
  test('取当天指标，缺失的字段不写', () => {
    const lib = {
      id: 'bloc',
      docs: { documented: 9, total: 10, coverage: 0.9 },
      issues: { open: 1, closed: 3, ratio: 0.75 },
      pullRequests: null,
      popularity: { stars: 100, likes: null, downloads30d: 5, points: 160, maxPoints: 160 },
    } as unknown as LibraryMetrics

    const snapshot = snapshotFromMetrics('2026-11-27', [lib])

    expect(snapshot).toEqual({
      date: '2026-11-27',
      source: 'daily',
      libraries: { bloc: { docCoverage: 0.9, issueRatio: 0.75, openIssues: 1, stars: 100 } },
    })
  })
})

describe('upsertDailySnapshot', () => {
  test('同一天的记录（包括回填）整条替换，不改原对象', () => {
    const history: HistoryData = { snapshots: [backfill('2026-11-01'), daily('2026-11-27', 1)] }

    const next = upsertDailySnapshot(history, daily('2026-11-27', 2))

    expect(next.snapshots).toEqual([backfill('2026-11-01'), daily('2026-11-27', 2)])
    expect(history.snapshots[1]).toEqual(daily('2026-11-27', 1))
  })

  test('新日期按顺序插入', () => {
    const next = upsertDailySnapshot({ snapshots: [daily('2026-11-28')] }, daily('2026-11-27'))

    expect(next.snapshots.map((s) => s.date)).toEqual(['2026-11-27', '2026-11-28'])
  })
})

describe('mergeBackfill', () => {
  test('已有每日快照的日期不被回填覆盖', () => {
    const history: HistoryData = { snapshots: [daily('2026-11-01')] }

    expect(mergeBackfill(history, [backfill('2026-11-01')]).snapshots).toEqual([daily('2026-11-01')])
  })

  test('已有回填记录时按库合并，重跑覆盖同一个库', () => {
    const history: HistoryData = { snapshots: [backfill('2026-10-01', 5, 'old')] }

    const next = mergeBackfill(history, [backfill('2026-10-01', 7), backfill('2026-09-01')])

    expect(next.snapshots).toEqual([
      backfill('2026-09-01'),
      { date: '2026-10-01', source: 'backfill', libraries: { old: { openIssues: 5 }, bloc: { openIssues: 7 } } },
    ])
  })
})
