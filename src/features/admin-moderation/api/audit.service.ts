import type { AuditLog, IsoDateTime, Paginated, RequestOptions, Uuid } from '../lib/types'
import { httpAuditService } from './audit.http'

export type AuditLogListParams = {
  actorId?: Uuid
  action?: string
  from?: IsoDateTime
  to?: IsoDateTime
  page?: number
  pageSize?: number
}

export interface AuditService {
  list(p?: AuditLogListParams, o?: RequestOptions): Promise<Paginated<AuditLog>>
}

export const auditService: AuditService = httpAuditService
