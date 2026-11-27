// 历史快照的合并规则（纯函数）。history.json 一天一条，按日期从早到晚排。
import type { HistoryData, LibraryMetrics, Snapshot, SnapshotValues } from '../../src/lib/radar-types.ts'

/** 读入的 history.json 不合法时当作空历史，不让一份坏文件卡住每日任务。 */
export function parseHistory(raw: unknown): HistoryData {
  const snapshots = (raw as { snapshots?: unknown } | null)?.snapshots
  if (!Array.isArray(snapshots)) {
    return { snapshots: [] }
  }
  const valid = snapshots.filter(
    (s): s is Snapshot =>
      typeof s === 'object' &&
      s !== null &&
      typeof s.date === 'string' &&
      (s.source === 'daily' || s.source === 'backfill') &&
      typeof s.libraries === 'object' &&
      s.libraries !== null,
  )
  return { snapshots: sortByDate(valid) }
}

/** 由当天的抓取结果生成快照，取不到的字段不写。 */
export function snapshotFromMetrics(date: string, libraries: LibraryMetrics[]): Snapshot {
  const entries = libraries.map((lib): [string, SnapshotValues] => [
    lib.id,
    compact({
      docCoverage: lib.docs?.coverage,
      issueRatio: lib.issues?.ratio,
      prRatio: lib.pullRequests?.ratio,
      openIssues: lib.issues?.open,
      openPrs: lib.pullRequests?.open,
      stars: lib.popularity.stars,
      likes: lib.popularity.likes,
    }),
  ])
  return { date, source: 'daily', libraries: Object.fromEntries(entries) }
}

/** 写入当天的快照：同一天已有记录（包括回填的）时整条替换。 */
export function upsertDailySnapshot(history: HistoryData, snapshot: Snapshot): HistoryData {
  const others = history.snapshots.filter((s) => s.date !== snapshot.date)
  return { snapshots: sortByDate([...others, snapshot]) }
}

/**
 * 合并回填结果：已有每日快照的日期不动（每日数据字段更全、更准），
 * 已有回填记录的日期按库覆盖，方便重跑回填。
 */
export function mergeBackfill(history: HistoryData, backfills: Snapshot[]): HistoryData {
  const byDate = new Map(history.snapshots.map((s) => [s.date, s]))
  for (const backfill of backfills) {
    const existing = byDate.get(backfill.date)
    if (existing?.source === 'daily') {
      continue
    }
    byDate.set(backfill.date, {
      date: backfill.date,
      source: 'backfill',
      libraries: { ...existing?.libraries, ...backfill.libraries },
    })
  }
  return { snapshots: sortByDate([...byDate.values()]) }
}

function sortByDate(snapshots: Snapshot[]): Snapshot[] {
  return [...snapshots].sort((a, b) => a.date.localeCompare(b.date))
}

function compact(values: Record<keyof SnapshotValues, number | null | undefined>): SnapshotValues {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v != null)) as SnapshotValues
}
