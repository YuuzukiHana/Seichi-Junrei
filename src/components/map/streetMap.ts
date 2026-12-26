import L from 'leaflet';
import outline from './japan-outline.json';
import { retireLegacyTiles } from './mapLayout';
import { createReferenceLayer, REFERENCE_CREDIT } from './localReference';

// https://operations.osmfoundation.org/policies/tiles/
// Only request the current viewport and honor the browser's HTTP cache.
const STREETS = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

// Public domain Natural Earth 1:10m, simplified Japan exterior rings.
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson
const OUTLINE_CREDIT =
  '<a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener noreferrer">Natural Earth</a>';

export type StreetStatus = 'loading' | 'ready' | 'partial' | 'offline';

export function mountStreetMap(map: L.Map, notify: (status: StreetStatus) => void) {
  const container = map.getContainer();
  const pane = map.createPane('scm-outline');
  pane.style.zIndex = '180';
  pane.style.pointerEvents = 'none';
  const coast = L.polygon(outline as L.LatLngTuple[][], {
    pane: 'scm-outline',
    className: 'scm-coastline',
    interactive: false,
    attribution: OUTLINE_CREDIT + ' · ' + REFERENCE_CREDIT,
    weight: 1.25,
    fillOpacity: .93,
  });
  const reference = createReferenceLayer(map);

  // Keep the data attribution legible, including on narrow split screens.
  map.attributionControl.setPrefix(false);

  let layer: L.TileLayer | null = null;
  let timeout: number | undefined;
  let fallbackTimer: number | undefined;
  let settle: number | undefined;
  let started = false;
  let disposed = false;
  let status: StreetStatus = 'loading';

  function setStatus(next: StreetStatus): void {
    if (disposed) return;
    if (next === 'offline' || next === 'partial') {
      if (!map.hasLayer(coast)) coast.addTo(map);
      reference.show(true);
    } else if (next === 'ready') {
      coast.remove();
      reference.show(false);
    }
    status = next;
    notify(next);
  }

  function removeStreets(): void {
    window.clearTimeout(timeout);
    window.clearTimeout(fallbackTimer);
    window.clearTimeout(settle);
    if (layer) {
      layer.remove();
      layer.off();
      layer = null;
    }
  }

  function useOutline(): void {
    if (disposed || !started) return;
    removeStreets();
    setStatus('offline');
  }

  function retry(manual = false): void {
    if (disposed || !started) return;
    if (!manual && !navigator.onLine) {
      useOutline();
      return;
    }
    removeStreets();
    setStatus('loading');
    const next = L.tileLayer(STREETS, {
      className: 'scm-streets',
      attribution: OSM_CREDIT,
      minZoom: 3,
      maxZoom: 19,
      noWrap: true,
      keepBuffer: 1,
      updateWhenIdle: true,
      updateWhenZooming: false,
      referrerPolicy: 'strict-origin-when-cross-origin',
    });
    layer = next;

    // Treat only the final visible viewport as a failure. Leaflet retains an
    // off-screen buffer during fast pans, and cancels obsolete zoom levels.
    const results = new Map<HTMLElement, { coords: L.Coords; ok: boolean }>();
    const checkViewport = () => {
      if (disposed || layer !== next) return;
      const zoom = map.getZoom();
      const bounds = map.getPixelBounds();
      let successes = 0, errors = 0;
      for (const { coords: { x, y, z }, ok } of results.values()) {
        if (z !== zoom || !bounds.intersects(L.bounds(
          [x * 256, y * 256], [x * 256 + 255, y * 256 + 255],
        ))) continue;
        if (ok) successes++;
        else errors++;
      }
      if (successes > 0) {
        // Preserve every successful tile, even if another request stalls.
        setStatus(errors > 0 || next.isLoading() ? 'partial' : 'ready');
      } else if (errors > 0 || next.isLoading()) {
        useOutline();
      }
    };
    next.on('loading', () => {
      window.clearTimeout(settle);
      window.clearTimeout(timeout);
      window.clearTimeout(fallbackTimer);
      // A slow connection should not leave the user with a blank viewport.
      // The reference layer stays behind every successful street tile.
      fallbackTimer = window.setTimeout(() => {
        if (layer === next && next.isLoading()) setStatus('partial');
      }, 1700);
      timeout = window.setTimeout(checkViewport, 9500);
    });
    next.on('tileerror', ({ tile, coords }) => {
      tile.style.visibility = 'hidden';
      results.set(tile, { coords, ok: false });
    });
    next.on('tileload', ({ tile, coords }) => results.set(tile, { coords, ok: true }));
    next.on('tileunload', ({ tile }) => results.delete(tile));
    const onSettled = () => {
      if (next.isLoading()) return;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(timeout);
      window.clearTimeout(settle);
      settle = window.setTimeout(checkViewport, 140);
    };
    next.on('load', onSettled);
    next.addTo(map);
    // Moving within the current tile buffer may produce no new load event.
    map.on('moveend', onSettled);
    next.once('remove', () => map.off('moveend', onSettled));
  }

  function restoreNetwork(): void {
    if (status === 'offline' || status === 'partial') retry();
  }

  function start(): void {
    if (disposed || started) return;
    started = true;
    observer?.disconnect();
    retry();
  }

  // Resolve the initial camera first. Hidden tabs and maps below the fold
  // should never trigger a second initial viewport or background tile traffic.
  const observer = typeof IntersectionObserver === 'undefined' ? null
    : new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) start();
      });
  observer?.observe(container);
  const frame = observer ? undefined : window.requestAnimationFrame(start);

  window.addEventListener('offline', useOutline);
  window.addEventListener('online', restoreNetwork);
  if ('caches' in window) {
    // Old CARTO error images were valid HTTP 200 responses and lived for 30 days.
    void retireLegacyTiles().catch(() => {
      // Browser privacy settings can disable Cache Storage. No legacy URL is reused.
    });
  }

  return {
    retry: () => retry(true),
    redraw: reference.schedule,
    dispose() {
      disposed = true;
      observer?.disconnect();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      window.removeEventListener('offline', useOutline);
      window.removeEventListener('online', restoreNetwork);
      removeStreets();
      coast.remove();
      reference.dispose();
    },
  };
}
