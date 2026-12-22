import type { RequestOptions } from '../lib/types'
import { httpShellService } from './shell.http'

export interface ShellService {
  pendingReportCount(o?: RequestOptions): Promise<number>
}

export const shellService: ShellService = httpShellService
