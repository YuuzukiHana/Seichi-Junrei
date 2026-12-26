import type { Spot } from '@/types/travel';

/**
 * 跨扩库同一物理实体的非破坏性别名映射表（duplicateAliasId -> canonicalPoiId）。
 *
 * 设计原则：
 * 1. 严禁删除任何旧 ID 或基础 247 索引，保证历史分享码、本地存档与已排日程 100% 向后兼容；
 * 2. 始终以最早进入基础库（V1 247）或最核心的规范条目作为 canonicalPoiId；
 * 3. 地图标点、集章计数与去重检索使用 canonicalPoiId 合并，避免同址重复标点遮挡与双倍集章计数；
 * 4. 真正的「同址不同取景机位」（如大垣四季广场 vs 综合福祉会馆、大浦天主堂 vs 祈念坂、池袋太阳城天文馆 vs 屋顶水族馆）
 *    不列入本别名表，而通过 co-located 分组在地图中提供同址切换与防重叠微偏移。
 */
export const POI_ENTITY_ALIASES: Readonly<Record<string, string>> = {
  // 0m 精确重合（双扩库同时收录同一实体）
  'poi-culture-ginza-itoya': 'poi-classic-tokyo-ginza-itoya',
  'poi-culture-osaka-kaiyukan': 'poi-classic-osaka-kaiyukan',
  // 0.1m 重合（基础 V1 已有长崎鹤茶屋）
  'poi-gem-nagasaki-tsuruchan': 'poi-kyushu-nagasaki-tsuruchan',
  // 4m 重合（下北泽 Disk Union 同一店铺）
  'poi-gem-shimokitazawa-diskunion': 'poi-deep-diskunion-shimokita',
  // 9.4m 重合（基础 V1 已有小樽北一硝子三号馆）
  'poi-gem-otaru-kitaichi-hall': 'poi-hokkaido-otaru-kitaichi',
  // 10.8m 重合（上野国立西洋美术馆同一馆舍）
  'poi-culture-ueno-nmwa': 'poi-classic-tokyo-ueno-western-art',
  // 15.9m 重合（铫子犬吠埼灯塔同一灯塔）
  'poi-ml-inubosaki-lighthouse': 'poi-ocean-choshi-inubosaki-lighthouse',
  // 18.4m 重合（基础 V1 已有函馆朝市）
  'poi-r2-hakodate-morning-market': 'poi-hokkaido-hakodate-morning-market',
  // 23.6m 重合（东京中野百老汇同一商业体）
  'poi-ml-tokyo-nakano-broadway': 'poi-culture-nakano-broadway',
  // 36.7m 重合（名古屋港水族馆同一场馆）
  'poi-culture-nagoya-aquarium': 'poi-deep-nagoya-port-aquarium',
  // 44.8m 重合（基础 V1 已有函馆金森红砖仓库）
  'poi-gem-hakodate-kanemori': 'poi-hokkaido-hakodate-kanemori',
};

const REVERSE_ALIAS_MAP: Record<string, string[]> = {};
for (const [aliasId, canonicalId] of Object.entries(POI_ENTITY_ALIASES)) {
  if (!REVERSE_ALIAS_MAP[canonicalId]) {
    REVERSE_ALIAS_MAP[canonicalId] = [];
  }
  REVERSE_ALIAS_MAP[canonicalId]!.push(aliasId);
}

/** 将任意 POI ID 归一化为其物理实体的规范主 ID；非别名原样返回。 */
export function resolveCanonicalPoiId(poiId: string): string {
  return Object.prototype.hasOwnProperty.call(POI_ENTITY_ALIASES, poiId)
    ? POI_ENTITY_ALIASES[poiId]!
    : poiId;
}

/** 判断某 POI ID 是否为同一物理实体的兼容别名。 */
export function isAliasPoiId(poiId: string): boolean {
  return Object.prototype.hasOwnProperty.call(POI_ENTITY_ALIASES, poiId);
}

/** 返回某一规范实体关联的所有兼容别名 ID（含兼容读取历史存档）。 */
export function getEntityAliasIds(poiId: string): readonly string[] {
  const canonical = resolveCanonicalPoiId(poiId);
  return REVERSE_ALIAS_MAP[canonical] ?? [];
}

/** 获取某实体在集章簿中的所有等价键（规范 ID + 别名 ID），避免历史别名存档丢失或重复计数。 */
export function findStampEntryForPoi<T>(
  stamps: Readonly<Record<string, T>>,
  poiId: string,
): T | undefined {
  const canonical = resolveCanonicalPoiId(poiId);
  if (Object.prototype.hasOwnProperty.call(stamps, canonical)) {
    return stamps[canonical];
  }
  if (Object.prototype.hasOwnProperty.call(stamps, poiId)) {
    return stamps[poiId];
  }
  for (const aliasId of getEntityAliasIds(canonical)) {
    if (Object.prototype.hasOwnProperty.call(stamps, aliasId)) {
      return stamps[aliasId];
    }
  }
  return undefined;
}

/** 按物理实体去重统计已收集朱印数量（同一实体的规范 ID 与别名不重复计数）。 */
export function countUniqueEntityStamps<T>(
  stamps: Readonly<Record<string, T>>,
): number {
  const uniqueEntities = new Set<string>();
  for (const key of Object.keys(stamps)) {
    if (stamps[key] != null) {
      uniqueEntities.add(resolveCanonicalPoiId(key));
    }
  }
  return uniqueEntities.size;
}

export interface CoLocatedSpotInfo {
  /** 同址邻近（<= thresholdMeters）的其余独立取景点列表 */
  siblings: Spot[];
  /** 防标记完全重合的确定性微小视觉偏移（度），仅用于地图展示不改动原数据坐标 */
  displayLat: number;
  displayLng: number;
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

/**
 * 为地图上的不同取景点计算同址邻近组与防重叠微偏移。
 * 间距 <= thresholdMeters 的独立取景机位彼此互相记录为同址可切换兄弟点，并做约 14m 环形微散开，避免遮挡。
 */
export function buildCoLocatedMapLayout(
  spots: readonly Spot[],
  thresholdMeters = 35,
): Map<string, CoLocatedSpotInfo> {
  const result = new Map<string, CoLocatedSpotInfo>();
  const visited = new Set<string>();

  for (let i = 0; i < spots.length; i += 1) {
    const seed = spots[i]!;
    if (visited.has(seed.id)) continue;

    const cluster: Spot[] = [seed];
    visited.add(seed.id);

    for (let j = i + 1; j < spots.length; j += 1) {
      const candidate = spots[j]!;
      if (visited.has(candidate.id)) continue;
      if (
        haversineMeters(
          seed.lat,
          seed.lng,
          candidate.lat,
          candidate.lng,
        ) <= thresholdMeters
      ) {
        cluster.push(candidate);
        visited.add(candidate.id);
      }
    }

    if (cluster.length === 1) {
      result.set(seed.id, {
        siblings: [],
        displayLat: seed.lat,
        displayLng: seed.lng,
      });
    } else {
      const radiusDeg = 0.00014;
      cluster.forEach((member, idx) => {
        const angle = (2 * Math.PI * idx) / cluster.length;
        result.set(member.id, {
          siblings: cluster.filter((s) => s.id !== member.id),
          displayLat: member.lat + Math.sin(angle) * radiusDeg,
          displayLng: member.lng + Math.cos(angle) * radiusDeg,
        });
      });
    }
  }

  return result;
}
