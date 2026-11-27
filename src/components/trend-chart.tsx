import { type Language, translate } from '@/lib/language'
import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCompact, formatCount, formatDate } from '@/lib/format'
import { libraryColor } from '@/lib/library-colors'
import type { HistoryData, LibraryMetrics } from '@/lib/radar-types'
import { TREND_METRICS, type TrendMetric, type TrendMetricKey, buildTrendRows, percentDomain } from '@/lib/trend'
import { cn } from '@/lib/utils'

/** 点少的时候画出圆点，否则只画线。 */
const SHOW_DOTS_BELOW = 20
const NEW_LIBRARY_DASH = '6 4'

const METRIC_COPY = {
  weeklyDownloads: {
    label: ['周下载量', 'Weekly Downloads'],
    note: ['近 52 周，取自 pub.dev。纵轴是对数刻度。', 'Latest 52 weeks from pub.dev. The vertical axis uses a log scale.'],
  },
  issueRatio: {
    label: ['Issues 处理比例', 'Issue Closure Rate'],
    note: [
      '每月 1 号的点由 GitHub 搜索按日期反推（关掉后又重开的会漏算），之后每天一个点。',
      'Monthly points are estimated from GitHub Search and may miss reopened issues. New points are recorded daily.',
    ],
  },
  prRatio: {
    label: ['PR 处理比例', 'PR Closure Rate'],
    note: ['每月 1 号的点由 GitHub 搜索按日期反推，之后每天一个点。', 'Monthly points are estimated from GitHub Search. New points are recorded daily.'],
  },
  openIssues: {
    label: ['Open Issues', 'Open Issues'],
    note: [
      '每月 1 号的点由 GitHub 搜索按日期反推，之后每天一个点。纵轴是对数刻度。',
      'Monthly points are estimated from GitHub Search. New points are recorded daily. The vertical axis uses a log scale.',
    ],
  },
  docCoverage: {
    label: ['文档覆盖率', 'Documentation Coverage'],
    note: ['没有历史可查，从开始运行那天起每天一个点。', 'Daily observations begin with the first run.'],
  },
  stars: {
    label: ['Stars', 'Stars'],
    note: [
      '没有历史可查，从开始运行那天起每天一个点。纵轴是对数刻度。',
      'Daily observations begin with the first run. The vertical axis uses a log scale.',
    ],
  },
} satisfies Record<TrendMetricKey, { label: [string, string]; note: [string, string] }>

interface TrendChartProps {
  language: Language
  libraries: LibraryMetrics[]
  history: HistoryData
}

export function TrendChart({ libraries, history, language }: TrendChartProps) {
  const [metricKey, setMetricKey] = useState<TrendMetricKey>('weeklyDownloads')
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const metric = TREND_METRICS.find((m) => m.key === metricKey) ?? TREND_METRICS[0]
  const rows = useMemo(() => buildTrendRows(metric, history, libraries), [metric, history, libraries])
  const visibleLibraries = libraries.filter((lib) => !hidden.has(lib.id))
  const visibleIds = visibleLibraries.map((lib) => lib.id)

  const config = useMemo(
    () =>
      Object.fromEntries(
        libraries.map((lib, index) => [lib.id, { label: lib.label, color: libraryColor(index) }]),
      ) satisfies ChartConfig,
    [libraries],
  )

  const toggle = (id: string) =>
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={metric.key} onValueChange={(value) => setMetricKey(value as TrendMetricKey)}>
        <TabsList className="h-auto flex-wrap">
          {TREND_METRICS.map((m) => (
            <TabsTrigger key={m.key} value={m.key}>
              {translate(language, ...METRIC_COPY[m.key].label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <LibraryToggles language={language} libraries={libraries} hidden={hidden} onToggle={toggle} onShowAll={() => setHidden(new Set())} />

      {rows.length === 0 ? (
        <p key={metric.key} className="chart-enter text-muted-foreground py-16 text-center text-sm">{translate(language, '还没有这个指标的数据。', 'No data yet for this metric.')}</p>
      ) : (
        <ChartContainer key={metric.key} config={config} className="chart-enter aspect-auto h-[400px] w-full">
          <LineChart data={rows} margin={{ top: 8, right: 16, left: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(time: number) => formatDate(new Date(time).toISOString()).slice(0, 7)}
              tickLine={false}
              tickMargin={8}
              minTickGap={32}
            />
            <YAxis
              scale={metric.scale}
              domain={metric.kind === 'percent' ? percentDomain(rows, visibleIds) : ['auto', 'auto']}
              allowDataOverflow={metric.kind === 'percent'}
              tickFormatter={(value: number) => formatAxisValue(metric, value)}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <ChartTooltip
              itemSorter={(item) => -(Number(item.value) || 0)}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const time = payload?.[0]?.payload?.time
                    return typeof time === 'number' ? formatDate(new Date(time).toISOString()) : ''
                  }}
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-[2px]" style={{ background: item.color }} />
                        <span className="text-muted-foreground">{config[String(name)]?.label ?? name}</span>
                      </span>
                      <span className="font-mono tabular-nums">{formatTooltipValue(metric, Number(value))}</span>
                    </div>
                  )}
                />
              }
            />
            {visibleLibraries.map((lib) => (
                <Line
                  key={lib.id}
                  dataKey={lib.id}
                  type="monotone"
                  stroke={`var(--color-${lib.id})`}
                  strokeWidth={2}
                  strokeDasharray={lib.isNew ? NEW_LIBRARY_DASH : undefined}
                  dot={rows.length < SHOW_DOTS_BELOW ? { r: 3 } : false}
                  activeDot={{ r: 4 }}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
          </LineChart>
        </ChartContainer>
      )}

      <p className="text-muted-foreground text-xs">
        {translate(language, ...METRIC_COPY[metric.key].note)}{' '}
        {translate(language, '虚线是新一代库。点上面的库名可以隐藏 / 显示对应的线。', 'Dashed lines mark newer libraries. Select a library name to show or hide its line.')}
      </p>
    </div>
  )
}

interface LibraryTogglesProps {
  language: Language
  libraries: LibraryMetrics[]
  hidden: ReadonlySet<string>
  onToggle: (id: string) => void
  onShowAll: () => void
}

function LibraryToggles({ libraries, hidden, onToggle, onShowAll, language }: LibraryTogglesProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      {libraries.map((lib, index) => {
        const isHidden = hidden.has(lib.id)
        return (
          <button
            key={lib.id}
            type="button"
            aria-pressed={!isHidden}
            onClick={() => onToggle(lib.id)}
            className={cn('flex items-center gap-1.5 transition-opacity', isHidden && 'opacity-40 line-through')}
          >
            <svg width="18" height="10" aria-hidden="true">
              <line
                x1="1"
                y1="5"
                x2="17"
                y2="5"
                stroke={libraryColor(index)}
                strokeWidth="2.5"
                strokeDasharray={lib.isNew ? '4 3' : undefined}
              />
            </svg>
            {lib.label}
          </button>
        )
      })}
      {hidden.size > 0 && (
        <button type="button" onClick={onShowAll} className="text-muted-foreground underline underline-offset-4">
          {translate(language, '全部显示', 'Show All')}
        </button>
      )}
    </div>
  )
}

function formatAxisValue(metric: TrendMetric, value: number): string {
  return metric.kind === 'percent' ? `${value}%` : formatCompact(value)
}

function formatTooltipValue(metric: TrendMetric, value: number): string {
  return metric.kind === 'percent' ? `${value.toFixed(2)}%` : formatCount(value)
}
