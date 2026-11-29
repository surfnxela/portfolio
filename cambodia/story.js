/* Cambodia scrolling story — MapLibre + vanilla JS.
 * Original data must be supplied separately. The page never invents features.
 */
(() => {
  'use strict';
  const cfg = window.STORY_CONFIG;
  const alert = document.getElementById('data-alert');
  const title = document.getElementById('chapter-name');
  const labelByChapter = {
    intro: 'Phnom Penh · Cambodia', geography: 'Geography / river confluence',
    history: 'Historical water occurrence', event: 'Event flood / 15 Oct 2024',
    roads: 'Road network & exposure', health: 'Healthcare facilities',
    explore: 'Interactive layer explorer'
  };
  const chapterLayers = {
    intro: [], geography: ['aoi'], history: ['aoi', 'occurrence', 'permanent'],
    event: ['aoi', 'permanent', 'flood'],
    roads: ['aoi', 'flood', 'roads', 'exposed'],
    health: ['aoi', 'flood', 'health'],
    explore: ['aoi', 'occurrence', 'permanent', 'flood', 'roads', 'exposed', 'health']
  };
  const mapIds = {
    aoi: 'story-aoi-line', occurrence: 'story-occurrence', permanent: 'story-permanent',
    flood: 'story-flood', roads: 'story-roads', exposed: 'story-exposed', health: 'story-health'
  };
  const controls = [...document.querySelectorAll('input[data-layer]')];
  const loaded = new Set();
  let currentChapter = 'intro';
  let manualMode = false;

  // CARTO provides a hosted basemap. Replace the URL/provider if usage grows.
  // No Mapbox token is required. Attribution is displayed by MapLibre.
  const map = new maplibregl.Map({
    container: 'map',
    center: cfg.center,
    zoom: cfg.zoom,
    minZoom: 3,
    maxZoom: 17,
    attributionControl: false,
    style: {
      version: 8,
      sources: { basemap: {
        type: 'raster', tileSize: 256,
        tiles: ['https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'],
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> © <a href="https://carto.com/attributions">CARTO</a>'
      } },
      layers: [{ id: 'basemap', type: 'raster', source: 'basemap' }]
    }
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

  const vectorLayerStyle = {
    aoi: { type: 'line', paint: { 'line-color': '#f4f0e7', 'line-width': 2.4, 'line-dasharray': [3, 2], 'line-opacity': .9 } },
    roads: { type: 'line', paint: { 'line-color': '#9caea8', 'line-width': 1.2, 'line-opacity': .65 } },
    exposed: { type: 'line', paint: { 'line-color': '#e68b5a', 'line-width': 3.5, 'line-opacity': 1 } },
    health: { type: 'circle', paint: { 'circle-radius': 5, 'circle-color': '#f4f0e7', 'circle-stroke-width': 1.5, 'circle-stroke-color': '#172b2b' } }
  };
  const rasterOrder = ['occurrence', 'permanent', 'flood'];
  const vectorOrder = ['aoi', 'roads', 'exposed', 'health'];
  const allKeys = [...rasterOrder, ...vectorOrder];

  async function addVector(key) {
    const spec = cfg.geojson[key];
    if (!spec?.enabled) return;
    try {
      const response = await fetch(spec.url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (json.type !== 'FeatureCollection' && json.type !== 'Feature') {
        throw new Error('Expected a GeoJSON FeatureCollection or Feature');
      }
      map.addSource(`source-${key}`, { type: 'geojson', data: json });
      map.addLayer({ id: mapIds[key], source: `source-${key}`,
        ...vectorLayerStyle[key], layout: { visibility: 'none' } });
      loaded.add(key);
      if (key !== 'aoi') installPopup(key);
    } catch (error) { console.warn(`Could not load ${key}:`, error.message); }
  }

  function addRaster(key) {
    const spec = cfg.tiles[key];
    if (!spec?.enabled) return;
    map.addSource(`source-${key}`, {
      type: 'raster', tiles: [spec.url], tileSize: 256,
      minzoom: spec.minzoom, maxzoom: spec.maxzoom,
      bounds: spec.bounds // Optional WGS84 [west,south,east,north].
    });
    map.addLayer({ id: mapIds[key], type: 'raster', source: `source-${key}`,
      paint: { 'raster-opacity': spec.opacity ?? .85, 'raster-fade-duration': 0 },
      layout: { visibility: 'none' } });
    // For raster tiles, loaded means configured; missing tile files still yield 404s.
    loaded.add(key);
  }

  function installPopup(key) {
    const id = mapIds[key];
    map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
    map.on('click', id, (event) => {
      const f = event.features?.[0];
      if (!f) return;
      const rows = Object.entries(f.properties ?? {}).slice(0, 8);
      const popup = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = key === 'health' ? 'Healthcare location' : key === 'exposed' ? 'Exposed road feature' : 'Road feature';
      popup.append(heading);
      rows.forEach(([k, v]) => {
        const p = document.createElement('div');
        p.textContent = `${k}: ${String(v).slice(0, 130)}`;
        popup.append(p);
      });
      new maplibregl.Popup({ maxWidth: '310px' }).setLngLat(event.lngLat).setDOMContent(popup).addTo(map);
    });
  }

  function setVisibility(keys) {
    allKeys.forEach(key => {
      if (!loaded.has(key)) return;
      map.setLayoutProperty(mapIds[key], 'visibility', keys.includes(key) ? 'visible' : 'none');
    });
    controls.forEach(input => {
      input.disabled = !loaded.has(input.dataset.layer);
      input.checked = loaded.has(input.dataset.layer) && keys.includes(input.dataset.layer);
    });
  }
  function updateStatus() {
    if (loaded.size === 0) {
      alert.textContent = 'Basemap preview — export your GIS layers to activate the analysis.';
      alert.classList.remove('ready');
    } else {
      alert.textContent = `${loaded.size} GIS layer(s) configured. Use “Map layers” to explore. Check missing tile requests in the browser console.`;
      alert.classList.add('ready');
    }
  }
  function activateChapter(id) {
    if (id === currentChapter && !manualMode) return;
    currentChapter = id;
    title.textContent = labelByChapter[id] ?? 'Cambodia';
    document.querySelectorAll('.chapter').forEach(node => node.classList.toggle('is-active', node.dataset.chapter === id));
    if (!manualMode) setVisibility(chapterLayers[id] ?? []);
    const camera = cfg.views[id];
    if (camera) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) map.jumpTo(camera);
      else map.flyTo({ ...camera, speed: .65, essential: false });
    }
  }

  map.on('load', async () => {
    // Ordered raster -> vector composition, so lines/points stay visible.
    rasterOrder.forEach(addRaster);
    for (const key of vectorOrder) await addVector(key);
    setVisibility(chapterLayers[currentChapter]);
    updateStatus();
    activateChapter('intro');
    initScroll();
  });

  function initScroll() {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) activateChapter(visible.target.dataset.chapter);
    }, { root: null, rootMargin: '-18% 0px -18% 0px', threshold: [0, .2, .4, .6, .8] });
    document.querySelectorAll('.chapter').forEach(node => observer.observe(node));
  }

  document.getElementById('layer-toggle').addEventListener('click', event => {
    const button = event.currentTarget;
    const body = document.getElementById('layer-body');
    body.hidden = !body.hidden;
    button.setAttribute('aria-expanded', String(!body.hidden));
  });
  controls.forEach(input => input.addEventListener('change', () => {
    manualMode = true;
    setVisibility(controls.filter(c => c.checked).map(c => c.dataset.layer));
  }));
})();
