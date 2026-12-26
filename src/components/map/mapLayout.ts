import type { MapFilterState } from '@/types/store';

export type HomeMapScope = 'day' | 'all';

const allLocations: MapFilterState = {
  categories: [],
  specialThemes: [],
  showEasterEggs: true,
  workId: null,
  region: 'all',
  onlyActiveDay: false,
};

// Homepage controls are independent of the itinerary editor's persisted filters.
export const homeFilters: Record<HomeMapScope, MapFilterState> = {
  all: allLocations,
  day: { ...allLocations, onlyActiveDay: true },
};

export interface ProjectedPoint<T> {
  x: number;
  y: number;
  value: T;
}

export interface MarkerGroup<T> {
  anchor: ProjectedPoint<T>;
  members: T[];
}

/**
 * Bucket world pixels, so dragging never regroups the markers. Check adjacent
 * buckets too: two pins on opposite sides of a grid line can still overlap.
 * Anchors stay on real points, and callers put the current day's stops first.
 */
export function groupMapPoints<T>(
  points: readonly ProjectedPoint<T>[],
  separation = 46,
): MarkerGroup<T>[] {
  const buckets = new Map<string, MarkerGroup<T>>();
  for (const point of points) {
    const column = Math.floor(point.x / separation);
    const row = Math.floor(point.y / separation);
    let nearest: MarkerGroup<T> | undefined;
    let distance = Infinity;
    for (let x = column - 1; x <= column + 1; x++) {
      for (let y = row - 1; y <= row + 1; y++) {
        const group = buckets.get(x + ',' + y);
        if (!group) continue;
        const dx = Math.abs(group.anchor.x - point.x);
        const dy = Math.abs(group.anchor.y - point.y);
        if (dx >= separation || dy >= separation) continue;
        const squared = dx * dx + dy * dy;
        if (squared < distance) {
          nearest = group;
          distance = squared;
        }
      }
    }
    if (nearest) {
      nearest.members.push(point.value);
    } else {
      buckets.set(column + ',' + row, { anchor: point, members: [point.value] });
    }
  }
  return Array.from(buckets.values());
}

/** Cache Storage is shared by all projects on a GitHub Pages origin. */
export async function retireLegacyTiles(storage: CacheStorage = window.caches): Promise<void> {
  const oldName = 'map-tiles-cache';
  if (!(await storage.has(oldName))) return;
  const cache = await storage.open(oldName);
  const entries = await cache.keys();
  const old = entries.filter(({ url }) =>
    /^https:\/\/[a-z]\.basemaps\.cartocdn\.com\/(?:rastertiles\/voyager|dark_all)\//i.test(url),
  );
  if (old.length === entries.length) {
    await storage.delete(oldName);
  } else {
    await Promise.all(old.map(request => cache.delete(request)));
  }
}

/** Small integer deltas, five decimals, latitude followed by longitude. */
export function decodeMapLine(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let offset = 0;
  let lat = 0, lng = 0;
  function readDelta(): number {
    let n = 0, shift = 0, chunk: number;
    do {
      chunk = encoded.charCodeAt(offset++) - 63;
      n |= (chunk & 31) << shift;
      shift += 5;
    } while (chunk >= 32);
    return n & 1 ? ~(n >>> 1) : n >>> 1;
  }
  while (offset < encoded.length) {
    lat += readDelta();
    lng += readDelta();
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

export interface LabelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Try each side of the anchor. Do not cover a pin, another name or controls. */
export function placeMapLabel(
  taken: LabelBox[],
  anchor: LabelBox,
  labelWidth: number,
  labelHeight: number,
  viewWidth: number,
  viewHeight: number,
): LabelBox | null {
  const middleX = anchor.x + (anchor.width - labelWidth) / 2;
  const middleY = anchor.y + (anchor.height - labelHeight) / 2;
  const right = anchor.x + anchor.width + 4, left = anchor.x - labelWidth - 4;
  const above = anchor.y - labelHeight - 4, below = anchor.y + anchor.height + 4;
  const candidates = [
    [right, middleY], [left, middleY], [middleX, below], [middleX, above],
    [right, above], [left, above], [right, below], [left, below],
  ];
  for (const [x, y] of candidates) {
    if (x < 6 || y < 5 || x + labelWidth > viewWidth - 6 || y + labelHeight > viewHeight - 5) continue;
    if (taken.some(box =>
      x < box.x + box.width + 3 && x + labelWidth + 3 > box.x &&
      y < box.y + box.height + 3 && y + labelHeight + 3 > box.y
    )) continue;
    const next = { x, y, width: labelWidth, height: labelHeight };
    taken.push(next);
    return next;
  }
  return null;
}
