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
export const REVERSE_GEOCODE_THRESHOLD_METERS = 20

let tempAnchorPoint: GeoPoint | null = null

/**
 * Chuẩn hóa toạ độ GPS dùng cho queryKey của TanStack Query:
 * Nếu toạ độ mới cách toạ độ neo `tempAnchorPoint` chưa tới 20m thì giữ nguyên toạ độ neo cũ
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

export async function getPlaceFromGeoPoint(
  geoPoint: GeoPoint,
): Promise<ReverseGeocodeResponse> {
  const response = await postHttp.get<ReverseGeocodeResponse>(
    '/location/location/reverse-geocode',
    {
      params: {
        latitude: geoPoint.latitude,
        longitude: geoPoint.longitude,
      },
    },
  )
  return response.data
}
