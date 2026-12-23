import { apiClient } from '@/lib/api-client'
import type {
  MapSearchQuery,
  MapViewportQuery,
  MapViewportResponse,
  PlaceDetailResponse,
  PlacePostsQuery,
  SearchResponse,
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
