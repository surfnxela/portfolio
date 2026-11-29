/* CONFIGURE THE MAP HERE after exporting GIS layers from ArcGIS Pro.
 * Keep values false until files/tiles exist, then set them true.
 * This avoids presenting illustrative features as real analysis data.
 */
window.STORY_CONFIG = {
  // Center is for navigation ONLY, not an AOI extent or an analysis result.
  center: [104.9282, 11.5564],
  zoom: 9,
  // Chapter views are suggestions. Replace with your actual AOI bounds if useful.
  views: {
    intro:      { center: [104.9282, 11.5564], zoom: 8.3 },
    geography:  { center: [104.9282, 11.5564], zoom: 9.3 },
    history:    { center: [104.9282, 11.5564], zoom: 9.3 },
    event:      { center: [104.9282, 11.5564], zoom: 10.0 },
    roads:      { center: [104.9282, 11.5564], zoom: 10.2 },
    health:     { center: [104.9282, 11.5564], zoom: 9.7 },
    explore:    { center: [104.9282, 11.5564], zoom: 9.5 }
  },
  // Relative to cambodia/index.html. Filenames may be changed below.
  geojson: {
    aoi:       { enabled: false, url: './data/aoi.geojson' },
    roads:     { enabled: false, url: './data/roads.geojson' },
    exposed:   { enabled: false, url: './data/exposed_roads.geojson' },
    health:    { enabled: false, url: './data/healthcare.geojson' }
  },
  // XYZ TILES: tile scheme MUST be XYZ, not TMS. Use transparent RGBA PNG.
  // PNG flood/occurrence layers are for visual storytelling, not raster pixel queries.
  tiles: {
    occurrence: { enabled: false, url: './tiles/occurrence/{z}/{x}/{y}.png', minzoom: 7, maxzoom: 13, opacity: 0.80 },
    permanent:  { enabled: false, url: './tiles/permanent/{z}/{x}/{y}.png', minzoom: 7, maxzoom: 13, opacity: 0.75 },
    flood:      { enabled: false, url: './tiles/flood/{z}/{x}/{y}.png', minzoom: 7, maxzoom: 13, opacity: 0.85 }
  }
};
