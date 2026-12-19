import { apiClient } from '@/lib/api-client'
import type {
  DensityQuery,
  DensityResponse,
  HeatPointsQuery,
  HeatPointsResponse,
  MapPlace,
  MapSearchQuery,
  MapViewportQuery,
  MapViewportResponse,
  PageResponse,
  PlaceDetailResponse,
  PlaceMarkersQuery,
  PlacePostsQuery,
  PlaceSummary,
  PostCardData,
  SearchResponse,
  TopicFeedQuery,
  TopicMarker,
  TopicMarkersQuery,
  Uuid,
} from '../lib/types'
import type { MapService, RequestOptions, SearchService } from './map.service'

export const httpMapService: MapService = {
  async getViewport(q: MapViewportQuery, o?: RequestOptions): Promise<MapViewportResponse> {
    const response = await apiClient.get<MapViewportResponse>('/map/viewport', {
      params: {
        north: q.bounds.north,
        south: q.bounds.south,
        east: q.bounds.east,
        west: q.bounds.west,
        zoom: Math.floor(q.zoom),
        window: q.window,
        placeLimit: q.placeLimit ?? 60,
        heatLimit: q.heatLimit ?? 3000,
        includePlaces: q.includePlaces ?? true,
      },
      signal: o?.signal,
    })
    return response.data
  },

  // async getPlaceMarkers(q: PlaceMarkersQuery, o?: RequestOptions): Promise<MapPlace[]> {
  //   const viewport = await this.getViewport(
  //     {
  //       bounds: q.bounds,
  //       zoom: q.zoom,
  //       window: q.window,
  //       placeLimit: q.limit,
  //       heatLimit: 1,
  //       includePlaces: true,
  //     },
  //     o,
  //   )
  //   return viewport.places
  // },

  // async getHeatPoints(q: HeatPointsQuery, o?: RequestOptions): Promise<HeatPointsResponse> {
  //   const viewport = await this.getViewport(
  //     {
  //       bounds: q.bounds,
  //       zoom: q.zoom,
  //       window: q.window,
  //       placeLimit: 1,
  //       heatLimit: q.limit,
  //       includePlaces: false,
  //     },
  //     o,
  //   )
  //   return {
  //     points: viewport.heatPoints,
  //     maxWeight: viewport.maxWeight,
  //     totalPosts: viewport.totalPosts,
  //     window: viewport.window,
  //     generatedAt: viewport.generatedAt,
  //   }
  // },
  async getPlaceDetail(q: PlacePostsQuery, o?: RequestOptions): Promise<PlaceDetailResponse> {
    let timeParam: string | undefined = undefined
    let dateParam: string | undefined = undefined

    if (q.time.kind === 'preset') {
      timeParam = q.time.preset
    } else if (q.time.kind === 'date') {
      dateParam = q.time.date
    }

    const cleanTopic = q.topic ? q.topic.replace(/^#/, '').trim() : undefined

    const response = await apiClient.get<PlaceDetailResponse>(
      `/feed/locations/${q.placeId}/posts`,
      {
        params: {
          sort: q.sort,
          topic: cleanTopic || undefined,
          time: timeParam,
          date: dateParam,
          page: q.page,
          pageSize: q.pageSize,
          includeSummary: q.includeSummary ?? true,
        },
        signal: o?.signal,
      },
    )
    return response.data
  },

  // async getPlacePosts(q: PlacePostsQuery, o?: RequestOptions): Promise<PageResponse<PostCardData>> {
  //   const detail = await this.getPlaceDetail({ ...q, includeSummary: false }, o)
  //   return detail.posts
  // },

  // Phương thức dự phòng cho getDensity cũ nếu có nơi nào còn tham chiếu
  // async getDensity(q: DensityQuery, o?: RequestOptions): Promise<DensityResponse> {
  //   const heat = await this.getHeatPoints(
  //     {
  //       bounds: q.bounds,
  //       zoom: 14,
  //       window: q.window,
  //       limit: 1000,
  //     },
  //     o,
  //   )

  //   return {
  //     resolution: q.resolution,
  //     window: q.window,
  //     cells: heat.points.map((p) => ({
  //       h3Index: '',
  //       count: p.weight,
  //     })),
  //     maxCount: heat.maxWeight,
  //     totalPosts: heat.totalPosts,
  //     generatedAt: heat.generatedAt,
  //   }
  // },
}

export const httpSearchService: SearchService = {
  async search(q: MapSearchQuery, o?: RequestOptions): Promise<SearchResponse> {
    let timeParam: string | undefined = undefined
    let dateParam: string | undefined = undefined

    if (q.time.kind === 'preset') {
      timeParam = q.time.preset
    } else if (q.time.kind === 'date') {
      dateParam = q.time.date
    }

    const response = await apiClient.get<SearchResponse>('/map/search', {
      params: {
        q: q.q,
        placeId: q.scope?.placeId,
        lat: q.scope?.center?.latitude,
        lng: q.scope?.center?.longitude,
        radiusKm: q.scope?.radiusKm,
        time: timeParam,
        date: dateParam,
        kinds: q.kinds && q.kinds.length > 0 ? q.kinds.join(',') : undefined,
        page: q.page,
        pageSize: q.pageSize,
      },
      signal: o?.signal,
    })
    return response.data
  },
}


// export const httpFeedService: FeedService = {
//   async getTopicFeed(q: TopicFeedQuery, o?: RequestOptions): Promise<PageResponse<PostCardData>> {
//     if (q.scope.kind === 'place') {
//       return httpMapService.getPlacePosts(
//         {
//           placeId: q.scope.placeId,
//           topic: q.topic,
//           time: q.time,
//           sort: q.sort,
//           page: q.page,
//           pageSize: q.pageSize,
//         },
//         o,
//       )
//     }

//     return {
//       items: [],
//       page: q.page,
//       pageSize: q.pageSize,
//       total: 0,
//     }
//   },
// }
