import { type Language, translate } from '@/lib/language'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { toPercentValue } from '@/lib/format'
import type { LibraryMetrics } from '@/lib/radar-types'

// 沿用最早那张选型表的配色：蓝 = 文档覆盖率，绿 = Issues，灰 = PR。
function getChartConfig(language: Language) {
  return {
    docs: { label: translate(language, '文档覆盖率', 'Documentation Coverage'), color: '#1aa3ff' },
    issues: { label: translate(language, 'Issues 处理比例', 'Issue Closure Rate'), color: '#5fd33c' },
    pullRequests: { label: translate(language, 'PR 处理比例', 'PR Closure Rate'), color: '#9a9a9a' },
  } satisfies ChartConfig
}

const Y_TICKS = [0, 25, 50, 75, 100]

interface RatioChartProps {
  libraries: LibraryMetrics[]
  language: Language
}

export function RatioChart({ libraries, language }: RatioChartProps) {
  const chartConfig = getChartConfig(language)
  const rows = libraries.map((lib) => ({
    name: lib.isNew ? `${lib.label}*` : lib.label,
    docs: toPercentValue(lib.docs?.coverage),
    issues: toPercentValue(lib.issues?.ratio),
    pullRequests: toPercentValue(lib.pullRequests?.ratio),
  }))

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[420px] w-full">
      <BarChart data={rows} barCategoryGap="18%" barGap={2} margin={{ top: 8, right: 8, left: 8 }}>
        <ChartLegend verticalAlign="top" content={<ChartLegendContent />} />
        <CartesianGrid vertical={false} />
        <YAxis
          domain={[0, 100]}
          ticks={Y_TICKS}
          tickFormatter={(v: number) => `${v.toFixed(2)}%`}
          tickLine={false}
          axisLine={false}
          width={64}
        />
        <XAxis dataKey="name" tickLine={false} interval={0} tickMargin={8} />
        <ChartTooltip
          cursor={{ fillOpacity: 0.3 }}
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">
                    {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                  </span>
                  <span className="font-mono tabular-nums">{Number(value).toFixed(2)}%</span>
                </div>
              )}
            />
          }
        />
        <Bar dataKey="docs" fill="var(--color-docs)" radius={[2, 2, 0, 0]} />
        <Bar dataKey="issues" fill="var(--color-issues)" radius={[2, 2, 0, 0]} />
        <Bar dataKey="pullRequests" fill="var(--color-pullRequests)" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}
