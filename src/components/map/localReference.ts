import L from 'leaflet';
import roads from './local-roads.json';
import railway from './local-rail.json';
import { decodeMapLine, placeMapLabel, type LabelBox } from './mapLayout';

/**
 * 国土交通省「国土数値情報（鉄道・道路・行政区域データ）」を抽出・簡略化して作成。
 * CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
 * https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html
 * https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N13-2024.html
 * https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html
 * 2025 passenger lines and selected stations across Japan. 2024 roads from
 * meshes 5339 and 6841 focus on central Tokyo and northern Hokkaido.
 * The N03 municipal outline for 01214 refines the shore around Soya Bay.
 * Geometry is for orientation only. No downloaded raster tiles are included.
 */
export const REFERENCE_CREDIT =
  '<span lang="ja">国土交通省 ' +
  '<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html" target="_blank" rel="noopener noreferrer">鉄道</a>・' +
  '<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N13-2024.html" target="_blank" rel="noopener noreferrer">道路</a>・' +
  '<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html" target="_blank" rel="noopener noreferrer">区域</a>（加工）</span>' +
  '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>';

type Line = { name: string; level: number; points: L.LatLngTuple[]; bounds: L.LatLngBounds };
type Station = [rank: number, name: string, lat: number, lng: number];
type LabelType = 'stop' | 'city' | 'station' | 'rail' | 'sea' | 'road';

let lines: Line[] | undefined;

function getLines(): Line[] {
  if (lines) return lines;
  const result: Line[] = [];
  function append(encoded: string, level: number, name = '') {
    const points = decodeMapLine(encoded);
    result.push({ points, name, level, bounds: L.latLngBounds(points) });
  }
  for (const [kind, segments] of Object.entries(roads)) {
    for (const line of segments) append(line, -Number(kind));
  }
  for (const [kind, name, line] of railway.routes as [number, string, string][]) {
    append(line, kind, name);
  }
  lines = result;
  return lines;
}

const cities = new Set([
  '札幌', '稚内', '旭川', '函館', '青森', '秋田', '盛岡', '仙台', '山形', '福島',
  '新潟', '富山', '金沢', '長野', '東京', '横浜', '静岡', '名古屋', '京都', '大阪',
  '神戸', '岡山', '広島', '高松', '松山', '福岡', '博多', '熊本', '長崎', '鹿児島中央',
]);

function briefPlace(name: string, area: string, zoom: number): string {
  if (zoom < 7 && area) return area.replace(/[县府都]$/, '');
  if (zoom <= 13) {
    // Bus stop names include their destination after the separator. Only use
    // the actual location so a Wakkanai departure never takes the cape label.
    if (name.startsWith('宗谷岬')) return '宗谷岬';
    if (/^(JR\s*)?稚内/.test(name)) return '稚内';
    if (name.includes('池袋')) return '池袋';
    if (name.includes('下北泽')) return '下北泽';
    if (name.includes('涩谷')) return '涩谷';
  }
  const short = name.split(/[·・（(\/｜&]/)[0].trim();
  return short.length > 9 ? short.slice(0, 8) + '…' : short;
}

export function createReferenceLayer(map: L.Map) {
  const pane = map.createPane('scm-reference');
  pane.style.zIndex = '190';
  pane.style.pointerEvents = 'none';
  pane.setAttribute('aria-hidden', 'true');
  const surface = map.getContainer();
  const layer = L.DomUtil.create('div', 'scm-local-layer leaflet-zoom-hide', pane);
  const canvas = L.DomUtil.create('canvas', 'scm-local-lines', layer) as HTMLCanvasElement;
  const labelPane = map.createPane('scm-reference-names');
  labelPane.style.pointerEvents = 'none';
  labelPane.setAttribute('aria-hidden', 'true');
  const names = L.DomUtil.create('div', 'scm-local-labels leaflet-zoom-hide', labelPane);
  let active = false, disposed = false;
  let frame = 0;

  function draw() {
    frame = 0;
    if (!active || disposed) return;
    const { x: width, y: height } = map.getSize();
    const ctx = canvas.getContext('2d');
    if (!ctx || !width || !height) return;
    const origin = surface.getBoundingClientRect();
    const board = surface.closest<HTMLElement>('.scm-board');
    const dark = board?.dataset.dark === 'true';
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    layer.style.width = canvas.style.width = names.style.width = width + 'px';
    layer.style.height = canvas.style.height = names.style.height = height + 'px';
    const position = map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(layer, position);
    L.DomUtil.setPosition(names, position);
    // On partial failures only reveal names below missing tiles, never on
    // top of a working OpenStreetMap street label.
    labelPane.style.zIndex = board?.dataset.streets === 'offline' ? '440' : '195';
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const zoom = map.getZoom();
    const bounds = map.getBounds();
    const taken: LabelBox[] = [];
    const seen = new Set<string>();
    const nodes = document.createDocumentFragment();

    function boxFor(el: Element): LabelBox {
      const r = el.getBoundingClientRect();
      return { x: r.left - origin.left, y: r.top - origin.top, width: r.width, height: r.height };
    }

    function label(text: string, anchor: LabelBox, type: LabelType, japanese = false) {
      if (!text || seen.has(text) || taken.length > 220) return;
      const size = type === 'stop' ? 14 : type === 'city' ? 13 : 11;
      const w = Math.ceil(Array.from(text).reduce((n, char) => n + (char.charCodeAt(0) < 128 ? .7 : 1), 0) * size) + 12;
      const box = placeMapLabel(taken, anchor, w, size + 8, width, height);
      if (!box) return;
      const item = document.createElement('span');
      item.className = 'scm-local-label scm-local-' + type;
      item.textContent = text;
      if (japanese) item.lang = 'ja';
      item.style.left = Math.round(box.x) + 'px';
      item.style.top = Math.round(box.y) + 'px';
      item.style.width = w + 'px';
      item.style.height = box.height + 'px';
      item.style.fontSize = size + 'px';
      nodes.append(item);
      seen.add(text);
    }

    // Place names follow the actual Leaflet icon boxes, including the popup,
    // zoom/scale controls and source credits. Labels never absorb gestures.
    const pins: { rect: LabelBox; el: HTMLElement }[] = [];
    board?.querySelectorAll<HTMLElement>(
      '.leaflet-control, .scm-map-status, .scm-legend, .scm-empty, .scm-popup, .scm-map-marker, .scm-group, .scm-vehicle',
    ).forEach(el => {
      const rect = boxFor(el);
      if (rect.x > width || rect.y > height || rect.x + rect.width < 0 || rect.y + rect.height < 0) return;
      if (el.dataset.place) {
        rect.width += 5;
        rect.y -= 5;
        rect.height += 5;
        pins.push({ rect, el });
      }
      taken.push(rect);
    });
    pins.sort((a, b) => Number(!!b.el.dataset.stop) - Number(!!a.el.dataset.stop));
    for (const { rect, el } of pins) {
      label(briefPlace(el.dataset.place ?? '', el.dataset.area ?? '', zoom), rect,
        zoom < 7 ? 'city' : 'stop');
    }

    const pointAt = (lat: number, lng: number, size: number) => {
      const point = map.latLngToContainerPoint([lat, lng]);
      return { x: point.x - size / 2, y: point.y - size / 2, width: size, height: size };
    };

    const railNames: { name: string; anchor: LabelBox }[] = [];
    if (zoom >= 6) {
      const paths = new Map<number, Path2D>();
      for (const { name, points, bounds: pathBounds, level } of getLines()) {
        if (!bounds.intersects(pathBounds)) continue;
        if (level < 0 && zoom < (level === -1 ? 9 : level === -2 ? 11 : 14)) continue;
        if (level === 3 && zoom < 10 || level === 2 && zoom < 8) continue;
        let path = paths.get(level);
        if (!path) {
          path = new Path2D();
          paths.set(level, path);
        }
        let labelAnchor: LabelBox | undefined;
        for (let i = 0; i < points.length; i++) {
          const { x, y } = map.latLngToContainerPoint(points[i]);
          if (i === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
          if (name && !labelAnchor && x > 40 && y > 40 && x < width - 40 && y < height - 40) {
            labelAnchor = { x, y, width: 1, height: 1 };
          }
        }
        if (labelAnchor && zoom >= 10 && name.length <= 10) railNames.push({ name, anchor: labelAnchor });
      }
      function stroke(level: number, color: string, thickness: number, dash: number[] = []) {
        const path = paths.get(level);
        if (!path || !ctx) return;
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.stroke(path);
      }
      const bold = zoom >= 14;
      stroke(-3, dark ? '#536571' : '#ccd2c8', bold ? 2.6 : 1.2);
      stroke(-3, dark ? '#364d59' : '#fffefa', bold ? 1.6 : .7);
      stroke(-2, dark ? '#617680' : '#d6cdb5', bold ? 4 : 2.5);
      stroke(-2, dark ? '#4b6069' : '#fffdf3', bold ? 2.8 : 1.3);
      stroke(-1, dark ? '#736446' : '#e3bb7e', bold ? 6 : 3.4);
      stroke(-1, dark ? '#b68c56' : '#ffe5a5', bold ? 4 : 1.8);
      stroke(3, dark ? '#7892a0' : '#a8aaa1', zoom < 12 ? .65 : 1.25);
      stroke(2, dark ? '#9db6c5' : '#889893', zoom < 10 ? .9 : 2.1);
      stroke(2, dark ? '#385061' : '#fafbf7', .85, [4, 4]);
      stroke(1, dark ? '#80b8ca' : '#5396a8', zoom < 9 ? 1.1 : 1.8);
    }

    // Anchors near the cape mark the coastal road and Soya Bay, where the
    // railway ends at Wakkanai. No straight connection is drawn across water.
    if (zoom >= 8) {
      if (bounds.contains([45.45, 141.79])) label('宗谷湾', pointAt(45.45, 141.79, 0), 'sea');
      if (bounds.contains([45.40713, 141.80302])) label('国道 238', pointAt(45.40713, 141.80302, 0), 'road');
    }
    const maxNames = Math.min(60, Math.max(8, Math.round(width * height / 8200)));
    for (const [rank, name, lat, lng] of railway.stations as Station[]) {
      const city = cities.has(name);
      if (!city && (zoom < 8 || zoom < 10 && rank < 4 || zoom < 12 && rank < 2)) continue;
      if (!bounds.contains([lat, lng])) continue;
      const rect = pointAt(lat, lng, city ? 6 : 4);
      ctx.fillStyle = dark ? '#b5cfcd' : '#657e83';
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      if (seen.size >= maxNames || name.length > 9 || seen.has(name + '站')) continue;
      if (name === '渋谷' && seen.has('涩谷') || name === '下北沢' && seen.has('下北泽')) continue;
      label(name, rect, city || rank >= 5 ? 'city' : 'station', true);
    }
    for (const { name, anchor } of railNames) {
      if (seen.size >= maxNames + 3) break;
      label(name, anchor, 'rail', true);
    }
    names.replaceChildren(nodes);
  }

  function schedule() {
    if (active && !disposed && !frame) frame = window.requestAnimationFrame(draw);
  }
  map.on('moveend zoomend resize popupopen popupclose', schedule);
  return {
    show(next: boolean) {
      active = next;
      pane.hidden = !next;
      labelPane.hidden = !next;
      if (next) schedule();
    },
    schedule,
    dispose() {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      map.off('moveend zoomend resize popupopen popupclose', schedule);
      layer.remove();
      names.remove();
    },
  };
}
