import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { daysSince } from '@/lib/format'
import { type Language, translate } from '@/lib/language'
import type { LibraryMetrics } from '@/lib/radar-types'

const METRICS = [
  { id: 'downloads', tab: ['下载量', 'Downloads'], label: ['近 30 天下载量', '30-Day Downloads'], value: (lib) => lib.popularity.downloads30d },
  { id: 'stars', tab: ['Stars', 'Stars'], label: ['GitHub Stars', 'GitHub Stars'], value: (lib) => lib.popularity.stars },
  { id: 'likes', tab: ['点赞', 'Likes'], label: ['pub.dev 点赞', 'pub.dev Likes'], value: (lib) => lib.popularity.likes },
  { id: 'points', tab: ['分数', 'Points'], label: ['pub.dev 分数', 'pub.dev Points'], value: (lib) => lib.popularity.points },
  { id: 'merged', tab: ['合并 PR', 'Merged PRs'], label: ['累计合并 PR', 'Total Merged PRs'], value: (lib) => lib.pullRequests?.merged },
  { id: 'release', tab: ['上次发版', 'Last Release'], label: ['距上次发版', 'Time Since Last Release'], value: (lib, now) => daysSince(lib.release?.publishedAt, now), elapsed: true },
  { id: 'push', tab: ['上次推送', 'Last Push'], label: ['距上次推送', 'Time Since Last Push'], value: (lib, now) => daysSince(lib.lastPushAt, now), elapsed: true },
] satisfies {
  id: string
  tab: [string, string]
  label: [string, string]
  value: (library: LibraryMetrics, now: Date) => number | null | undefined
  elapsed?: boolean
}[]

export function ActivityChart({ libraries, language, now }: { libraries: LibraryMetrics[]; language: Language; now: Date }) {
  const [metricId, setMetricId] = useState(METRICS[0].id)
  const metric = METRICS.find(({ id }) => id === metricId) ?? METRICS[0]
  const rows = libraries
    .map((library) => {
      const value = metric.value(library, now)
      return { library, value: value == null ? null : Math.max(0, value) }
    })
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  const max = rows[0]?.value ?? 0
  const formatter = metric.elapsed
    ? new Intl.NumberFormat(language, { style: 'unit', unit: 'day', unitDisplay: 'short' })
    : new Intl.NumberFormat(language)

  return (
    <Tabs value={metric.id} onValueChange={setMetricId}>
      <div className="max-w-full overflow-x-auto py-1">
        <TabsList aria-label={translate(language, '比较指标', 'Compare by')}>
          {METRICS.map(({ id, tab }) => (
            <TabsTrigger key={id} value={id}>
              {translate(language, ...tab)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={metric.id}>
        <figure key={metric.id} className="chart-enter space-y-4">
          <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
            <span className="font-medium">{translate(language, ...metric.label)}</span>
            {metric.elapsed && (
              <span className="text-muted-foreground text-sm">
                {translate(language, '以数据更新时间为准。天数越少，活动越近期。', 'Measured at the last data refresh. Fewer days means more recent activity.')}
              </span>
            )}
          </figcaption>
          {rows[0]?.value == null ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              {translate(language, '还没有这个指标的数据。', 'No data yet for this metric.')}
            </p>
          ) : (
            <ul className="space-y-2" aria-label={translate(language, ...metric.label)}>
              {rows.map(({ library, value }) => (
                <li key={library.id} className="grid grid-cols-[minmax(6.5rem,auto)_minmax(1rem,1fr)_minmax(4.75rem,auto)] items-center gap-2 text-xs sm:grid-cols-[9rem_minmax(1rem,1fr)_6rem] sm:gap-3 sm:text-sm">
                  <span className="break-all">{library.label}</span>
                  <span aria-hidden="true" className="bg-muted h-3 overflow-hidden rounded-sm">
                    {value != null && max > 0 && (
                      <span className="chart-bar-enter block h-full rounded-sm bg-chart-1" style={{ width: `${value / max * 100}%` }} />
                    )}
                  </span>
                  <span className="text-right tabular-nums">
                    {value == null ? '—' : formatter.format(value)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </figure>
      </TabsContent>
    </Tabs>
  )
}
