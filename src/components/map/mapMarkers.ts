import L from 'leaflet';
import { resolveCanonicalPoiId } from '@/data/pois/entity-dedup';
import { getSoyaBusGeometry } from '@/data/soya-route';
import type { MapFilterState } from '@/types/store';
import type {
  DayPlan,
  Season,
  SpecialThemeId,
  Spot,
  SpotCategory,
  TransportLeg,
} from '@/types/travel';

export const CATEGORY_STYLE_MAP: Record<
  SpotCategory,
  { labelZh: string; color: string; bg: string; emoji: string }
> = {
  pilgrimage: {
    labelZh: '圣地巡礼',
    color: '#b44165',
    bg: '#fff0f4',
    emoji: '⭐',
  },
  nature: {
    labelZh: '自然山湖',
    color: '#167763',
    bg: '#e4f7ef',
    emoji: '🏞️',
  },
  sweets: {
    labelZh: '甜品芭菲',
    color: '#657b2c',
    bg: '#f2f6de',
    emoji: '🍨',
  },
  'ferris-wheel': {
    labelZh: '摩天轮',
    color: '#bb582e',
    bg: '#fff0e3',
    emoji: '🎡',
  },
  'night-view': {
    labelZh: '夜景星光',
    color: '#6951a9',
    bg: '#f1ebff',
    emoji: '🌃',
  },
  'private-onsen': {
    labelZh: '私汤温泉',
    color: '#b33e46',
    bg: '#ffedef',
    emoji: '♨️',
  },
  transit: {
    labelZh: '铁道渡轮',
    color: '#236b9d',
    bg: '#e5f3ff',
    emoji: '🚆',
  },
  suzuran: {
    labelZh: '铃兰特别线',
    color: '#227e78',
    bg: '#e5f8f5',
    emoji: '🔔',
  },
};

const CATEGORY_GLYPHS: Record<SpotCategory, string> = {
  pilgrimage: `
    <path d="M12 2.4 14.85 8.3 21.4 9.25 16.65 13.85 17.8 20.35 12 17.25 6.2 20.35 7.35 13.85 2.6 9.25 9.15 8.3Z"
      fill="currentColor" fill-opacity=".15"/>
    <path d="M12 5.8v3.3M10.2 10.9h3.6M12 12.7v1.7"/>
    <path d="M3 3.4v3M1.5 4.9h3M20 17.65v3.1M18.45 19.2h3.1" stroke-width="1.25"/>
  `,
  nature: `
    <circle cx="17.7" cy="5.1" r="2.35" fill="currentColor" fill-opacity=".26"/>
    <path d="m2 15 6.8-11 4.4 7.1 2.3-3.2 6.5 7.1Z" fill="currentColor" fill-opacity=".1"/>
    <path d="m5.9 8.75 2.1 1.1 1.35-1.1 1.8 1.15M11.5 13.7l1.7-2.6"/>
    <path d="M2.4 18.1q2.4-1.55 4.8 0t4.8 0 4.8 0 4.8 0M5.6 21q2-1.1 4 0t4 0 4 0"/>
  `,
  sweets: `
    <path d="M5.3 8.8h13.4l-2.3 5.5q-1 2.4-4.4 2.4t-4.4-2.4Z"
      fill="currentColor" fill-opacity=".14"/>
    <path d="M12 16.8v3.65M8.3 21.1h7.4M6.65 12.1q2.35-1.65 5.3 0t5.35 0"/>
    <path d="M6.4 8.5a3.25 3.25 0 0 1 5.7-3.1 3.2 3.2 0 0 1 5.55 3.1"/>
    <circle cx="11.85" cy="3.75" r="1.85" fill="currentColor" fill-opacity=".35"/>
    <path d="m16.2 6.05 2.75-4.1M18.15 6.9l2.75-4.1"/>
  `,
  'ferris-wheel': `
    <circle cx="12" cy="10.5" r="7.75" fill="currentColor" fill-opacity=".055"/>
    <path d="M12 2.75v15.5M4.25 10.5h15.5M6.5 5l11 11M6.5 16l11-11"
      stroke-width="1.15"/>
    <path d="m8.15 21.3 3.85-10.8 3.85 10.8M6.15 21.3h11.7"/>
    <circle cx="12" cy="10.5" r="1.75" fill="currentColor"/>
    <g fill="currentColor" stroke-width=".7">
      <rect x="10.6" y="1.2" width="2.8" height="2.5" rx=".8"/>
      <rect x="17.25" y="5" width="2.8" height="2.5" rx=".8"/>
      <rect x="17.25" y="12.85" width="2.8" height="2.5" rx=".8"/>
      <rect x="3.95" y="5" width="2.8" height="2.5" rx=".8"/>
      <rect x="3.95" y="12.85" width="2.8" height="2.5" rx=".8"/>
    </g>
  `,
  'night-view': `
    <path d="M10.2 2.3c-.4 4.7-2.7 7.3-7.7 8.1 5 .8 7.3 3.4 7.7 8.1.55-4.7 2.8-7.3 7.75-8.1-4.95-.8-7.2-3.4-7.75-8.1Z"
      fill="currentColor" fill-opacity=".22"/>
    <path d="M18.75 2.1v5.4M16.05 4.8h5.4M18.9 14.4v5.15M16.35 17h5.1"/>
    <path d="M2.2 21.4h19.6M4 21.1v-4.4h2.7v4.4M12.7 21.1v-3.7h2.4v3.7"
      stroke-width="1.3"/>
  `,
  'private-onsen': `
    <path d="M3.1 13.4c-1.25.85-1.9 1.8-1.9 2.85 0 2.85 4.85 5.15 10.8 5.15s10.8-2.3 10.8-5.15c0-1.05-.65-2-1.9-2.85"/>
    <path d="M5.2 14.1c-1.5.6-2.15 1.3-2.15 2.1 0 1.5 4 2.75 8.95 2.75s8.95-1.25 8.95-2.75c0-.8-.65-1.5-2.15-2.1"/>
    <path d="M7.1 13.9c-4.3-4.5 3.15-5.95-.1-10.25M12.1 12.85C7.7 8.65 15.3 6.4 12 2.25M17.1 13.9c-4.3-4.5 3.15-5.95-.1-10.25"/>
  `,
  transit: `
    <rect x="2.25" y="2.65" width="11.7" height="12.3" rx="2.7"
      fill="currentColor" fill-opacity=".1"/>
    <path d="M2.55 9.5h11.1M8.1 5.25v4.1M5.6 5.15h5M4.85 15l-2.2 3.4M11.4 15l1.55 2.5M4.1 17.25h7.75"/>
    <circle cx="5.4" cy="12.1" r=".75" fill="currentColor"/>
    <circle cx="10.8" cy="12.1" r=".75" fill="currentColor"/>
    <path d="M14.1 12.7h7.65l-1.25 4.1-2.8 1.55-3.6-1.55M16.1 12.45V9.6h3.35v2.85M17.75 9.2V7"/>
    <path d="M2.5 20.4q2.3-1.5 4.6 0t4.6 0 4.6 0 4.6 0" stroke-width="1.4"/>
  `,
  suzuran: `
    <path d="M11.8 21.25C11.25 12.5 9.95 5.5 16.4 2.6M11.8 21.25C3.2 19.15 2.8 11.15 3.2 7.1c4.75 2.75 7.9 7.85 8.6 14.15Z"
      fill="currentColor" fill-opacity=".12"/>
    <path d="M12.1 21.1c2.85-2.2 5.7-5.15 8.3-9.5.4 5.5-2.7 9.05-8.3 9.5Z"
      fill="currentColor" fill-opacity=".16"/>
    <path d="M13.2 6.7q-2.6-3.8-5.65-.85M12.1 10.35q3.2-3.6 5.75-1.6M16.25 2.6q2.45-.95 3.85 1.5"/>
    <path d="M5.65 6.5q1.8-2 3.65 0l.85 2.45q-1.25 1.1-2.65.15-1.3.95-2.65-.15Z
      M16 9.5q1.8-2.1 3.6 0l.85 2.4q-1.3 1.1-2.65.15-1.35.95-2.65-.15Z
      M18.45 4.7q1.6-1.85 3.05 0l.7 2.1q-1.05.9-2.2.15-1.2.75-2.3-.15Z"
      fill="currentColor" fill-opacity=".17" stroke-width="1.25"/>
  `,
};

function isLibrarySpot(spot: Spot): boolean {
  return (
    spot.isEasterEgg ??
    (spot.works.length > 0 && spot.works.every((work) => work.tier >= 3))
  );
}

export function createSpotDivIcon(
  spot: Spot,
  options: {
    selected?: boolean;
    isDaySpot?: boolean;
    isStamped?: boolean;
    isDark?: boolean;
  } = {},
): L.DivIcon {
  const {
    selected = false,
    isDaySpot = false,
    isStamped = false,
    isDark = false,
  } = options;

  const category = CATEGORY_STYLE_MAP[spot.category];
  const egg = isLibrarySpot(spot);
  const paper = isDark ? '#172d40' : '#fffdf8';
  const ink = selected ? '#ffffff' : isDark ? category.bg : category.color;
  const face = selected ? category.color : isDark ? '#203b50' : category.bg;
  const edge = isDark ? category.bg : category.color;
  const accent = isDark ? '#ffd581' : '#df941d';
  const size = selected ? 46 : isDaySpot ? 40 : egg ? 31 : 35;
  const height = Math.round((size * 48) / 44);
  const anchorY = Math.round((height * (egg ? 21 : 45)) / 48);

  const pulse = selected
    ? `
      <g class="scm-marker-pulse" fill="none" stroke="${edge}" pointer-events="none">
        <circle cx="22" cy="21" r="19" stroke-width="2">
          <animate attributeName="r" values="17;31" dur="1.9s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values=".86;0" dur="1.9s" repeatCount="indefinite"/>
        </circle>
        <circle cx="22" cy="21" r="19" stroke-width="1.3">
          <animate attributeName="r" values="17;31" dur="1.9s" begin="-.95s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values=".75;0" dur="1.9s" begin="-.95s" repeatCount="indefinite"/>
        </circle>
      </g>`
    : '';

  const dayRing = isDaySpot
    ? `<circle cx="22" cy="21" r="19.65" fill="none" stroke="${accent}"
        stroke-width="2.1" stroke-dasharray="3.6 2.6" opacity=".98"/>`
    : '';

  const body = egg
    ? `
      <g opacity="${selected ? 1 : isDaySpot ? 0.93 : 0.79}">
        <path d="M22 1.3Q25.7 14.9 41.7 21Q25.7 27.1 22 40.7Q18.3 27.1 2.3 21Q18.3 14.9 22 1.3Z"
          fill="${paper}" stroke="${edge}" stroke-width="1.8"/>
        <path d="M22 4.5 38.5 21 22 37.5 5.5 21Z"
          fill="${face}" stroke="${edge}" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M35.7 3.3v7.8M31.8 7.2h7.8" stroke="${accent}" stroke-width="1.75"
          stroke-linecap="round"/>
      </g>`
    : `
      <path d="M22 45C19.8 42.3 4 31.55 4 20.8A18 18 0 1 1 40 20.8C40 31.55 24.2 42.3 22 45Z"
        fill="${paper}" stroke="${edge}" stroke-width="${selected ? 2.4 : 1.6}"
        stroke-linejoin="round"/>
      <circle cx="22" cy="20.8" r="14.85" fill="${face}" stroke="${edge}"
        stroke-width="${selected ? 1.8 : 1.05}"/>
      <path d="M18.7 37.85Q22 39.9 25.3 37.85" fill="none" stroke="${edge}"
        stroke-width="1.25" stroke-linecap="round" opacity=".8"/>`;

  const stamp = isStamped
    ? `
      <g transform="translate(35.5 7.3) rotate(-12)">
        <circle r="7.15" fill="${paper}"/>
        <circle r="6.1" fill="#cc3938" stroke="#a5292d" stroke-width=".75"/>
        <circle r="4.9" fill="none" stroke="#ffe8dc" stroke-width=".65" opacity=".9"/>
        <path d="m-2.8 .1 1.85 1.95 3.85-4.1" fill="none" stroke="#fff8ed"
          stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"/>
      </g>`
    : '';

  const glyphSize = egg ? 18.5 : 22.5;
  const glyphX = 22 - glyphSize / 2;
  const glyphY = 20.8 - glyphSize / 2;

  return L.divIcon({
    className: [
      'scm-map-marker',
      selected ? 'scm-map-marker-selected' : '',
      isDaySpot ? 'scm-map-marker-day' : '',
      egg ? 'scm-map-marker-egg' : '',
      isStamped ? 'scm-map-marker-stamped' : '',
    ]
      .filter(Boolean)
      .join(' '),
    iconSize: [size, height],
    iconAnchor: [size / 2, anchorY],
    popupAnchor: [0, -anchorY + 2],
    tooltipAnchor: [size / 2, -anchorY / 2],
    html: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 48"
        width="${size}" height="${height}" overflow="visible"
        aria-hidden="true" focusable="false"
        style="display:block;overflow:visible;filter:drop-shadow(0 2px 2px ${
          isDark ? 'rgba(0,0,0,.55)' : 'rgba(35,58,68,.27)'
        })">
        ${pulse}
        ${dayRing}
        ${body}
        <svg x="${glyphX}" y="${glyphY}" width="${glyphSize}" height="${glyphSize}"
          viewBox="0 0 24 24" overflow="visible" fill="none" color="${ink}"
          stroke="currentColor" stroke-width="1.65"
          stroke-linecap="round" stroke-linejoin="round">
          ${CATEGORY_GLYPHS[spot.category]}
        </svg>
        ${stamp}
      </svg>`,
  });
}

export function createVehicleDivIcon(
  mode: 'train' | 'ferry',
  bearingDeg: number,
  isDark: boolean,
): L.DivIcon {
  const angle = Number.isFinite(bearingDeg)
    ? ((bearingDeg % 360) + 360) % 360
    : 0;

  const outline = isDark ? '#eaf7ff' : '#173b51';
  const metal = isDark ? '#d7eaf1' : '#fffdf5';
  const windowColor = isDark ? '#18374e' : '#255773';
  const accent = mode === 'ferry' ? '#168fbf' : '#db5544';
  const glow = mode === 'ferry' ? '#4dd5ff' : '#ffbb65';

  const train = `
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 38v7M33 38v7M17 43h18M17 46h18" fill="none"
        stroke="${outline}" stroke-width="1.7" opacity=".74"/>
      <rect x="14.6" y="12" width="3" height="9.3" rx="1.4" fill="${outline}"/>
      <rect x="34.4" y="12" width="3" height="9.3" rx="1.4" fill="${outline}"/>
      <path d="M16.5 37V16.2Q16.5 6.5 26 3.6Q35.5 6.5 35.5 16.2V37Q35.5 40.8 31.4 40.8H20.6Q16.5 40.8 16.5 37Z"
        fill="${metal}" stroke="${outline}" stroke-width="1.8"/>
      <path d="M17.1 17.8h17.8v5H17.1Z" fill="${accent}"/>
      <path d="M19.2 14.8Q19.3 9.4 26 7.7Q32.7 9.4 32.8 14.8L31.5 17H20.5Z"
        fill="${windowColor}" stroke="${outline}" stroke-width=".85"/>
      <path d="m21.7 13.2 3.5-2.35M27.6 13.2l2.15-1.45"
        stroke="#c6ecff" stroke-width="1.05" opacity=".88"/>
      <rect x="19.6" y="24.7" width="12.8" height="11.7" rx="2.25"
        fill="#a7bfc9" stroke="${outline}" stroke-width=".85"/>
      <path d="M22.3 27.5h7.4M22.3 30.5h7.4M22.3 33.5h7.4"
        stroke="${windowColor}" stroke-width="1.35"/>
      <circle cx="19.45" cy="19.95" r="1.25" fill="#fff3a2"/>
      <circle cx="32.55" cy="19.95" r="1.25" fill="#fff3a2"/>
      <path d="M19.6 38.2h3M29.4 38.2h3" stroke="#dc413b" stroke-width="1.65"/>
      <path d="M26 3.7v3.1" stroke="${accent}" stroke-width="2"/>
    </g>`;

  const ferry = `
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M17.2 34.2Q13.5 41.5 6.6 45M34.8 34.2Q38.5 41.5 45.4 45"
        fill="none" stroke="#86e0ff" stroke-width="2.3" opacity=".9"/>
      <path d="M19 39.3Q17.4 44.2 12.5 48M33 39.3Q34.6 44.2 39.5 48"
        fill="none" stroke="#d1f4ff" stroke-width="1.65"/>
      <path d="M26 3Q36.6 10.3 38 24.4L35 39.2Q26 44 17 39.2L14 24.4Q15.4 10.3 26 3Z"
        fill="${metal}" stroke="${outline}" stroke-width="1.75"/>
      <path d="M15.2 24.2Q17.1 12.8 26 5.5Q34.9 12.8 36.8 24.2L33.5 37Q26 40.2 18.5 37Z"
        fill="${accent}" opacity=".96"/>
      <path d="M26 7.4v8.5M21.8 13.4l4.2 2.5 4.2-2.5"
        stroke="#e4f8ff" stroke-width="1.25" fill="none"/>
      <rect x="17.6" y="17.6" width="16.8" height="14.6" rx="2.4"
        fill="${metal}" stroke="${outline}" stroke-width="1.15"/>
      <rect x="19.7" y="19.6" width="12.6" height="4.1" rx="1.15"
        fill="${windowColor}"/>
      <path d="M23.9 19.9v3.5M28.1 19.9v3.5" stroke="#bfe7f7" stroke-width=".8"/>
      <rect x="23.1" y="25.85" width="5.8" height="9.5" rx="1.1"
        fill="#e76a4d" stroke="${outline}" stroke-width="1.05"/>
      <path d="M24.2 28.3h3.6" stroke="#fff4e3" stroke-width="1.2"/>
      <path d="M19.4 35.4h2.1M30.5 35.4h2.1" stroke="#fff8da" stroke-width="1.7"/>
    </g>`;

  return L.divIcon({
    className: `scm-vehicle scm-vehicle-${mode}`,
    iconSize: [54, 54],
    iconAnchor: [27, 27],
    html: `
      <svg xmlns="http://www.w3.org/2000/svg" width="54" height="54"
        viewBox="0 0 52 52" overflow="visible" aria-hidden="true" focusable="false"
        style="display:block;overflow:visible;filter:drop-shadow(0 2px 3px rgba(10,32,48,.42))">
        <circle cx="26" cy="26" r="23.2" fill="${glow}" opacity="${isDark ? '.22' : '.15'}"/>
        <circle cx="26" cy="26" r="21.1" fill="none" stroke="${glow}"
          stroke-width="1.15" opacity=".7"/>
        <g transform="rotate(${angle.toFixed(3)} 26 26)">
          ${mode === 'ferry' ? ferry : train}
        </g>
      </svg>`,
  });
}

export function hasValidCoordinates(spot: Spot): boolean {
  return (
    Number.isFinite(spot.lat) &&
    Number.isFinite(spot.lng) &&
    Math.abs(spot.lat) <= 85.05112878 &&
    Math.abs(spot.lng) <= 180
  );
}

function hasCategory(spot: Spot, category: SpotCategory): boolean {
  return (
    spot.category === category ||
    spot.secondaryCategories?.includes(category) === true
  );
}

function matchesTheme(spot: Spot, theme: SpecialThemeId): boolean {
  const tagged = spot.specialThemes?.includes(theme) === true;

  switch (theme) {
    case 'ferris-wheel':
      return tagged || hasCategory(spot, 'ferris-wheel') || !!spot.ferrisWheelMeta;
    case 'night-view':
      if (spot.nightViewMeta) return spot.nightViewMeta.isJapanTop3;
      return tagged || hasCategory(spot, 'night-view');
    case 'sweets-parfait':
      return tagged || hasCategory(spot, 'sweets') || !!spot.sweetsMeta;
    case 'private-onsen':
      return tagged || hasCategory(spot, 'private-onsen') || !!spot.onsenMeta;
    case 'suzuran':
      return tagged || hasCategory(spot, 'suzuran') || !!spot.suzuranMeta;
  }
}

/**
 * 同一维度内允许多选，区域、类别、专题、原作和日期之间取交集。
 * 已编入行程的地点保留在所属季节，彩蛋图层开关控制额外的库藏地点。
 */
export function filterMapSpots(
  spots: readonly Spot[],
  days: readonly DayPlan[],
  season: Season,
  selectedDay: number,
  filters: MapFilterState,
): Spot[] {
  const seasonIds = new Set<string>();
  const activeIds = new Set<string>();
  const seen = new Set<string>();

  for (const plan of days) {
    for (const item of plan.spots) {
      const canonicalId = resolveCanonicalPoiId(item.poiId);
      seasonIds.add(item.poiId);
      seasonIds.add(canonicalId);
      if (plan.day === selectedDay) {
        activeIds.add(item.poiId);
        activeIds.add(canonicalId);
      }
    }
  }

  return spots.filter((spot) => {
    if (!hasValidCoordinates(spot) || seen.has(spot.id)) return false;

    const planned = seasonIds.has(spot.id);
    const library = isLibrarySpot(spot);

    if (filters.onlyActiveDay && !activeIds.has(spot.id)) return false;
    if (!filters.showEasterEggs && library && !planned) return false;

    if (
      !planned &&
      !library &&
      spot.seasonSuitability &&
      spot.seasonSuitability !== 'all' &&
      spot.seasonSuitability !== season
    ) {
      return false;
    }

    if (filters.region !== 'all' && spot.region !== filters.region) {
      return false;
    }

    if (
      filters.categories.length > 0 &&
      !filters.categories.some((category) => hasCategory(spot, category))
    ) {
      return false;
    }

    if (
      filters.specialThemes.length > 0 &&
      !filters.specialThemes.some((theme) => matchesTheme(spot, theme))
    ) {
      return false;
    }

    if (
      filters.workId !== null &&
      !spot.works.some((work) => work.workId === filters.workId)
    ) {
      return false;
    }

    seen.add(spot.id);
    return true;
  });
}

export type JourneyMode = 'train' | 'ferry';

export interface JourneySegment {
  from: Spot;
  to: Spot;
  mode: JourneyMode;
  bearingDeg: number;
  distanceKm: number;
  start: number;
  end: number;
  mercatorFrom: number;
  mercatorTo: number;
  busPath?: { points: L.LatLngTuple[]; distances: number[] };
}

export interface JourneyDay {
  plan: DayPlan;
  stops: Spot[];
  segments: JourneySegment[];
  origin: Spot | null;
  core: Spot | null;
}

export interface JourneySample {
  position: L.LatLngTuple | null;
  segment: JourneySegment | null;
  mode: JourneyMode;
  bearingDeg: number;
  traveledPath?: L.LatLngTuple[];
}

export function spotCoordinates(spot: Spot): L.LatLngTuple {
  return [spot.lat, spot.lng];
}

export function clampJourneyProgress(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

interface IslandArea {
  name: RegExp;
  south: number;
  north: number;
  west: number;
  east: number;
}

const ISLAND_AREAS: IslandArea[] = [
  {
    name: /直島|直岛|naoshima/i,
    south: 34.43,
    north: 34.493,
    west: 133.951,
    east: 134.021,
  },
  {
    name: /男木島|男木岛|ogijima|ogishima/i,
    south: 34.413,
    north: 34.447,
    west: 134.044,
    east: 134.08,
  },
  {
    name: /女木島|女木岛|megijima|megishima/i,
    south: 34.375,
    north: 34.411,
    west: 134.025,
    east: 134.072,
  },
  {
    name: /小豆島|小豆岛|shodoshima|shoudoshima/i,
    south: 34.412,
    north: 34.575,
    west: 134.148,
    east: 134.397,
  },
  {
    name: /豊島|丰岛|teshima/i,
    south: 34.453,
    north: 34.51,
    west: 134.031,
    east: 134.116,
  },
  {
    name: /友[ヶケが之の]?島|友[之の]?岛|tomogashima/i,
    south: 34.26,
    north: 34.315,
    west: 134.997,
    east: 135.055,
  },
  {
    name: /礼文|禮文|rebun/i,
    south: 45.265,
    north: 45.502,
    west: 140.945,
    east: 141.103,
  },
  {
    name: /利尻|rishiri/i,
    south: 45.069,
    north: 45.262,
    west: 141.105,
    east: 141.353,
  },
];

function locationText(spot: Spot): string {
  return `${spot.city} ${spot.nameZh} ${spot.nameJa} ${spot.id}`.normalize('NFKC');
}

function islandIndex(spot: Spot): number {
  const geographical = ISLAND_AREAS.findIndex(
    (area) =>
      spot.lat >= area.south &&
      spot.lat <= area.north &&
      spot.lng >= area.west &&
      spot.lng <= area.east,
  );

  if (geographical >= 0) return geographical;

  const name = locationText(spot);
  if (
    /高松港|加太港|稚[内內]港|宇野港|takamatsu[-_ ]?port|kada[-_ ]?port|wakkanai[-_ ]?port/i.test(
      name,
    )
  ) {
    return -1;
  }

  return ISLAND_AREAS.findIndex((area) => {
    if (area.name.source.includes('teshima') && spot.region !== 'chugoku-shikoku') {
      return false;
    }
    return area.name.test(name);
  });
}

function tsugaruSide(spot: Spot): 'aomori' | 'hakodate' | null {
  if (
    spot.lat >= 40.63 &&
    spot.lat <= 41.02 &&
    spot.lng >= 140.47 &&
    spot.lng <= 141.01
  ) {
    return 'aomori';
  }
  if (
    spot.lat >= 41.68 &&
    spot.lat <= 42.04 &&
    spot.lng >= 140.48 &&
    spot.lng <= 141.04
  ) {
    return 'hakodate';
  }

  if (/函館|函馆|hakodate/i.test(spot.city)) return 'hakodate';
  if (/青森|aomori/i.test(spot.city)) return 'aomori';

  const name = locationText(spot);
  if (/函館|函馆|hakodate/i.test(name)) return 'hakodate';
  if (/青森|aomori/i.test(name)) return 'aomori';
  return null;
}

function crossesWater(from: Spot, to: Spot): boolean {
  const left = islandIndex(from);
  const right = islandIndex(to);
  if (left !== right) return true;
  if (left >= 0) return false;

  const source = tsugaruSide(from);
  const destination = tsugaruSide(to);

  return (
    source !== null &&
    destination !== null &&
    source !== destination
  );
}

function normalizeEndpoint(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/島/g, '岛')
    .replace(/館/g, '馆')
    .replace(/內/g, '内')
    .replace(/禮/g, '礼')
    .replace(/碼頭/g, '码头')
    .replace(/[\s・·,，.．/_\-()（）【】「」]/g, '')
    .replace(
      /(?:フェリーターミナル|フェリー乗り場|渡轮码头|渡船码头|客运码头|码头|港口|港|駅|车站|站|市|町|村|区)$/u,
      '',
    );
}

function matchesEndpoint(spot: Spot, endpoint: string): boolean {
  const target = normalizeEndpoint(endpoint);
  if (target.length < 2) return false;

  return [spot.city, spot.nameZh, spot.nameJa, spot.id].some((value) => {
    const candidate = normalizeEndpoint(value);
    return (
      candidate.length >= 2 &&
      (candidate === target ||
        candidate.includes(target) ||
        target.includes(candidate))
    );
  });
}

function matchesTransport(segment: JourneySegment, transport: TransportLeg): boolean {
  return (
    matchesEndpoint(segment.from, transport.from) &&
    matchesEndpoint(segment.to, transport.to)
  );
}

/**
 * 船班优先对应真实港口和离岛边界。
 * 缺少港口名称时，按交通顺序及跨越距离确定未匹配的船班。
 */
function assignFerrySegments(
  segments: JourneySegment[],
  transports: TransportLeg[],
  previousTransports: TransportLeg[],
): void {
  const first = segments[0];
  if (
    first &&
    previousTransports.some(
      (transport) =>
        transport.mode === 'ferry' && matchesTransport(first, transport),
    )
  ) {
    first.mode = 'ferry';
  }

  const used = new Set<JourneySegment>();
  const identifiedCrossing = segments.some((segment) => segment.mode === 'ferry');

  transports.forEach((transport, transportIndex) => {
    if (transport.mode !== 'ferry') return;

    let best: JourneySegment | undefined;
    let bestScore = -Infinity;

    segments.forEach((segment, index) => {
      if (used.has(segment)) return;

      const source = matchesEndpoint(segment.from, transport.from);
      const destination = matchesEndpoint(segment.to, transport.to);
      const geographical = segment.mode === 'ferry';
      const aligned =
        segments.length === transports.length && index === transportIndex;

      if (
        identifiedCrossing &&
        !geographical &&
        !source &&
        !destination &&
        !aligned
      ) {
        return;
      }

      let score = geographical ? 9 : 0;
      if (source) score += 5;
      if (destination) score += 5;
      if (source && destination) score += 8;
      if (aligned) score += 3;

      if (
        matchesEndpoint(segment.from, transport.to) &&
        !source
      ) {
        score -= 3;
      }
      if (
        matchesEndpoint(segment.to, transport.from) &&
        !destination
      ) {
        score -= 3;
      }

      score += Math.min(segment.distanceKm, 600) / 1000;

      if (score > bestScore) {
        bestScore = score;
        best = segment;
      }
    });

    if (best) {
      best.mode = 'ferry';
      used.add(best);
    }
  });
}

const RADIANS = Math.PI / 180;

function mercatorLatitude(latitude: number): number {
  return Math.asinh(Math.tan(latitude * RADIANS));
}

function segmentBetween(from: Spot, to: Spot): JourneySegment | null {
  const mercatorFrom = mercatorLatitude(from.lat);
  const mercatorTo = mercatorLatitude(to.lat);
  const east = (to.lng - from.lng) * RADIANS;
  const north = mercatorTo - mercatorFrom;

  if (Math.abs(east) < 1e-12 && Math.abs(north) < 1e-12) return null;

  const road = getSoyaBusGeometry(from, to);
  let busPath: JourneySegment['busPath'];
  if (road && road.length > 1) {
    const distances = [0];
    for (let i = 1; i < road.length; i++) {
      distances.push(distances[i - 1] + L.latLng(road[i - 1]).distanceTo(road[i]));
    }
    busPath = { points: road, distances };
  }
  const distanceKm = (busPath
    ? busPath.distances[busPath.distances.length - 1]
    : L.latLng(from.lat, from.lng).distanceTo(L.latLng(to.lat, to.lng))) / 1000;

  return {
    from,
    to,
    mode: crossesWater(from, to) ? 'ferry' : 'train',
    bearingDeg: (Math.atan2(east, north) / RADIANS + 360) % 360,
    distanceKm,
    start: 0,
    end: 1,
    mercatorFrom,
    mercatorTo,
    busPath,
  };
}

function coreSpot(stops: Spot[]): Spot | null {
  return (
    stops.find(
      (spot) =>
        hasCategory(spot, 'pilgrimage') &&
        spot.works.some((work) => work.tier === 1),
    ) ??
    stops.find((spot) => hasCategory(spot, 'pilgrimage')) ??
    stops.find((spot) => spot.works.some((work) => work.tier <= 2)) ??
    stops.find((spot) => hasCategory(spot, 'suzuran')) ??
    stops[0] ??
    null
  );
}

/**
 * 每日进度独立归一化为 0～1，跨日移动归入抵达日。
 * 路线以行程中的实际 POI 为节点，保留往返、折返和用户调整后的顺序。
 */
export function buildJourney(
  days: readonly DayPlan[],
  poiMap: Record<string, Spot>,
): JourneyDay[] {
  const ordered = [...days].sort((a, b) => a.day - b.day);
  const journey: JourneyDay[] = [];
  let previous: Spot | null = null;
  let previousTransports: TransportLeg[] = [];

  for (const plan of ordered) {
    const stops: Spot[] = [];

    for (const item of plan.spots) {
      const spot = poiMap[item.poiId];
      if (spot && hasValidCoordinates(spot)) stops.push(spot);
    }

    const origin: Spot | null = previous ?? stops[0] ?? null;
    let cursor: Spot | null = origin;
    const segments: JourneySegment[] = [];

    for (const stop of stops) {
      if (cursor) {
        const segment = segmentBetween(cursor, stop);
        if (segment) segments.push(segment);
      }
      cursor = stop;
    }

    assignFerrySegments(
      segments,
      plan.transports,
      previous ? previousTransports : [],
    );

    const weights = segments.map((segment) => {
      if (segment.busPath) segment.mode = 'train';
      const travel = Math.min(10, Math.sqrt(Math.max(0.25, segment.distanceKm)));
      return (1.15 + travel) * (segment.mode === 'ferry' ? 1.18 : 1);
    });

    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let elapsed = 0;

    segments.forEach((segment, index) => {
      segment.start = elapsed / totalWeight;
      elapsed += weights[index] ?? 0;
      segment.end =
        index === segments.length - 1 ? 1 : elapsed / totalWeight;
    });

    journey.push({
      plan,
      stops,
      segments,
      origin,
      core: coreSpot(stops),
    });

    if (stops.length > 0 && cursor) {
      previous = cursor;
      previousTransports = plan.transports;
    }
  }

  return journey;
}

/**
 * 在 Web Mercator 投影中插值，使车辆中心始终落在 Leaflet 绘制的线段上。
 */
export function sampleJourney(day: JourneyDay, progress: number): JourneySample {
  const value = clampJourneyProgress(progress);
  const segment =
    day.segments.find((item) => value < item.end) ??
    day.segments[day.segments.length - 1] ??
    null;

  if (!segment) {
    return {
      position: day.origin ? spotCoordinates(day.origin) : null,
      segment: null,
      mode: day.plan.transports.some((leg) => leg.mode === 'ferry')
        ? 'ferry'
        : 'train',
      bearingDeg: 0,
    };
  }

  const fraction = clampJourneyProgress(
    (value - segment.start) / Math.max(segment.end - segment.start, 1e-12),
  );

  if (segment.busPath) {
    const { points, distances } = segment.busPath;
    const at = fraction * distances[distances.length - 1];
    let i = 1;
    while (i < distances.length - 1 && distances[i] < at) i++;
    const a = points[i - 1], b = points[i];
    const t = (at - distances[i - 1]) / Math.max(1e-9, distances[i] - distances[i - 1]);
    const north = mercatorLatitude(b[0]) - mercatorLatitude(a[0]);
    const east = (b[1] - a[1]) * RADIANS;
    const position: L.LatLngTuple = [
      Math.atan(Math.sinh(mercatorLatitude(a[0]) + north * t)) / RADIANS,
      a[1] + (b[1] - a[1]) * t,
    ];
    return {
      position, segment, mode: segment.mode,
      bearingDeg: (Math.atan2(east, north) / RADIANS + 360) % 360,
      traveledPath: [...points.slice(0, i), position],
    };
  }

  let position: L.LatLngTuple;
  if (fraction <= 0) {
    position = spotCoordinates(segment.from);
  } else if (fraction >= 1) {
    position = spotCoordinates(segment.to);
  } else {
    const north =
      segment.mercatorFrom +
      (segment.mercatorTo - segment.mercatorFrom) * fraction;

    position = [
      Math.atan(Math.sinh(north)) / RADIANS,
      segment.from.lng + (segment.to.lng - segment.from.lng) * fraction,
    ];
  }

  return {
    position,
    segment,
    mode: segment.mode,
    bearingDeg: segment.bearingDeg,
  };
}
