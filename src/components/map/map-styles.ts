/**
 * Bộ cấu hình Google Maps Style tối giản (Light & Dark) giúp giảm nhiễu POI mặc định
 * để Heatmap và Marker bài viết trở thành tâm điểm thị giác.
 *
 * Lưu ý kỹ thuật của Google Maps JS API:
 * - Khi <Map> dùng `mapId` (bắt buộc cho AdvancedMarker), Google Maps sẽ bỏ qua prop `styles`
 *   phía client và ưu tiên Cloud-based Map Styling (nhưng vẫn hỗ trợ `colorScheme="DARK" | "LIGHT"`).
 * - Bạn có thể dùng 2 cấu hình dưới đây theo 1 trong 2 cách:
 *   1) Import trực tiếp JSON vào Google Cloud Console -> Map Styles (gắn với mapId).
 *   2) Nếu muốn áp dụng thuần phía client không qua Google Cloud: bỏ `mapId`, truyền `styles={...}`
 *      vào <Map>, và thay AdvancedMarker bằng OverlayView/Marker.
 */

export const MAP_STYLE_LIGHT_MINIMAL: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#f5f6f8' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5b6472' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#ffffff' }, { weight: 3 }] },

  // Ẩn toàn bộ POI thương mại, y tế (chữ H đỏ), trường học, tôn giáo, chính quyền để tránh rối & trùng màu marker
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.government', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },

  // Công viên: giữ nền xanh dịu để định hướng, ẩn icon cây xanh
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e4efe7' }] },
  { featureType: 'poi.park', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#5c7c66' }] },

  // Giao thông công cộng: ẩn icon chữ M/xe buýt dày đặc
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#7a8494' }] },

  // Đường xá trung tính, tắt biển báo quốc lộ/cao tốc (CT37, AH13, DT70A...)
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e5e7eb' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#e2e8f0' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#cbd5e1' }] },
  { featureType: 'road.highway', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#8a94a6' }] },

  // Mặt nước xanh pastel dịu (Hồ Tây, Hồ Gươm, Sông Hồng)
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#d8eaf8' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#6b8fae' }] },
]

export const MAP_STYLE_DARK_MINIMAL: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#161b26' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f131c' }, { weight: 3 }] },

  // Ẩn POI rác trên nền tối để Heatmap vàng-cam-đỏ phát sáng nổi bật
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.government', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },

  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2726' }] },
  { featureType: 'poi.park', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#64857a' }] },

  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },

  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#222938' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1b2130' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#273043' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road.highway', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },

  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4c6d8a' }] },
]

/** Dark mode giữ nguyên các POI mặc định của Google Maps (khi người dùng bật lại POI) */
export const MAP_STYLE_DARK_WITH_POI: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#161b26' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f131c' }, { weight: 3 }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2726' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#222938' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1b2130' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#273043' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4c6d8a' }] },
]
