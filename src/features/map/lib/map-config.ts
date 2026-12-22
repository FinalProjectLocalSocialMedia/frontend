export const MAP_CONFIG = {
  DEFAULT_CENTER: { latitude: 21.0285, longitude: 105.8542 }, // Toạ độ mặc định (Hà Nội)
  RADIUS_OPTIONS_KM: [1, 3, 5, 10] as const,
  DEFAULT_RADIUS_KM: 3,
  MIN_ZOOM: 9,
  MAX_ZOOM: 19,
  DENSITY_RES_BANDS: [
    { minZoom: 9, res: 6 },
    { minZoom: 11, res: 7 },
    { minZoom: 13, res: 8 },
  ],
  STORED_H3_RESOLUTION: 8,
  PLACE_MARKER_MIN_ZOOM: 12,
  MAX_CELLS: 1500,
  MAX_PLACE_MARKERS: 60,
  MIN_POSTS_PER_CELL: 0, // hiển thị số lượng bài thật
  FETCH_DEBOUNCE_MS: 250,
  STALE_TIME_MS: 60_000,
  GC_TIME_MS: 300_000,
  VIEWPORT_PADDING: 0.25,
  DENSITY_MODE_DEFAULT: 'HEATMAP' as 'HEATMAP' | 'HEX',
  HEATMAP: {
    RADIUS_METERS: 520, // Bán kính ảnh hưởng ≈ cạnh ô H3 res 8; đổi sang pixel theo zoom 
    RADIUS_PX_MIN: 36, // Bán kính gọn ở zoom lớn (zoom >= 17)
    RADIUS_PX_MAX: 70, // Bán kính rộng ở zoom nhỏ (zoom <= 9) để nhìn bao quát rõ
    INTENSITY: 1.4, // Độ sáng mặc định ở zoom lớn (>= 14)
    INTENSITY_LOW_ZOOM: 3.4, // Tăng độ nổi bật ở zoom nhỏ (9–11) để kéo các cụm 30–78 lên cam/đỏ mà vẫn kẹp đỉnh ở 1.0
    INTENSITY_MAX: 4.5, // Trần cường độ tối đa khi có ngoại lệ mạnh
    THRESHOLD: 0.03, // Ngưỡng cắt dưới (tỷ lệ theo maxTexture)
    DEBOUNCE_MS: 250, // debounceTimeout của HeatmapLayer
    MAX_POINTS: 3000,
    WEIGHT_TRANSFORM: 'log1p' as const, // Nén logarit ln(1 + w) để điểm cực nóng không dìm mất các điểm vừa
    // Thang màu tăng alpha để hiển thị rõ trên nền bản đồ ở cả zoom nhỏ lẫn zoom lớn (RGBA)
    COLOR_RANGE: [
      [255, 255, 178, 0],
      [254, 227, 145, 105],
      [254, 196, 79, 145],
      [254, 153, 41, 180],
      [247, 104, 60, 210],
      [227, 74, 51, 235],
    ] as [number, number, number, number][],
  },
  HOTSPOT_DOT_MIN_ZOOM: 12, // Chấm hotspot (không tên) để vào modal từ zoom thấp (10-12)
  HOTSPOT_DOT_LIMIT: 20,
  GPS_TIMEOUT_MS: 4000,
} as const
