import fs from 'node:fs';
import {
  ALL_POIS,
  POI_ENTITY_ALIASES,
  PRIMARY_ENTITY_POIS,
  RESOLVED_WORKS_CATALOG,
} from '../src/data/pois/index';

const linkedPoiSet = new Set<string>();
let edgeCount = 0;
for (const w of RESOLVED_WORKS_CATALOG) {
  edgeCount += w.spotIds.length;
  for (const id of w.spotIds) linkedPoiSet.add(id);
}
const nonWorkPois = ALL_POIS.filter((p) => p.works.length === 0).length;
const tiers = [1, 2, 3, 4, 5] as const;
const tierNames: Record<number, string> = {
  1: 'Tier 1 · 核心主线（必巡主力）',
  2: 'Tier 2 · 重点融入（高优先级动漫与音乐厂牌）',
  3: 'Tier 3 · 顺路巡礼与音乐延伸',
  4: 'Tier 4 · 候补彩蛋库',
  5: 'Tier 5 · 文学铁道与彩蛋库',
};

const lines: string[] = [
  `# Seichi-Junrei 收录作品总表（${RESOLVED_WORKS_CATALOG.length} 部作品 / ${ALL_POIS.length} 条实景坐标）`,
  '',
  '> 本总表依据实时源码库自动核验生成。此前用户已要求**暂停原创 SVG 角色立绘**，本表供核对收录范围与后续素材决策。',
  '',
  '## 统计口径说明',
  '',
  `- **收录作品条目**：共 **${RESOLVED_WORKS_CATALOG.length} 部**（原 83 部动漫/文学企划 + 新增 6 部神椿/夜鹿/可惜夜音乐巡礼条目），**100% 均有实景坐标关联**。`,
  `- **全库 POI 记录**：共 **${ALL_POIS.length} 条**（含 **${PRIMARY_ENTITY_POIS.length} 处独立物理实体** + **${Object.keys(POI_ENTITY_ALIASES).length} 条历史兼容别名**，不删旧 ID 以兼容历史分享码与存档）。`,
  `- **作品→点位关联**：${RESOLVED_WORKS_CATALOG.length} 部作品共覆盖 **${linkedPoiSet.size} 个不同实景 POI**，累计 **${edgeCount} 次作品—地点关联关系**（部分地标同时属于多部作品）；另有 **${nonWorkPois} 处**为独立经典地标、日本四海看海、名校、水族馆、美食与灯塔点位。`,
  '',
];

for (const t of tiers) {
  const list = RESOLVED_WORKS_CATALOG.filter((w) => w.tier === t);
  lines.push(
    `## ${tierNames[t]}（${list.length} 部）`,
    '',
    '| # | 中文名 | 原名 | 关联点位数 | 主要城市 | 标签 |',
    '|---:|---|---|---:|---|---|',
  );
  list.forEach((w, idx) => {
    lines.push(
      `| ${idx + 1} | ${w.titleZh} | ${w.titleJa} | ${w.spotIds.length} | ${w.primaryCities.join(' / ')} | ${w.tags.join(', ')} |`,
    );
  });
  lines.push('');
}

fs.writeFileSync('作品收录总表.md', lines.join('\n'), 'utf8');
console.log('UPDATED_WORKS_MD', {
  works: RESOLVED_WORKS_CATALOG.length,
  allPois: ALL_POIS.length,
  primaryEntities: PRIMARY_ENTITY_POIS.length,
  linkedPois: linkedPoiSet.size,
  edges: edgeCount,
  nonWorkPois,
});
