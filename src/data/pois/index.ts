import type { RegionId, Spot, SuzuranExtract, WorkCatalogEntry } from '@/types/travel';
import { KANTO_POIS } from './kanto';
import { TOHOKU_POIS } from './tohoku';
import { CHUBU_POIS } from './chubu';
import { KANSAI_POIS } from './kansai';
import { CHUGOKU_SHIKOKU_POIS } from './chugoku-shikoku';
import { KYUSHU_POIS } from './kyushu';
import { HOKKAIDO_POIS } from './hokkaido';
import { DEEP_ANIME_EXPANSION_POIS } from './expansion-deep-anime';
import { OCEAN_AND_KYODAI_POIS } from './expansion-ocean-kyodai';
import { CULTURE_AND_CAMPUS_POIS } from './expansion-culture-campus';
import { ROUND2_CLASSICS_POIS } from './expansion-round2-classics';
import { HIDDEN_GEMS_POIS } from './expansion-hidden-gems';
import { MUSEUMS_AND_LIGHTHOUSES_POIS } from './expansion-museums-lighthouses';
import { MUSIC_PILGRIMAGE_POIS } from './expansion-music-pilgrimage';
import { WORKS_CATALOG } from '../works-catalog';
import suzuranRaw from '../suzuran-extract.json';
import {
  POI_ENTITY_ALIASES,
  buildCoLocatedMapLayout,
  countUniqueEntityStamps,
  findStampEntryForPoi,
  getEntityAliasIds,
  isAliasPoiId,
  resolveCanonicalPoiId,
} from './entity-dedup';

export {
  POI_ENTITY_ALIASES,
  buildCoLocatedMapLayout,
  countUniqueEntityStamps,
  findStampEntryForPoi,
  getEntityAliasIds,
  isAliasPoiId,
  resolveCanonicalPoiId,
};
export type { CoLocatedSpotInfo } from './entity-dedup';

/**
 * 严格保持原有 247 个基础 POI 及既定扩库顺序不变，仅在末尾按固定顺序追加 7 套实证扩库（共 500 条记录）。
 */
export const ALL_POIS: Spot[] = [
  ...KANTO_POIS,
  ...TOHOKU_POIS,
  ...CHUBU_POIS,
  ...KANSAI_POIS,
  ...CHUGOKU_SHIKOKU_POIS,
  ...KYUSHU_POIS,
  ...HOKKAIDO_POIS,
  ...DEEP_ANIME_EXPANSION_POIS,
  ...OCEAN_AND_KYODAI_POIS,
  ...CULTURE_AND_CAMPUS_POIS,
  ...ROUND2_CLASSICS_POIS,
  ...HIDDEN_GEMS_POIS,
  ...MUSEUMS_AND_LIGHTHOUSES_POIS,
  ...MUSIC_PILGRIMAGE_POIS,
];

/** 按物理实体去重后的 489 处独立地点（隐藏 11 条同实体兼容别名，同时 ALL_POIS 与 POI_MAP 保留全部旧 ID 兼容历史存档与分享码）。 */
export const PRIMARY_ENTITY_POIS: Spot[] = ALL_POIS.filter(
  (spot) => !isAliasPoiId(spot.id)
);

export const POIS_BY_REGION: Record<RegionId, Spot[]> = {
  kanto: ALL_POIS.filter((spot) => spot.region === 'kanto'),
  tohoku: ALL_POIS.filter((spot) => spot.region === 'tohoku'),
  chubu: ALL_POIS.filter((spot) => spot.region === 'chubu'),
  kansai: ALL_POIS.filter((spot) => spot.region === 'kansai'),
  'chugoku-shikoku': ALL_POIS.filter((spot) => spot.region === 'chugoku-shikoku'),
  kyushu: ALL_POIS.filter((spot) => spot.region === 'kyushu'),
  hokkaido: ALL_POIS.filter((spot) => spot.region === 'hokkaido'),
};

export const POI_MAP: Record<string, Spot> = Object.fromEntries(
  ALL_POIS.map((spot) => [spot.id, spot])
);

const spotIdsByWork: Record<string, string[]> = {};
for (const spot of ALL_POIS) {
  for (const w of spot.works) {
    if (!spotIdsByWork[w.workId]) {
      spotIdsByWork[w.workId] = [];
    }
    if (!spotIdsByWork[w.workId].includes(spot.id)) {
      spotIdsByWork[w.workId].push(spot.id);
    }
  }
}

export const RESOLVED_WORKS_CATALOG: WorkCatalogEntry[] = WORKS_CATALOG.map((work) => {
  const merged = Array.from(
    new Set([...(work.spotIds || []), ...(spotIdsByWork[work.id] || [])])
  ).filter((id) => Boolean(POI_MAP[id]));
  return {
    ...work,
    spotIds: merged,
  };
});

export const SUZURAN_DATA: SuzuranExtract = suzuranRaw as SuzuranExtract;
