import type { Spot } from '../types/travel';
import { getSoyaBusGeometry, SOYA } from '../data/soya-route';
import type { TspOptimizationResult } from '../types/store';

const EARTH_RADIUS_KM = 6371;
const RAD_PER_DEGREE = Math.PI / 180;
const DISTANCE_EPSILON = 1e-9;

interface RouteOptions {
  keepStart?: boolean;
  keepEnd?: boolean;
}

interface Route {
  ids: string[];
  km: number;
}

interface RouteCandidates {
  original: Route;
  choices: Route[];
}

interface RouteChain {
  day: number;
  route: Route;
  km: number;
  transferKm: number;
  prev: RouteChain | null;
}

interface MultiDayOptimizationResult {
  updates: {
    day: number;
    orderedPoiIds: string[];
  }[];
  totalOriginalKm: number;
  totalOptimizedKm: number;
  savedKm: number;
  estimatedSavedMinutes: number;
}

type DistanceMatrix = Float64Array[];

function round2(value: number): number {
  return Number(value.toFixed(2));
}

/**
 * 使用 Haversine 公式计算大圆距离。
 * 经度差采用较短圆弧，兼容跨越国际日期变更线的坐标。
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const longitudeDelta = Math.abs(lng2 - lng1) % 360;
  const latitudeRadians = (lat2 - lat1) * RAD_PER_DEGREE;
  const longitudeRadians =
    Math.min(longitudeDelta, 360 - longitudeDelta) * RAD_PER_DEGREE;

  const sinLatitude = Math.sin(latitudeRadians / 2);
  const sinLongitude = Math.sin(longitudeRadians / 2);

  const haversine =
    sinLatitude * sinLatitude +
    Math.cos(lat1 * RAD_PER_DEGREE) *
      Math.cos(lat2 * RAD_PER_DEGREE) *
      sinLongitude *
      sinLongitude;

  const bounded = Math.min(1, Math.max(0, haversine));

  return (
    2 *
    EARTH_RADIUS_KM *
    Math.atan2(Math.sqrt(bounded), Math.sqrt(1 - bounded))
  );
}

function distanceBetween(a: Spot, b: Spot): number {
  const road = getSoyaBusGeometry(a, b);
  if (road) {
    let distance = 0;
    for (let i = 1; i < road.length; i++) {
      const [fromLat, fromLng] = road[i - 1]!;
      const [toLat, toLng] = road[i]!;
      distance += haversineKm(fromLat, fromLng, toLat, toLng);
    }
    return distance;
  }
  return haversineKm(a.lat, a.lng, b.lat, b.lng);
}

function hasValidCoordinates(spot: Spot | undefined): spot is Spot {
  return (
    spot !== undefined &&
    spot !== null &&
    Number.isFinite(spot.lat) &&
    Number.isFinite(spot.lng) &&
    Math.abs(spot.lat) <= 90 &&
    Math.abs(spot.lng) <= 180
  );
}

/**
 * 按首次出现顺序保留有效景点，同一景点可以在不同日期分别出现。
 */
function normalizePoiIds(
  poiIds: readonly string[],
  poiMap: Record<string, Spot>,
): string[] {
  const unique = new Set<string>();

  for (const id of poiIds) {
    if (
      typeof id !== 'string' ||
      id.trim().length === 0 ||
      unique.has(id) ||
      !Object.prototype.hasOwnProperty.call(poiMap, id)
    ) {
      continue;
    }

    if (hasValidCoordinates(poiMap[id])) {
      unique.add(id);
    }
  }

  return Array.from(unique);
}

function distanceOfValidOrder(
  ids: readonly string[],
  poiMap: Record<string, Spot>,
): number {
  let total = 0;

  for (let i = 1; i < ids.length; i += 1) {
    const from = poiMap[ids[i - 1]!]!;
    const to = poiMap[ids[i]!]!;
    total += distanceBetween(from, to);
  }

  return total;
}

/**
 * 按开放路径计算相邻景点之间的距离，不额外连接首尾。
 * 保留完整计算精度，供后续汇总使用。
 */
export function calculateRouteDistanceKm(
  poiIds: string[],
  poiMap: Record<string, Spot>,
): number {
  return distanceOfValidOrder(normalizePoiIds(poiIds, poiMap), poiMap);
}

/**
 * 分段累计通行时间，避免在交通方式切换时出现时间倒退。
 *
 * 首公里按步行 5 km/h 估计。
 * 1 至 15 公里按市内公交及轨道交通 25 km/h 估计。
 * 15 至 80 公里按区域铁路 65 km/h 估计。
 * 超过 80 公里的部分按特急及新干线综合速度 155 km/h 估计。
 */
export function estimateTravelMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return 0;
  }

  const walking = Math.min(distanceKm, 1);
  const urban = Math.min(Math.max(distanceKm - 1, 0), 14);
  const regional = Math.min(Math.max(distanceKm - 15, 0), 65);
  const intercity = Math.max(distanceKm - 80, 0);

  return round2(
    60 * (walking / 5 + urban / 25 + regional / 65 + intercity / 155),
  );
}

function buildDistanceMatrix(
  ids: readonly string[],
  poiMap: Record<string, Spot>,
): DistanceMatrix {
  const matrix = ids.map(() => new Float64Array(ids.length));

  for (let i = 0; i < ids.length; i += 1) {
    const a = poiMap[ids[i]!]!;

    for (let j = 0; j < i; j += 1) {
      const b = poiMap[ids[j]!]!;
      const distance = distanceBetween(a, b);

      matrix[i]![j] = distance;
      matrix[j]![i] = distance;
    }
  }

  return matrix;
}

/**
 * 最近邻构造。锁定的终点在构造过程中不参与候选，最后追加。
 */
function nearestNeighbor(
  matrix: DistanceMatrix,
  start: number,
  reservedEnd: number,
): number[] {
  const visited = new Uint8Array(matrix.length);
  const path = [start];

  visited[start] = 1;

  if (reservedEnd >= 0) {
    visited[reservedEnd] = 1;
  }

  let current = start;

  for (;;) {
    const row = matrix[current]!;
    let nearest = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (let candidate = 0; candidate < row.length; candidate += 1) {
      const distance = row[candidate]!;

      if (!visited[candidate] && distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }

    if (nearest < 0) {
      break;
    }

    visited[nearest] = 1;
    path.push(nearest);
    current = nearest;
  }

  if (reservedEnd >= 0) {
    path.push(reservedEnd);
  }

  return path;
}

/**
 * 开放路径的最佳改进式 2-opt。
 * 路径区间反转只改变两条边界连接，首尾缺失的边按零计算。
 * 每轮采用收益最大的反转，直至不存在有效改进。
 */
function twoOpt(
  seed: readonly number[],
  matrix: DistanceMatrix,
  keepStart: boolean,
  keepEnd: boolean,
): number[] {
  const path = seed.slice();
  const first = keepStart ? 1 : 0;
  const last = path.length - (keepEnd ? 2 : 1);

  function edge(
    from: number | undefined,
    to: number | undefined,
  ): number {
    if (from === undefined || to === undefined) {
      return 0;
    }

    return matrix[from]![to]!;
  }

  for (;;) {
    let bestGain = DISTANCE_EPSILON;
    let bestLeft = -1;
    let bestRight = -1;

    for (let left = first; left < last; left += 1) {
      const before = path[left - 1];
      const firstPoint = path[left];

      for (let right = left + 1; right <= last; right += 1) {
        const lastPoint = path[right];
        const after = path[right + 1];

        const gain =
          edge(before, firstPoint) +
          edge(lastPoint, after) -
          edge(before, lastPoint) -
          edge(firstPoint, after);

        if (gain > bestGain) {
          bestGain = gain;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestLeft < 0) {
      return path;
    }

    while (bestLeft < bestRight) {
      const value = path[bestLeft]!;

      path[bestLeft] = path[bestRight]!;
      path[bestRight] = value;

      bestLeft += 1;
      bestRight -= 1;
    }
  }
}

/**
 * 构造候选路线。
 * 对首尾相同的路径只保留内部距离最短者。
 * 多日模式同时保留反向路线和不同端点约束下的局部最优路线。
 */
function buildRouteCandidates(
  poiIds: readonly string[],
  poiMap: Record<string, Spot>,
  options: RouteOptions,
  linked: boolean,
): RouteCandidates {
  const { keepStart = false, keepEnd = false } = options;
  const ids = normalizePoiIds(poiIds, poiMap);
  const count = ids.length;

  const original: Route = {
    ids,
    km: distanceOfValidOrder(ids, poiMap),
  };

  // The scheduled bus must return after the stop at the cape. Do not reverse
  // this day or collect both town stops first to save straight-line distance.
  if (count < 2 || (ids.includes(SOYA.cape) && ids.includes(SOYA.returnStop))) {
    return {
      original,
      choices: [original],
    };
  }

  const matrix = buildDistanceMatrix(ids, poiMap);
  const candidates = new Map<number, Route>();

  function register(path: readonly number[]): void {
    const first = path[0]!;
    const last = path[count - 1]!;
    const key = first * count + last;

    let km = 0;

    for (let i = 1; i < path.length; i += 1) {
      km += matrix[path[i - 1]!]![path[i]!]!;
    }

    const existing = candidates.get(key);

    if (existing && existing.km <= km) {
      return;
    }

    const order = path.map((index) => ids[index]!);

    candidates.set(key, {
      ids: order,
      km,
    });

    if (linked) {
      candidates.set(last * count + first, {
        ids: order.slice().reverse(),
        km,
      });
    }
  }

  const identity = ids.map((_, index) => index);

  register(identity);
  register(twoOpt(identity, matrix, keepStart, keepEnd));

  const reservedEnd = keepEnd ? count - 1 : -1;
  const startCount = keepStart ? 1 : count;

  for (let start = 0; start < startCount; start += 1) {
    if (start === reservedEnd) {
      continue;
    }

    const seed = nearestNeighbor(matrix, start, reservedEnd);

    register(twoOpt(seed, matrix, keepStart, keepEnd));

    if (linked) {
      register(twoOpt(seed, matrix, true, false));
      register(twoOpt(seed, matrix, true, true));
    }
  }

  return {
    original,
    choices: Array.from(candidates.values()),
  };
}

function summarizeDistances(
  originalKm: number,
  optimizedKm: number,
): Pick<
  TspOptimizationResult,
  | 'originalDistanceKm'
  | 'optimizedDistanceKm'
  | 'savedDistanceKm'
  | 'estimatedSavedMinutes'
> {
  const originalDistanceKm = round2(originalKm);
  const optimizedDistanceKm = round2(optimizedKm);

  const savedDistanceKm = round2(
    Math.max(0, originalDistanceKm - optimizedDistanceKm),
  );

  const estimatedSavedMinutes = round2(
    Math.max(
      0,
      estimateTravelMinutes(originalDistanceKm) -
        estimateTravelMinutes(optimizedDistanceKm),
    ),
  );

  return {
    originalDistanceKm,
    optimizedDistanceKm,
    savedDistanceKm,
    estimatedSavedMinutes,
  };
}

/**
 * 在所有允许的起点上运行最近邻构造和 2-opt。
 * 原顺序始终参与最终比较，等长时保留原顺序。
 */
export function optimizeRouteTsp(
  poiIds: string[],
  poiMap: Record<string, Spot>,
  options: RouteOptions = {},
): TspOptimizationResult {
  const { original, choices } = buildRouteCandidates(
    poiIds,
    poiMap,
    options,
    false,
  );

  let best = original;

  for (const candidate of choices) {
    if (candidate.km + DISTANCE_EPSILON < best.km) {
      best = candidate;
    }
  }

  return {
    originalOrder: original.ids.slice(),
    optimizedOrder: best.ids.slice(),
    ...summarizeDistances(original.km, best.km),
  };
}

function transferDistance(
  previous: Route,
  next: Route,
  poiMap: Record<string, Spot>,
): number {
  const fromId = previous.ids[previous.ids.length - 1];
  const toId = next.ids[0];

  if (fromId === undefined || toId === undefined) {
    return 0;
  }

  return distanceBetween(poiMap[fromId]!, poiMap[toId]!);
}

function isBetterChain(
  candidate: RouteChain,
  current: RouteChain | null | undefined,
): boolean {
  if (!current) {
    return true;
  }

  if (candidate.km !== current.km) {
    return candidate.km < current.km;
  }

  return candidate.transferKm < current.transferKm;
}

/**
 * 对每日候选路线执行动态规划。
 * 状态由当日终点区分，代价包含日内里程和连续日期之间的接驳里程。
 * 每个状态保留前驱，最终回溯得到完整行程。
 */
export function optimizeMultiDayRoute(
  days: { day: number; poiIds: string[] }[],
  poiMap: Record<string, Spot>,
): MultiDayOptimizationResult {
  const sortedDays = days.slice().sort((a, b) => a.day - b.day);

  let totalOriginal = 0;
  let previousOriginal: { day: number; route: Route } | null = null;
  let frontier: Array<RouteChain | null> = [null];

  for (const { day, poiIds } of sortedDays) {
    const { original, choices } = buildRouteCandidates(
      poiIds,
      poiMap,
      {},
      true,
    );

    if (previousOriginal && previousOriginal.day + 1 === day) {
      totalOriginal += transferDistance(
        previousOriginal.route,
        original,
        poiMap,
      );
    }

    totalOriginal += original.km;

    previousOriginal = {
      day,
      route: original,
    };

    const nextFrontier = new Map<string | undefined, RouteChain>();

    for (const route of choices) {
      const endId = route.ids[route.ids.length - 1];

      for (const prev of frontier) {
        const transfer =
          prev && prev.day + 1 === day
            ? transferDistance(prev.route, route, poiMap)
            : 0;

        const candidate: RouteChain = {
          day,
          route,
          prev,
          km: (prev?.km ?? 0) + transfer + route.km,
          transferKm: (prev?.transferKm ?? 0) + transfer,
        };

        if (isBetterChain(candidate, nextFrontier.get(endId))) {
          nextFrontier.set(endId, candidate);
        }
      }
    }

    frontier = Array.from(nextFrontier.values());
  }

  let best: RouteChain | null = null;

  for (const state of frontier) {
    if (state && isBetterChain(state, best)) {
      best = state;
    }
  }

  const updates: MultiDayOptimizationResult['updates'] = [];
  let cursor: RouteChain | null = best;

  while (cursor) {
    updates.push({
      day: cursor.day,
      orderedPoiIds: cursor.route.ids.slice(),
    });

    cursor = cursor.prev;
  }

  updates.reverse();

  const summary = summarizeDistances(totalOriginal, best?.km ?? 0);

  return {
    updates,
    totalOriginalKm: summary.originalDistanceKm,
    totalOptimizedKm: summary.optimizedDistanceKm,
    savedKm: summary.savedDistanceKm,
    estimatedSavedMinutes: summary.estimatedSavedMinutes,
  };
}
