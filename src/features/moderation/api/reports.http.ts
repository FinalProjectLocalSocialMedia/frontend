import { moderationHttp } from '@/features/admin-moderation/api/http-client'
import type {
  Paginated,
  ReportDetail,
  ReportListItem,
  ReportSummary,
  ResolveReportResult,
} from '@/features/admin-moderation/lib/types'
import type { ReportListParams, ReportsService } from './reports.service'

/**
 * Hiện thực kết nối HTTP thật tới backend Moderation Service (OpenAPI: /api/v1/moderation/reports).
 */
export const httpReportsService: ReportsService = {
  list(params?: ReportListParams, opts?) {
    return moderationHttp
      .get<Paginated<ReportListItem>>('/reports', {
        params,
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  summary(opts?) {
    return moderationHttp
      .get<ReportSummary>('/reports/summary', {
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  get(id, opts?) {
    return moderationHttp
      .get<ReportDetail>(`/reports/${id}`, {
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },

  resolve(id, input, opts?) {
    return moderationHttp
      .post<ResolveReportResult>(`/reports/${id}/resolve`, input, {
        signal: opts?.signal,
      })
      .then((r) => r.data)
  },
}
