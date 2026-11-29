import { haversineMeters } from '@/components/map/geo'
import { GeoPoint } from '../types/geo-point'
import { postHttp } from './http-client'

export interface ReverseGeocodeResponse {
  placeName: string
  formattedAddress: string
  placeId: string
  latitude: number
  longitude: number
}

/** Ngưỡng khoảng cách tối thiểu (100 mét) để gọi lại API reverse-geocode */
export const REVERSE_GEOCODE_THRESHOLD_METERS = 100

let tempAnchorPoint: GeoPoint | null = null
let tempCachedResult: ReverseGeocodeResponse | null = null
let tempInFlightPromise: Promise<ReverseGeocodeResponse> | null = null
let tempInFlightPoint: GeoPoint | null = null

/**
 * Chuẩn hóa toạ độ GPS dùng cho queryKey của TanStack Query:
 * Nếu toạ độ mới cách toạ độ neo `tempAnchorPoint` chưa tới 100m thì giữ nguyên toạ độ neo cũ
 * để TanStack Query tái sử dụng cache mà không tạo query mới.
 */
export function resolveReverseGeocodeAnchor(
  geoPoint: GeoPoint | null | undefined,
): GeoPoint | null {
  if (!geoPoint) return null
  if (
    tempAnchorPoint &&
    haversineMeters(tempAnchorPoint, geoPoint) < REVERSE_GEOCODE_THRESHOLD_METERS
  ) {
    return tempAnchorPoint
  }
  tempAnchorPoint = {
    latitude: geoPoint.latitude,
    longitude: geoPoint.longitude,
  }
  return tempAnchorPoint
}

/** Xoá cache tạm  */
export function clearReverseGeocodeCache(): void {
  tempAnchorPoint = null
  tempCachedResult = null
  tempInFlightPromise = null
  tempInFlightPoint = null
}

export async function getPlaceFromGeoPoint(
  geoPoint: GeoPoint,
): Promise<ReverseGeocodeResponse> {
  // 1. Nếu đã có kết quả cache trong phạm vi < 100m, trả về ngay lập tức
  if (
    tempAnchorPoint &&
    tempCachedResult &&
    haversineMeters(tempAnchorPoint, geoPoint) < REVERSE_GEOCODE_THRESHOLD_METERS
  ) {
    return tempCachedResult
  }

  // 2. Nếu đang có 1 request reverse-geocode đang bay cho vị trí < 100m (HomeFeed và CreatePostDialog gọi cùng lúc), dùng chung Promise
  if (
    tempInFlightPromise &&
    tempInFlightPoint &&
    haversineMeters(tempInFlightPoint, geoPoint) < REVERSE_GEOCODE_THRESHOLD_METERS
  ) {
    return tempInFlightPromise
  }

  const requestPoint: GeoPoint = {
    latitude: geoPoint.latitude,
    longitude: geoPoint.longitude,
  }
  tempInFlightPoint = requestPoint

  tempInFlightPromise = postHttp
    .get<ReverseGeocodeResponse>('/location/location/reverse-geocode', {
      params: {
        latitude: requestPoint.latitude,
        longitude: requestPoint.longitude,
      },
    })
    .then((response) => {
      tempAnchorPoint = requestPoint
      tempCachedResult = response.data
      return response.data
    })
    .finally(() => {
      tempInFlightPromise = null
      tempInFlightPoint = null
    })

  return tempInFlightPromise
}
