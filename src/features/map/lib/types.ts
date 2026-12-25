import type { GeoPoint, LatLngBounds, MapViewState } from '@/components/map/map-types'

export type { GeoPoint, LatLngBounds, MapViewState }

export type Uuid = string
export type IsoDateTime = string
export type PageResponse<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export type RadiusKm = 1 | 3 | 5 | 10
export type CenterSource = 'GPS' | 'LAST_KNOWN' | 'PICKED' | 'DEFAULT'
export type MapScope = {
  center: GeoPoint
  radiusKm: RadiusKm
  source: CenterSource
}

export type StatsWindow = '1d' | '7d' | '30d'
export type TimePreset = '3h' | '1d' | '7d' | '30d'
export type TimeFilterValue =
  | { kind: 'all' }
  | { kind: 'preset'; preset: TimePreset }
  | { kind: 'date'; date: string }

export type TimeRange = {
  from?: IsoDateTime
  to?: IsoDateTime
}

export type MapPlace = {
  id: Uuid
  name: string
  locationType: string
  center: GeoPoint
  h3Index: string
  postCount: number
  trendScore: number
}

export type TrendingTopic = {
  name: string
  postCount: number
  score: number
  changePct?: number
}

export type PlaceCounts = {
  last1d: number
  last7d: number
  last30d: number
}

export type PlaceSummary = {
  place: MapPlace & { description?: string }
  counts: PlaceCounts
  trendingTopics: TrendingTopic[]
}

export type DensityQuery = {
  bounds: LatLngBounds
  resolution: number
  window: StatsWindow
}

export type DensityCell = {
  h3Index: string
  count: number
}

export type DensityResponse = {
  resolution: number
  window: StatsWindow
  cells: DensityCell[]
  maxCount: number
  totalPosts: number
  generatedAt: IsoDateTime
}

export type MapViewportQuery = {
  bounds: LatLngBounds
  zoom: number
  window: StatsWindow
  placeLimit?: number
  heatLimit?: number
  includePlaces?: boolean
}

export type MapViewportResponse = {
  places: MapPlace[]
  heatPoints: HeatPoint[]
  maxWeight: number
  totalPosts: number
  window: StatsWindow
  generatedAt: IsoDateTime
}

export type PlaceMarkersQuery = {
  bounds: LatLngBounds
  zoom: number
  limit: number
  window: StatsWindow
}

export type TopicMarker = {
  id: string
  placeId: Uuid
  placeName: string
  topic: string
  postCount: number
  score: number
  position: GeoPoint
}

export type TopicMarkersQuery = {
  bounds: LatLngBounds
  zoom: number
  limit: number
  window: StatsWindow
}

export type AuthorRef = {
  id: Uuid
  displayName: string
  avatarUrl?: string
}

export type PlaceRef = {
  id: Uuid
  name: string
}

export type PostCardData = {
  id: Uuid
  author: AuthorRef
  excerpt: string // ≤ 160 ký tự
  firstImageUrl?: string
  imageCount: number
  createdAt: IsoDateTime
  place: PlaceRef
  topics: string[]
  likeCount: number
  commentCount: number
}

export type PostDetail = Omit<PostCardData, 'excerpt' | 'firstImageUrl'> & {
  content: string
  imageUrls: string[]
  sharedPost?: PostCardData
  likedByMe: boolean
  savedByMe: boolean
}

export type CommentItem = {
  id: Uuid
  postId: Uuid
  author: AuthorRef
  content: string
  createdAt: IsoDateTime
  parentCommentId?: Uuid
  replyCount: number
}

export type PostSort = 'TRENDING' | 'NEWEST'

export type PlaceDetailResponse = {
  place?: MapPlace
  counts?: PlaceCounts
  posts: PageResponse<PostCardData>
}

export type PlacePostsQuery = {
  placeId: Uuid
  time: TimeFilterValue
  sort: PostSort
  topic?: string
  page: number
  pageSize: number
  includeSummary?: boolean
}

export type FeedScope =
  | { kind: 'place'; placeId: Uuid }
  | { kind: 'area'; center: GeoPoint; radiusKm: RadiusKm }

export type TopicFeedQuery = {
  topic: string
  scope: FeedScope
  time: TimeFilterValue
  sort: PostSort
  page: number
  pageSize: number
}

export type SearchKind = 'POST' | 'PLACE'

export type MapSearchQuery = {
  q: string
  scope?: { placeId?: Uuid; center?: GeoPoint; radiusKm?: RadiusKm }
  time: TimeFilterValue
  kinds: SearchKind[]
  page: number
  pageSize: number
}

export type PostHit = { kind: 'POST' } & PostCardData
export type PlaceHit = { kind: 'PLACE'; id: Uuid; name: string; locationType: string; center: GeoPoint; postCount: number }

export type SearchResponse = {
  q: string
  posts: PageResponse<PostHit>
  places: PlaceHit[]
}

export type PublicProfile = {
  id: Uuid
  displayName: string
  avatarUrl?: string
  bio: string
  followerCount: number
  followingCount: number
  postCount: number
}

export type DensityMode = 'HEATMAP' | 'HEX'

export type HeatPoint = {
  position: GeoPoint
  weight: number
}

export type HeatPointsQuery = {
  bounds: LatLngBounds
  zoom: number
  window: StatsWindow
  limit: number
}

export type HeatPointsResponse = {
  points: HeatPoint[]
  maxWeight: number
  totalPosts: number
  window: StatsWindow
  generatedAt: IsoDateTime
}

type HasKey<T, K extends string> = K extends keyof T ? true : false
type Expect<T extends true> = T
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false

export type _NoGeoOnPost = Expect<
  HasKey<PostCardData, 'latitude' | 'longitude' | 'location' | 'coordinate'> extends false ? true : false
>
export type _NoGeoOnPostDetail = Expect<
  HasKey<PostDetail, 'latitude' | 'longitude' | 'location' | 'coordinate'> extends false ? true : false
>
export type _HeatPointShape = Expect<Equal<keyof HeatPoint, 'position' | 'weight'>>
