import type { HistoryData, RadarData } from '@/lib/radar-types'

/** 定时任务生成的数据文件，和页面一起部署。 */
const DATA_URL = './data/latest.json'
const HISTORY_URL = './data/history.json'

export async function loadRadarData(): Promise<RadarData> {
  const response = await fetch(DATA_URL, { cache: 'no-cache' })
  if (!response.ok) {
    throw new Error(`读取数据失败（HTTP ${response.status}）`)
  }
  return parseRadarData(await response.json())
}

/** 历史文件可能还不存在（刚部署时），这时走势图显示为空，不影响页面其他部分。 */
export async function loadHistory(): Promise<HistoryData> {
  const response = await fetch(HISTORY_URL, { cache: 'no-cache' })
  if (response.status === 404) {
    return { snapshots: [] }
  }
  if (!response.ok) {
    throw new Error(`读取历史数据失败（HTTP ${response.status}）`)
  }
  const raw = (await response.json()) as { snapshots?: unknown }
  return { snapshots: Array.isArray(raw?.snapshots) ? (raw.snapshots as HistoryData['snapshots']) : [] }
}

/** 只校验页面依赖的骨架，字段级的缺失由各处按 null 处理。 */
export function parseRadarData(raw: unknown): RadarData {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('数据格式不对：不是对象')
  }
  const { generatedAt, libraries } = raw as Record<string, unknown>
  if (typeof generatedAt !== 'string' || !Array.isArray(libraries)) {
    throw new Error('数据格式不对：缺少 generatedAt 或 libraries')
  }
  return raw as RadarData
}
