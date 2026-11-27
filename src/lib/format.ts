// 页面上的数字、日期格式化。缺失值统一显示为「—」。
const MISSING = '—'
const DAY_MS = 24 * 60 * 60 * 1000

/** 0–1 的比例转成百分比文字，如 0.9774 → "97.74%"。 */
export function formatPercent(ratio: number | null | undefined, digits = 2): string {
  return ratio == null ? MISSING : `${(ratio * 100).toFixed(digits)}%`
}

/** 0–1 的比例转成 0–100 的数值，给图表用；缺失时为 null（图表不画这根柱子）。 */
export function toPercentValue(ratio: number | null | undefined): number | null {
  return ratio == null ? null : Math.round(ratio * 10000) / 100
}

export function formatCount(value: number | null | undefined): string {
  return value == null ? MISSING : value.toLocaleString('en-US')
}

/** 大数字缩写：2402059 → "2.40M"，48873 → "48.9K"。 */
export function formatCompact(value: number | null | undefined): string {
  if (value == null) {
    return MISSING
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }
  return String(value)
}

/** ISO 时间取日期部分。 */
export function formatDate(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : MISSING
}

/** 距今多少天，用来标出长期没有发版 / 推送的库。 */
export function daysSince(iso: string | null | undefined, now: Date = new Date()): number | null {
  if (!iso) {
    return null
  }
  const time = Date.parse(iso)
  return Number.isNaN(time) ? null : Math.floor((now.getTime() - time) / DAY_MS)
}
