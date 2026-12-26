// @vitest-environment node

import { describe, expect, it } from 'vitest';

import {
  ALL_POIS,
  POI_ENTITY_ALIASES,
  POI_MAP,
  PRIMARY_ENTITY_POIS,
  buildCoLocatedMapLayout,
  countUniqueEntityStamps,
  findStampEntryForPoi,
  isAliasPoiId,
  resolveCanonicalPoiId,
} from '../../src/data/pois/index';
import { useTravelStore } from '../../src/store/useTravelStore';

describe('扩库物理实体去重、同址取景分离与旧 ID 兼容性', () => {
  it('不删除任何旧 ID，ALL_POIS 与 POI_MAP 完整保留全部 500 条记录（原 484 + 16 音乐巡礼）', () => {
    expect(ALL_POIS.length).toBe(500);
    expect(Object.keys(POI_MAP).length).toBe(500);

    for (const [aliasId, canonicalId] of Object.entries(POI_ENTITY_ALIASES)) {
      expect(POI_MAP[aliasId]).toBeDefined();
      expect(POI_MAP[canonicalId]).toBeDefined();
      expect(isAliasPoiId(aliasId)).toBe(true);
      expect(isAliasPoiId(canonicalId)).toBe(false);
      expect(resolveCanonicalPoiId(aliasId)).toBe(canonicalId);
    }
  });

  it('PRIMARY_ENTITY_POIS 严格过滤全部 11 条同实体重复别名（如伊东屋/海游馆/鹤茶屋），保留 489 处独立实体', () => {
    expect(PRIMARY_ENTITY_POIS.length).toBe(489);
    expect(
      PRIMARY_ENTITY_POIS.some((spot) => isAliasPoiId(spot.id)),
    ).toBe(false);

    // 确认三组 0m/0.1m 重复实体仅保留规范主条
    const ids = new Set(PRIMARY_ENTITY_POIS.map((s) => s.id));
    expect(ids.has('poi-classic-tokyo-ginza-itoya')).toBe(true);
    expect(ids.has('poi-culture-ginza-itoya')).toBe(false);
    expect(ids.has('poi-classic-osaka-kaiyukan')).toBe(true);
    expect(ids.has('poi-culture-osaka-kaiyukan')).toBe(false);
    expect(ids.has('poi-kyushu-nagasaki-tsuruchan')).toBe(true);
    expect(ids.has('poi-gem-nagasaki-tsuruchan')).toBe(false);
  });

  it('同址不同取景机位（如大垣四季广场与综合福祉会馆、大浦天主堂与祈念坂）互记兄弟点并自动防重叠微偏移', () => {
    const layout = buildCoLocatedMapLayout(PRIMARY_ENTITY_POIS, 35);
    const shiki = layout.get('poi-chubu-ogaki-shiki');
    const fukushi = layout.get('poi-deep-ogaki-fukushi');

    expect(shiki).toBeDefined();
    expect(fukushi).toBeDefined();
    expect(shiki!.siblings.some((s) => s.id === 'poi-deep-ogaki-fukushi')).toBe(true);
    expect(fukushi!.siblings.some((s) => s.id === 'poi-chubu-ogaki-shiki')).toBe(true);
    expect(
      shiki!.displayLat !== fukushi!.displayLat ||
        shiki!.displayLng !== fukushi!.displayLng,
    ).toBe(true);
  });

  it('对同实体别名与规范 ID 分别盖章时自动合并为 1 枚规范朱印，绝不重复计数', () => {
    const aliasId = 'poi-culture-osaka-kaiyukan';
    const canonicalId = 'poi-classic-osaka-kaiyukan';
    const spot = POI_MAP[canonicalId]!;

    useTravelStore.setState({ collectedStamps: {} });

    useTravelStore.getState().collectStamp({
      poiId: aliasId,
      stampDesignId: spot.stampDesignId,
      collectedAt: '2027-02-01T15:00:00+09:00',
      season: 'winter',
      diaryNote: '通过别名入口盖章',
    });

    const afterAlias = useTravelStore.getState().collectedStamps;
    expect(Object.keys(afterAlias)).toEqual([canonicalId]);
    expect(countUniqueEntityStamps(afterAlias)).toBe(1);
    expect(findStampEntryForPoi(afterAlias, aliasId)?.diaryNote).toBe(
      '通过别名入口盖章',
    );

    // 兼容历史存档仅含旧别名键的场景
    const legacyBook = {
      [aliasId]: {
        poiId: aliasId,
        stampDesignId: spot.stampDesignId,
        collectedAt: '2027-02-01T15:00:00+09:00',
        season: 'winter' as const,
        diaryNote: '历史旧存档',
      },
      [canonicalId]: {
        poiId: canonicalId,
        stampDesignId: spot.stampDesignId,
        collectedAt: '2027-02-01T15:10:00+09:00',
        season: 'winter' as const,
        diaryNote: '规范存档',
      },
    };
    expect(countUniqueEntityStamps(legacyBook)).toBe(1);
  });
});
