import { useMemo, useState } from 'react'
import { Clock, Filter, Users } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatDateTime } from '@/features/admin-moderation/lib/formatters'
import { initialsOf, reasonLabel } from '@/features/admin-moderation/lib/labels'
import type { RelatedReportItem } from '@/features/admin-moderation/lib/types'

const ALL_REASONS = '__ALL__'

type RelatedReportsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  reports: RelatedReportItem[]
  currentReportId: string
}

export function RelatedReportsDialog({
  open,
  onOpenChange,
  reports,
  currentReportId,
}: RelatedReportsDialogProps) {
  const [selectedReason, setSelectedReason] = useState<string>(ALL_REASONS)

  const reasonSummary = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of reports) {
      const key = item.reason?.trim() || 'Lý do khác'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([reason, count]) => ({ reason, label: reasonLabel(reason), count }))
      .sort((a, b) => b.count - a.count)
  }, [reports])

  const filteredReports = useMemo(() => {
    if (selectedReason === ALL_REASONS) return reports
    return reports.filter((item) => (item.reason?.trim() || 'Lý do khác') === selectedReason)
  }, [reports, selectedReason])

  const selectedFilterLabel = useMemo(() => {
    if (selectedReason === ALL_REASONS) {
      return `Tất cả lý do (${reports.length})`
    }
    const found = reasonSummary.find((item) => item.reason === selectedReason)
    return found ? `${found.label} (${found.count})` : selectedReason
  }, [selectedReason, reasonSummary, reports.length])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="size-5 text-primary" />
            <span>Các báo cáo liên quan ({reports.length})</span>
          </DialogTitle>
          <DialogDescription>
            Danh sách toàn bộ báo cáo đang chờ xử lý (PENDING) cho cùng đối tượng này.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Phần tổng hợp số lượng theo lý do */}
          {reasonSummary.length > 0 && (
            <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tổng hợp theo lý do
              </span>
              <p className="text-xs leading-relaxed text-foreground">
                {reasonSummary
                  .map((entry) => `${entry.count} báo cáo vì lý do ${entry.label}`)
                  .join(', ')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {reasonSummary.map((entry) => (
                  <Badge key={entry.reason} variant="secondary" className="text-[11px] font-normal">
                    <strong className="mr-1 font-semibold">{entry.count}</strong>
                    {entry.label}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Bộ lọc dropdown theo lý do */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Filter className="size-3.5" />
              <span>Lọc theo lý do:</span>
            </div>
            <Select
              value={selectedReason}
              onValueChange={(val) => setSelectedReason(val ?? ALL_REASONS)}
            >
              <SelectTrigger size="sm" className="w-full sm:w-72 text-xs">
                <SelectValue>{selectedFilterLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_REASONS}>Tất cả lý do ({reports.length})</SelectItem>
                {reasonSummary.map((entry) => (
                  <SelectItem key={entry.reason} value={entry.reason}>
                    {entry.label} ({entry.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Danh sách báo cáo */}
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {filteredReports.length === 0 ? (
              <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                Không có báo cáo nào phù hợp với lý do đã chọn.
              </div>
            ) : (
              filteredReports.map((item) => {
                const isCurrent = item.id === currentReportId
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3 text-xs space-y-2 ${
                      isCurrent ? 'border-primary/40 bg-primary/5' : 'bg-background'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar size="sm">
                          <AvatarFallback className="text-[11px]">
                            {initialsOf(item.reporter.displayName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground truncate">
                              {item.reporter.displayName}
                            </span>
                            {isCurrent && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                Đang xem
                              </Badge>
                            )}
                          </div>
                          <p className="font-mono text-[11px] text-muted-foreground break-all">
                            ID: {item.reporter.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                        <Clock className="size-3" />
                        <span>{formatDateTime(item.reportedAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] text-muted-foreground">Lý do:</span>
                      <Badge variant="destructive" className="text-[11px] font-normal">
                        {reasonLabel(item.reason)}
                      </Badge>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
