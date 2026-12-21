import { useState } from 'react'
import { Flame, RefreshCw, Search, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { useRefreshTrending, useTrendingKeywords, useTrendingSpikes } from '../api/content.queries'

interface TrendingKeywordsCardProps {
  onSelectKeyword?: (keyword: string) => void
  limit?: number
  className?: string
}

export function TrendingKeywordsCard({
  onSelectKeyword,
  limit = 10,
  className,
}: TrendingKeywordsCardProps) {
  const [mode, setMode] = useState<'keywords' | 'spikes'>('keywords')

  const { data: keywords = [], isLoading: isKeywordsLoading } = useTrendingKeywords(limit)
  const { data: spikes = [], isLoading: isSpikesLoading } = useTrendingSpikes(limit)
  const refreshMutation = useRefreshTrending()

  const isLoading = mode === 'keywords' ? isKeywordsLoading : isSpikesLoading
  const maxKeywordScore = keywords.length > 0 ? Math.max(...keywords.map((k) => k.score), 1) : 1
  const maxSpikeRatio = spikes.length > 0 ? Math.max(...spikes.map((s) => s.ratio), 1) : 1

  return (
    <Card className={cn('h-full flex flex-col', className)}>
      <CardHeader className="pb-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              Những từ khoá thịnh hành
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Dữ liệu thời gian thực từ Trending Service. Nhấn vào từ khoá để lọc bài viết liên quan.
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            title="Làm mới bảng xếp hạng xu hướng"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            <RefreshCw className={cn('size-3.5', refreshMutation.isPending && 'animate-spin')} />
          </Button>
        </div>

        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as 'keywords' | 'spikes')}
          className="flex-col"
        >
          <TabsList className="h-8 w-full grid grid-cols-2">
            <TabsTrigger value="keywords" className="text-[11px] h-6 gap-1">
              <TrendingUp className="size-3" />
              Phổ biến
            </TabsTrigger>
            <TabsTrigger value="spikes" className="text-[11px] h-6 gap-1">
              <Flame className="size-3 text-amber-500" />
              Tăng đột biến
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="flex-1 p-0">
        {isLoading ? (
          <div className="p-4 space-y-2.5">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : mode === 'keywords' ? (
          keywords.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Chưa có dữ liệu từ khoá thịnh hành
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="text-xs hover:bg-transparent">
                  <TableHead className="w-10 text-center">#</TableHead>
                  <TableHead>Từ khoá</TableHead>
                  <TableHead className="w-20 text-right">Điểm</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keywords.map((item, index) => {
                  const percent = Math.round((item.score / maxKeywordScore) * 100)
                  return (
                    <TableRow
                      key={`${item.keyword}-${index}`}
                      onClick={() => onSelectKeyword?.(item.keyword.replace(/^#+/, '').trim())}
                      className={cn(
                        'text-xs transition-colors',
                        onSelectKeyword && 'cursor-pointer hover:bg-muted/50',
                      )}
                    >
                      <TableCell className="font-mono text-center text-muted-foreground">
                        <RankBadge index={index} />
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">{item.keyword}</span>
                            {onSelectKeyword && (
                              <Search className="size-2.5 text-muted-foreground/60" />
                            )}
                          </div>
                          <Progress value={percent} className="h-1.5 w-full bg-muted" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold text-foreground">
                        {item.score.toFixed(1)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )
        ) : spikes.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Chưa ghi nhận từ khoá tăng đột biến
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="text-xs hover:bg-transparent">
                <TableHead className="w-10 text-center">#</TableHead>
                <TableHead>Từ khoá</TableHead>
                <TableHead className="w-20 text-right">Đột biến</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {spikes.map((item, index) => {
                const percent = Math.round((item.ratio / maxSpikeRatio) * 100)
                return (
                  <TableRow
                    key={`${item.keyword}-${index}`}
                    onClick={() => onSelectKeyword?.(item.keyword)}
                    className={cn(
                      'text-xs transition-colors',
                      onSelectKeyword && 'cursor-pointer hover:bg-muted/50',
                    )}
                  >
                    <TableCell className="font-mono text-center text-muted-foreground">
                      <RankBadge index={index} />
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground truncate">
                            {item.keyword}
                          </span>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {item.cur} người
                          </span>
                        </div>
                        <Progress value={percent} className="h-1.5 w-full bg-muted" />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className="font-mono text-[11px] border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      >
                        {item.ratio.toFixed(1)}x
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function RankBadge({ index }: { index: number }) {
  return (
    <span
      className={cn(
        'inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold',
        index === 0 && 'bg-amber-500/20 text-amber-700 dark:text-amber-300 font-extrabold',
        index === 1 && 'bg-slate-500/20 text-slate-700 dark:text-slate-300',
        index === 2 && 'bg-amber-700/20 text-amber-900 dark:text-amber-500',
        index > 2 && 'text-muted-foreground',
      )}
    >
      {index + 1}
    </span>
  )
}
