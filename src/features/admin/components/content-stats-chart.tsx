import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { PostsTimePoint } from '@/features/admin-moderation/lib/types'

const chartConfig = {
  count: {
    label: 'Số bài viết',
    color: 'var(--primary)',
  },
  viewsCount: {
    label: 'Lượt xem',
    color: '#0ea5e9',
  },
} satisfies ChartConfig

interface ContentStatsChartProps {
  series?: PostsTimePoint[]
  isLoading?: boolean
  rangeLabel: string
}

export function ContentStatsChart({
  series = [],
  isLoading = false,
  rangeLabel,
}: ContentStatsChartProps) {
  const [metric, setMetric] = useState<'count' | 'viewsCount'>('count')

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-44 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[280px] w-full rounded-xl" />
        </CardContent>
      </Card>
    )
  }

  const formattedData = series.map((item) => {
    const parts = item.date.split('-')
    const shortLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}` : item.date
    const fullLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : item.date
    return {
      date: fullLabel,
      displayDate: shortLabel,
      count: item.count,
      viewsCount: item.viewsCount ?? 0,
    }
  })

  const strokeColor = metric === 'count' ? 'var(--primary)' : '#0ea5e9'
  const gradientId = metric === 'count' ? 'fillPostCount' : 'fillViewsCount'

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4">
        <div className="space-y-1">
          <CardTitle className="text-sm font-semibold text-foreground">
            {metric === 'count'
              ? 'Biểu đồ tần suất đăng bài theo ngày'
              : 'Biểu đồ lượt xem bài viết theo ngày'}
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            {metric === 'count'
              ? `Số lượng bài viết mới được tạo trong ${rangeLabel}`
              : `Tổng lượt xem bài viết ghi nhận trong ${rangeLabel}`}
          </CardDescription>
        </div>

        <ToggleGroup
          value={[metric]}
          onValueChange={(val) => {
            if (val && val[0]) setMetric(val[0] as 'count' | 'viewsCount')
          }}
          className="border rounded-lg p-0.5 bg-muted/40 self-start sm:self-auto"
        >
          <ToggleGroupItem
            value="count"
            className="text-xs px-2.5 py-1 h-7 data-[state=on]:bg-background data-[state=on]:shadow-xs"
          >
            Bài viết
          </ToggleGroupItem>
          <ToggleGroupItem
            value="viewsCount"
            className="text-xs px-2.5 py-1 h-7 data-[state=on]:bg-background data-[state=on]:shadow-xs"
          >
            Lượt xem
          </ToggleGroupItem>
        </ToggleGroup>
      </CardHeader>

      <CardContent>
        {formattedData.length === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-xs text-muted-foreground border border-dashed rounded-xl">
            Chưa có dữ liệu trong khoảng thời gian đã chọn
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[280px] w-full">
            <AreaChart data={formattedData} margin={{ top: 12, right: 14, left: -16, bottom: 4 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.03} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.7}
              />

              <XAxis
                dataKey="displayDate"
                tickLine={false}
                axisLine={{ stroke: 'var(--border)' }}
                tickMargin={8}
                className="text-[11px] fill-muted-foreground"
              />

              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                allowDecimals={false}
                className="text-[11px] fill-muted-foreground"
              />

              <ChartTooltip
                cursor={{
                  stroke: strokeColor,
                  strokeWidth: 1,
                  strokeDasharray: '4 4',
                  strokeOpacity: 0.6,
                }}
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    labelFormatter={(_label, payload) => {
                      const item = payload[0]?.payload as { date?: string } | undefined
                      return item?.date ? `Ngày ${item.date}` : String(_label)
                    }}
                  />
                }
              />

              <Area
                type="monotone"
                dataKey={metric}
                stroke={strokeColor}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                dot={{
                  r: 3.5,
                  fill: 'var(--card)',
                  stroke: strokeColor,
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 5.5,
                  fill: strokeColor,
                  stroke: 'var(--background)',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
