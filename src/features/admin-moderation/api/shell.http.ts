import { moderationHttp } from './http-client'
import type { ShellService } from './shell.service'
import type { Paginated, ReportListItem } from '../lib/types'

/** Dùng lại `GET /moderation/reports?status=PENDING` và lấy `total`. */
export const httpShellService: ShellService = {
  pendingReportCount: (o) =>
    moderationHttp
      .get<Paginated<ReportListItem>>('/reports', {
        params: { status: 'PENDING', pageSize: 1 },
        signal: o?.signal,
      })
      .then((r) => r.data.total),
}
