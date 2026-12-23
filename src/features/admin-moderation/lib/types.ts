export type Uuid = string
export type IsoDateTime = string

export type UserStatus = 'ACTIVE' | 'LOCKED'
export type Role = 'ADMIN' | 'MODERATOR' | 'NORMAL_USER' | 'USER'
export type StaffRole = 'ADMIN' | 'MODERATOR'
export type ReportTargetType = 'POST' | 'COMMENT' | 'USER'
export type ReportStatus = 'PENDING' | 'RESOLVED' | 'REJECTED'
export type NotificationType =
  | 'LIKE'
  | 'COMMENT'
  | 'FOLLOW'
  | 'CHAT'
  | 'REPORT_RESULT'
  | 'WARNING'
  | 'ACCOUNT_LOCKED'
  | 'REPORT_CREATED'
export type InteractionType = 'VIEW' | 'LIKE' | 'COMMENT' | 'SHARE' | 'SAVE'
export type PostStatus = 'ACTIVE' | 'HIDDEN' | 'REMOVED'

export type GeoPoint = { latitude: number; longitude: number }

export type UserRef = { id: Uuid; displayName: string; email?: string; avatarUrl?: string; status?: UserStatus }
export type StaffRef = { id: Uuid; email: string; role: StaffRole }
export type Paginated<T> = { items: T[]; page: number; pageSize: number; total: number }

export type StaffActivityStats = {
  reportsResolved: number
  reportsRejected: number
  accountsLocked: number
  accountsWarned: number
  postsRemoved: number
  postsHidden: number
  commentsRemoved: number
  commentsHidden: number
}

export type AdminUserListItem = {
  id: Uuid
  role: Role
  status: UserStatus
  email?: string
  phoneNumber?: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  deletedAt?: IsoDateTime
  displayName: string
  avatarUrl?: string
  moderator?: { grantedAt: IsoDateTime; grantedByAdminId: Uuid }
  stats?: { posts: number; reportsAgainst: number; warnings: number }
  staffStats?: StaffActivityStats
}

export type SanctionType = 'WARN' | 'LOCK'
export type SanctionRecord = {
  id: Uuid
  userId: Uuid
  type: SanctionType
  reason: string
  reportId?: Uuid
  issuedBy: StaffRef
  issuedAt: IsoDateTime
  liftedAt?: IsoDateTime
  liftedBy?: StaffRef
  liftNote?: string
}
export type LockInfo = {
  sanctionId: Uuid
  reason: string
  lockedAt: IsoDateTime
  lockedBy: StaffRef
}
export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type AdminUserDetail = AdminUserListItem & {
  profile?: {
    bio: string
    dateOfBirth?: string
    gender: Gender
  }
  lock?: LockInfo
  sanctions?: SanctionRecord[]
}
export type CreateUserInput =
  | {
    role: 'NORMAL_USER'
    email: string
    password: string
    phoneNumber: string
    profile: {
      fullName: string
      avatarUrl?: string
      bio?: string
      dateOfBirth: string
      gender: Gender
    }
  }
  | { role: 'MODERATOR'; email: string; password: string; phoneNumber: string }
  | { role: 'ADMIN'; email: string; password: string; phoneNumber: string }
export type UpdateUserInput = Partial<{
  email: string
  phoneNumber: string
  profile: { fullName: string; avatarUrl: string; bio: string; dateOfBirth: string; gender: Gender }
}>
export type EvidenceAttachment = {
  evidenceType?: 'POST' | 'COMMENT'
  evidenceId?: Uuid
}
export type LockUserInput = { reason: string } & EvidenceAttachment
export type UnlockUserInput = { note?: string }
export type WarnUserInput = { message: string } & EvidenceAttachment

export type UserListParams = {
  q?: string
  role?: string
  status?: string
  includeDeleted?: boolean
  sort?: string
  page?: number
  pageSize?: number
}

export type FlaggedAccount = {
  user: UserRef & { status: UserStatus; role?: Role; email?: string }
  pendingReports: number
  totalReports: number
  warnings: number
  lock?: LockInfo
  lastActivityAt: IsoDateTime
}

export type FlaggedAccountsParams = {
  status?: UserStatus
  q?: string
  sort?: string
  page?: number
  pageSize?: number
}

export type ReportListItem = {
  id: Uuid
  targetType: ReportTargetType
  targetId: string
  reason: string
  status: ReportStatus
  reportedAt: IsoDateTime
  handledAt?: IsoDateTime
  reporter: UserRef
  targetSummary: { text?: string; owner?: UserRef }
  reportCount: number
}
export type PostTarget = {
  type: 'POST'
  id: Uuid
  status: PostStatus
  content: string
  media?: string
  createdAt: IsoDateTime
  author: UserRef & { status: UserStatus }
  location: { id: Uuid; name: string } & GeoPoint
  hashtags: string[]
  counts: { views: number; likes: number; comments: number; shares: number; saves: number }
  isShare: boolean
}
export type CommentTarget = {
  type: 'COMMENT'
  id: Uuid
  status: PostStatus
  postId: Uuid
  content: string
  media?: unknown
  createdAt: IsoDateTime
  author: UserRef & { status: UserStatus }
  parentCommentId?: Uuid
}
export type UserTarget = {
  type: 'USER'
  user: AdminUserListItem
  lock?: LockInfo
  recentPosts?: { id: Uuid; content: string; createdAt: IsoDateTime }[]
}
export type ReportTarget = PostTarget | CommentTarget | UserTarget
export type RelatedReportItem = {
  id: Uuid
  reporter: UserRef
  reason: string
  reportedAt: IsoDateTime
}

export type ReportDetail = ReportListItem & {
  resolutionNote?: string
  handledBy?: StaffRef
  otherReporters: UserRef[]
  relatedReports?: RelatedReportItem[]
  target: ReportTarget
  history: AuditLog[]
  sanctions?: SanctionRecord[]
}

export type ReportSummary = {
  content: { pending: number; resolved: number; rejected: number }
  user: { pending: number; resolved: number; rejected: number }
  pendingTotal: number
}

export type ModerationAction =
  | 'HIDE_CONTENT'
  | 'REMOVE_CONTENT'
  | 'WARN_USER'
  | 'LOCK_USER'
  | 'REJECT'
export type ResolveReportInput = {
  actions: ModerationAction[]
  resolutionNote?: string
  warning?: WarnUserInput
  lock?: LockUserInput
  resolveRelated?: boolean
}
export type ResolveReportResult = {
  reports: ReportListItem[]
  resolvedCount: number
  notifications: { reporters: number; owner: number }
  auditLogIds: Uuid[]
}

export type AuditAction =
  | 'REPORT_RESOLVED'
  | 'REPORT_REJECTED'
  | 'POST_REMOVED'
  | 'POST_HIDDEN'
  | 'POST_RESTORED'
  | 'COMMENT_REMOVED'
  | 'COMMENT_HIDDEN'
  | 'COMMENT_RESTORED'
  | 'USER_WARNED'
  | 'USER_LOCKED'
  | 'USER_UNLOCKED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_DELETED'
  | 'CONFIG_UPDATED'
  | 'LOCATION_CREATED'
  | 'LOCATION_UPDATED'
  | 'LOCATION_DELETED'
  | (string & {})
export type AuditLog = {
  id: Uuid
  actor: StaffRef
  action: AuditAction
  targetType: string
  targetId: string
  details: Record<string, unknown>
  ipAddress: string
  occurredAt: IsoDateTime
}

export type AppNotification = {
  id: Uuid
  recipientId: Uuid
  type: NotificationType
  content: string
  referenceTargetId: string
  isRead: boolean
  createdAt: IsoDateTime
}

export type AuthUser = { id: Uuid; email: string; role: StaffRole }
export type LoginInput = { email: string; password: string }

export type RequestOptions = { signal?: AbortSignal }

export type StatsRange = '7d' | '30d' | '90d'

export type PostStatsOverviewNewPosts = {
  today: number
  last7d: number
  last30d: number
}

export type PostStatsOverview = {
  totalPosts: number
  newPosts: PostStatsOverviewNewPosts
  growthPct: number
  activeAuthors: number
  totalViews?: number
  viewsInRange?: number
  viewsToday?: number
  viewsGrowthPct?: number
}

export type PostsTimePoint = {
  date: string
  count: number
  viewsCount?: number
}

export type PostStats = {
  overview: PostStatsOverview
  series: PostsTimePoint[]
}

export type TrendingHashtag = {
  hashtagId: Uuid
  name: string
  postCount: number
  previousPostCount: number
  changePct: number
}

export type TrendingPostCounts = {
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
}

export type TrendingPost = {
  id: Uuid
  content: string
  author: UserRef
  locationName: string
  createdAt: IsoDateTime
  counts: TrendingPostCounts
  score: number
}

export type InteractionWeight = { name: InteractionType; weight: number }

export type ReportCounts = {
  pendingCount: number
  totalCount: number
}

export type ContentMediaItem = {
  url: string
  type?: string
  thumbnailUrl?: string
}

export type AdminPostListItem = {
  id: Uuid
  content: string
  status: PostStatus
  hasMedia: boolean
  mediaCount: number
  sharedPost: boolean
  locationName: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  author: UserRef
  counts: TrendingPostCounts
  reports: ReportCounts
}

export type AdminPostDetail = {
  id: Uuid
  content: string
  status: PostStatus
  media: ContentMediaItem[]
  sharedPostId?: Uuid
  sharedPost?: {
    id: Uuid
    content: string
    status: PostStatus
    author: UserRef
    createdAt: IsoDateTime
  }
  locationName: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  author: UserRef
  counts: TrendingPostCounts
  reports: ReportCounts
}

export type AdminCommentItem = {
  id: Uuid
  postId: Uuid
  parentCommentId?: Uuid
  content: string
  media: ContentMediaItem[]
  status: PostStatus
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  author: UserRef
  likesCount: number
  repliesCount: number
  reports: ReportCounts
}

export type ContentActionResponse = {
  targetType: ReportTargetType
  targetId: Uuid
  previousStatus: PostStatus
  currentStatus: PostStatus
  auditLogId: Uuid
  actedAt: IsoDateTime
}

export type AdminPostListParams = {
  q?: string
  status?: PostStatus
  from?: string
  to?: string
  hasPendingReports?: boolean
  authorId?: string
  sort?: string
  page?: number
  pageSize?: number
}

export type AdminCommentListParams = {
  status?: PostStatus
  hasPendingReports?: boolean
  q?: string
  page?: number
  pageSize?: number
}

export type TrendingKeywordItem = {
  keyword: string
  score: number
  locationId?: Uuid
}

export type SpikeKeywordItem = {
  keyword: string
  score: number
  cur: number
  base: number
  ratio: number
}
