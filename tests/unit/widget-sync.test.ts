// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { POI_MAP } from '../../src/data/pois/index';
import { WINTER_DAYS } from '../../src/data/winter/index';
import { SUMMER_DAYS } from '../../src/data/summer/index';
import { buildTodayWidgetSnapshot } from '../../src/utils/widgetSync';

describe('今日速览与桌面小组件进度语义（区分季节与首站/下一站/末站）', () => {
  it('未接入打卡进度时，多点日程严格标为「当日首站」并指向首个有效景点', () => {
    const winterDay1 = WINTER_DAYS[0]!;
    const firstPoi = POI_MAP[winterDay1.spots[0]!.poiId]!;

    const snapshot = buildTodayWidgetSnapshot(
      'winter',
      winterDay1,
      POI_MAP,
      0,
    );

    expect(snapshot.spotRoleLabel).toBe('当日首站');
    expect(snapshot.nextSpotName).toBe(firstPoi.nameZh);
    expect(snapshot.nextSpotLat).toBe(firstPoi.lat);
    expect(snapshot.nextSpotLng).toBe(firstPoi.lng);
  });

  it('仅有相反季节首站印章时，不会误跳到第二站（如冬季 D1 仅有夏季池袋章仍保持冬季当日首站）', () => {
    const winterDay1 = WINTER_DAYS[0]!;
    const firstPoiId = winterDay1.spots[0]!.poiId;
    const firstPoi = POI_MAP[firstPoiId]!;

    const oppositeSeasonStamps = {
      [firstPoiId]: {
        poiId: firstPoiId,
        stampDesignId: firstPoi.stampDesignId,
        collectedAt: '2027-07-18T10:00:00+09:00',
        season: 'summer' as const,
        diaryNote: '夏季打卡',
      },
    };

    const snapshot = buildTodayWidgetSnapshot(
      'winter',
      winterDay1,
      POI_MAP,
      1,
      oppositeSeasonStamps,
    );

    expect(snapshot.spotRoleLabel).toBe('当日首站');
    expect(snapshot.nextSpotName).toBe(firstPoi.nameZh);
  });

  it('对全部 60 天验证：仅持有相反季节首站印章时绝不误跳首站', () => {
    for (const dayPlan of WINTER_DAYS) {
      const firstId = dayPlan.spots[0]?.poiId;
      if (!firstId || !POI_MAP[firstId]) continue;
      const snap = buildTodayWidgetSnapshot('winter', dayPlan, POI_MAP, 1, {
        [firstId]: { poiId: firstId, season: 'summer' },
      });
      expect(snap.spotRoleLabel).toBe('当日首站');
      expect(snap.nextSpotName).toBe(POI_MAP[firstId]!.nameZh);
    }

    for (const dayPlan of SUMMER_DAYS) {
      const firstId = dayPlan.spots[0]?.poiId;
      if (!firstId || !POI_MAP[firstId]) continue;
      const snap = buildTodayWidgetSnapshot('summer', dayPlan, POI_MAP, 1, {
        [firstId]: { poiId: firstId, season: 'winter' },
      });
      expect(snap.spotRoleLabel).toBe('当日首站');
      expect(snap.nextSpotName).toBe(POI_MAP[firstId]!.nameZh);
    }
  });

  it('持有当前季节首站印章时推进至「下一站」，全站打卡完结后标为「当日末站」', () => {
    const winterDay1 = WINTER_DAYS[0]!;
    const firstId = winterDay1.spots[0]!.poiId;
    const secondId = winterDay1.spots[1]!.poiId;

    const afterFirst = buildTodayWidgetSnapshot('winter', winterDay1, POI_MAP, 1, {
      [firstId]: { poiId: firstId, season: 'winter' },
    });
    expect(afterFirst.spotRoleLabel).toBe('下一站');
    expect(afterFirst.nextSpotName).toBe(POI_MAP[secondId]!.nameZh);

    const allStamped = Object.fromEntries(
      winterDay1.spots.map((s) => [s.poiId, { poiId: s.poiId, season: 'winter' }]),
    );
    const lastId = winterDay1.spots[winterDay1.spots.length - 1]!.poiId;
    const afterAll = buildTodayWidgetSnapshot(
      'winter',
      winterDay1,
      POI_MAP,
      winterDay1.spots.length,
      allStamped,
    );
    expect(afterAll.spotRoleLabel).toBe('当日末站');
    expect(afterAll.nextSpotName).toBe(POI_MAP[lastId]!.nameZh);
  });

  it('兼容同一物理实体的旧别名存档：冬季 D23 前三站及 poi-gem-hakodate-kanemori 同季已打卡时推进至下一站八幡坂', () => {
    const winterDay23 = WINTER_DAYS.find((d) => d.day === 23)!;
    const kanemoriIndex = winterDay23.spots.findIndex(
      (s) => s.poiId === 'poi-hokkaido-hakodate-kanemori',
    );
    expect(kanemoriIndex).toBeGreaterThanOrEqual(0);
    const nextAfterKanemori = winterDay23.spots[kanemoriIndex + 1]!;

    const stampsWithLegacyAlias: Record<string, { poiId: string; season: 'winter' | 'summer' }> = {};
    for (let i = 0; i < kanemoriIndex; i += 1) {
      const id = winterDay23.spots[i]!.poiId;
      stampsWithLegacyAlias[id] = { poiId: id, season: 'winter' };
    }
    stampsWithLegacyAlias['poi-gem-hakodate-kanemori'] = {
      poiId: 'poi-gem-hakodate-kanemori',
      season: 'winter',
    };

    const snapSameSeason = buildTodayWidgetSnapshot(
      'winter',
      winterDay23,
      POI_MAP,
      kanemoriIndex + 1,
      stampsWithLegacyAlias,
    );
    expect(snapSameSeason.spotRoleLabel).toBe('下一站');
    expect(snapSameSeason.nextSpotName).toBe(POI_MAP[nextAfterKanemori.poiId]!.nameZh);

    // 跨季旧别名存档（夏季金森红砖仓库章）不得在冬季 D23 跳过金森红砖仓库
    const stampsWithCrossSeasonAlias = {
      ...stampsWithLegacyAlias,
      'poi-gem-hakodate-kanemori': {
        poiId: 'poi-gem-hakodate-kanemori',
        season: 'summer' as const,
      },
    };
    const snapCrossSeason = buildTodayWidgetSnapshot(
      'winter',
      winterDay23,
      POI_MAP,
      kanemoriIndex + 1,
      stampsWithCrossSeasonAlias,
    );
    expect(snapCrossSeason.spotRoleLabel).toBe('下一站');
    expect(snapCrossSeason.nextSpotName).toBe(
      POI_MAP['poi-hokkaido-hakodate-kanemori']!.nameZh,
    );

    // 反向验证：日程条目使用旧别名 ID，印章按规范 ID 同季保存时同样识别为已打卡
    const aliasDayPlan = {
      ...winterDay23,
      spots: winterDay23.spots.map((s) =>
        s.poiId === 'poi-hokkaido-hakodate-kanemori'
          ? { ...s, poiId: 'poi-gem-hakodate-kanemori' }
          : s,
      ),
    };
    const stampsWithCanonicalKey: Record<string, { poiId: string; season: 'winter' }> = {};
    for (let i = 0; i <= kanemoriIndex; i += 1) {
      const id = winterDay23.spots[i]!.poiId;
      stampsWithCanonicalKey[id] = { poiId: id, season: 'winter' };
    }
    const snapCanonicalForAliasPlan = buildTodayWidgetSnapshot(
      'winter',
      aliasDayPlan,
      POI_MAP,
      kanemoriIndex + 1,
      stampsWithCanonicalKey,
    );
    expect(snapCanonicalForAliasPlan.spotRoleLabel).toBe('下一站');
    expect(snapCanonicalForAliasPlan.nextSpotName).toBe(
      POI_MAP[nextAfterKanemori.poiId]!.nameZh,
    );
  });
});

describe('Android 原生桌面小组件源码契约校验（纯静态，不触发 APK 打包）', () => {
  const androidMain = resolve(__dirname, '../../android/app/src/main');
  const widgetPackage = resolve(androidMain, 'java/io/github/seichijunrei/app');

  it('SeichiWidgetBridgePlugin 白名单 SNAPSHOT_FIELDS 每一项都在 isValidFieldValue 中存在类型分支', () => {
    const javaSource = readFileSync(
      resolve(widgetPackage, 'SeichiWidgetBridgePlugin.java'),
      'utf8',
    );

    const fieldsMatch = /SNAPSHOT_FIELDS\s*=\s*\{([\s\S]*?)\};/.exec(javaSource);
    expect(fieldsMatch).not.toBeNull();

    const fieldNames = Array.from(
      fieldsMatch![1]!.matchAll(/"([A-Za-z0-9_]+)"/g),
      (m) => m[1]!,
    );
    expect(fieldNames).toContain('spotRoleLabel');

    const switchMatch = /isValidFieldValue[\s\S]*?switch\s*\(key\)\s*\{([\s\S]*?)default:\s*return\s+false;/.exec(
      javaSource,
    );
    expect(switchMatch).not.toBeNull();

    for (const field of fieldNames) {
      expect(switchMatch![1]).toContain(`case "${field}":`);
    }
  });

  it('SeichiTodayWidgetProvider 与布局 XML 正确绑定 widget_spot_role 且读屏不写死「下一站」', () => {
    const provider = readFileSync(
      resolve(widgetPackage, 'SeichiTodayWidgetProvider.java'),
      'utf8',
    );
    const layoutXml = readFileSync(
      resolve(androidMain, 'res/layout/widget_seichi_today.xml'),
      'utf8',
    );

    expect(layoutXml).toContain('android:id="@+id/widget_spot_role"');
    expect(layoutXml).toContain('android:text="当日首站"');
    expect(provider).toContain('R.id.widget_spot_role');
    expect(provider).toContain('.append(spotRoleLabel)');
    expect(provider).not.toContain('description.append("，下一站")');
    expect(provider).not.toContain('+ "下一站池袋站。');
  });
});
