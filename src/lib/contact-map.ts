/** ILLC, Science Park 107, 1098 XG Amsterdam (OSM node). */
export const ILLC_MAP = {
  lat: 52.3553655,
  lon: 4.9501644,
  zoom: 13,
  minZoom: 8,
  maxZoom: 18,
  /** OSM raster tiles go to 19. Leaflet detectRetina lowers the layer max by 1. */
  tileMaxZoom: 19,
  image: 'assets/site/illc-map.jpg',
  width: 1536,
  height: 1024
} as const;
