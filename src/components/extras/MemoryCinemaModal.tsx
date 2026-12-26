import * as React from 'react';
import { RegionPosterSvg, REGION_POSTER_META } from '../../assets/svg/RegionPostersSvg';
import { STAMP_DESIGN_CATALOG } from '../../types/stamps';
import type { CollectedStamp, StampDesignId } from '../../types/stamps';
import type { RegionId, Season, Spot } from '../../types/travel';
import type { TimeOfDay } from '../../types/theme';

export interface MemoryCinemaModalProps {
  open: boolean;
  season: Season;
  timeOfDay: TimeOfDay;
  collectedStamps: Record<string, CollectedStamp>;
  poiMap: Record<string, Spot>;
  reducedMotion?: boolean;
  onClose: () => void;
}

type CinemaSessionProps = Omit<MemoryCinemaModalProps, 'open'>;

type TrailerStop = {
  designId: StampDesignId;
  nameZh: string;
  nameJa: string;
  match: RegExp;
  winter: string;
  summer: string;
};

type FilmScene = {
  key: string;
  region: RegionId;
  season: Season;
  designId: StampDesignId;
  nameZh: string;
  nameJa: string;
  location: string;
  date: string;
  weather: string;
  pages: string[];
  source: string;
  work: string;
  credit: string;
  isSuzuran: boolean;
};

type FilmFrame = {
  index: number;
  page: number;
  ended: boolean;
};

type CinemaMode = 'slides' | 'credits';

const TRAILER: readonly TrailerStop[] = [
  {
    designId: 'sapporo-noria',
    nameZh: '札幌 · 薄野摩天轮',
    nameJa: 'すすきの観覧車',
    match: /薄野|すすきの|ノリア|noria|札幌.*摩天轮|札幌.*観覧車/i,
    winter: '七号座舱升到最高处。隔着起雾的玻璃，札幌像一盒没盖好的糖。',
    summer: '摩天轮转过半圈，屋顶的风把最后一点暑气带走了。',
  },
  {
    designId: 'aomori-ferry',
    nameZh: '青森 · 青函渡轮',
    nameJa: '青函フェリー',
    match: /青函|津軽海峡|津轻海峡|フェリー|渡轮|八甲田丸/,
    winter: '我把手伸进大衣口袋，摸到一张还带着炉火温度的车票。',
    summer: '汽笛响过两次，岸边那个挥手的人，终于变成了一个小点。',
  },
  {
    designId: 'tokyo-shimokita',
    nameZh: '东京 · 下北泽',
    nameJa: '下北沢',
    match: /下北沢|下北泽|shimokita|ライブハウス/i,
    winter: '吉他盒上落着几粒雪。地下室传来的鼓声，让人忍不住停了脚。',
    summer: '自动售货机掉下一罐汽水，刚好接上街角传来的第一拍。',
  },
  {
    designId: 'gifu-sweets',
    nameZh: '岐阜 · 川原町',
    nameJa: '川原町',
    match: /川原町|樽見|樽见|岐阜|大垣|白川郷|白川乡/,
    winter: '栗子蛋糕分到最后一口，窗外的雪已经盖住了石阶。',
    summer: '小火车只有一节。过桥时，整条河都映在同一排窗子里。',
  },
  {
    designId: 'uji-byodoin',
    nameZh: '宇治 · 平等院',
    nameJa: '平等院鳳凰堂',
    match: /平等院|鳳凰堂|凤凰堂|宇治川|朝霧橋|朝雾桥/,
    winter: '太阳从屋脊后面出来，桥上的霜只剩下背阴的那一半。',
    summer: '抹茶冰化到杯底。河面闪了一下，青鸟已经飞到了对岸。',
  },
  {
    designId: 'dogo-onsen',
    nameZh: '松山 · 道后温泉本馆',
    nameJa: '道後温泉本館',
    match: /道後温泉|道后温泉|振鷺閣|振鹭阁|松山/,
    winter: '木屐踏过湿漉漉的石板，钟声从冒着白气的屋顶传下来。',
    summer: '橘子汽水的瓶壁上凝满了水珠，渡轮正往岛屿之间开去。',
  },
  {
    designId: 'nagasaki-tram',
    nameZh: '长崎 · 山坡与路面电车',
    nameJa: '長崎の路面電車',
    match: /大浦天主堂|路面電車|路面电车|長崎|长崎|稲佐山|稻佐山/,
    winter: '花窗上的蓝色落在石阶上。电车叮了一声，慢慢下了坡。',
    summer: '回头找那座教堂的时候，整片港湾已经亮起来了。',
  },
  {
    designId: 'chichibu-bridge',
    nameZh: '秩父 · 旧秩父桥',
    nameJa: '旧秩父橋',
    match: /旧秩父橋|旧秩父桥|秩父|武甲山/,
    winter: '站在旧桥中央，我才发现一直听见的沙沙声，是风吹过枯草。',
    summer: '桥下有人把鞋子拎在手里，沿着浅水一步一步地走。',
  },
  {
    designId: 'suzuran-soya',
    nameZh: '《铃兰》· 宗谷岬',
    nameJa: '宗谷岬',
    match: /宗谷岬|宗谷|最北端|稚内|わっかない|soya/i,
    winter: '走到白色的三角碑前，我把明信片翻过来，留了一行空白。',
    summer: '风从海面吹过来，草坡上的铃兰一齐低下了头。',
  },
];

const FIRST_FRAME: FilmFrame = { index: 0, page: 0, ended: false };
const ROLL_ROW_HEIGHT = 58;
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

function isSuzuranSpot(spot: Spot): boolean {
  return Boolean(
    spot.suzuranMeta ||
    spot.category === 'suzuran' ||
    spot.secondaryCategories?.includes('suzuran') ||
    spot.specialThemes?.includes('suzuran') ||
    spot.stampDesignId === 'suzuran-soya' ||
    spot.works.some(work => work.tags.includes('suzuran') || /铃兰|鈴蘭|スズラン/.test(work.titleZh)),
  );
}

function workTitle(title: string): string {
  const clean = title.trim();
  if (!clean) return '';
  return /^[《「『]/.test(clean) ? clean : `《${clean}》`;
}

function displayDate(value: string): string {
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (date) return date.slice(1, 4).join('.');
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  const d = new Date(timestamp);
  return `${d.getFullYear()}.${twoDigits(d.getMonth() + 1)}.${twoDigits(d.getDate())}`;
}

// 以字幕卡为单位保留全部日记。中文标点优先留在当前句末。
function subtitlePages(value: string): string[] {
  const pages: string[] = [];
  const paragraphs = value.replace(/\r\n?/g, '\n').split(/\n+/);
  for (const paragraph of paragraphs) {
    const text = paragraph.trim();
    if (!text) continue;

    const glyphs: string[] = [];
    for (const point of Array.from(text)) {
      const last = glyphs[glyphs.length - 1];
      if (
        last !== undefined &&
        (/[\u0300-\u036f\ufe00-\ufe0f\u200d]/u.test(point) ||
          last.endsWith('\u200d') ||
          /[\u{1F3FB}-\u{1F3FF}]/u.test(point))
      ) {
        glyphs[glyphs.length - 1] = last + point;
      } else {
        glyphs.push(point);
      }
    }

    let start = 0;
    while (start < glyphs.length) {
      let end = start;
      let width = 0;
      let breakAt = -1;
      while (end < glyphs.length) {
        const glyph = glyphs[end]!;
        const weight = /^[\x20-\x7e]$/.test(glyph) ? .56 : 1;
        if (width + weight > 32 && end > start) break;
        width += weight;
        end += 1;
        if (width >= 15 && /[。！？、，；：…！？”』」）》,.!?;:\s]/u.test(glyph)) {
          breakAt = end;
        }
      }
      if (end < glyphs.length && breakAt > start) end = breakAt;
      while (end < glyphs.length && /[。！？、，；：”』」）》,.!?]/u.test(glyphs[end]!)) {
        end += 1;
      }
      const page = glyphs.slice(start, end).join('').trim();
      if (page) pages.push(page);
      start = Math.max(end, start + 1);
    }
  }
  return pages.length > 0 ? pages : ['风从车窗外吹了进来。'];
}

function makeScene(
  key: string,
  season: Season,
  designId: StampDesignId,
  spot: Spot | undefined,
  stamp: CollectedStamp | undefined,
  stop: TrailerStop | undefined,
): FilmScene {
  const stampMeta = STAMP_DESIGN_CATALOG[designId];
  const region = spot?.region ?? stampMeta.region;
  const meta = REGION_POSTER_META[region];
  const suzuran = Boolean(
    stop?.designId === 'suzuran-soya' ||
    designId === 'suzuran-soya' ||
    (spot && isSuzuranSpot(spot)),
  );
  const diary = stamp?.diaryNote.trim() ?? '';
  const excerpt = spot?.suzuranMeta?.excerptQuote.trim() ?? '';
  const sceneText = spot?.animeScene.trim() ?? '';
  const chapter = spot?.suzuranMeta?.chapter.trim() ?? '';
  const originalWork = spot?.works.find(item => item.tags.includes('suzuran')) ?? spot?.works[0];
  const work = suzuran ? '《铃兰》' : workTitle(originalWork?.titleZh ?? '');
  const nameZh = spot?.nameZh.trim() || stop?.nameZh || stampMeta.nameZh.split(' · ')[0] || meta.nameZh;
  const nameJa = spot?.nameJa.trim() || stop?.nameJa || stampMeta.nameJa.split('・')[0] || meta.nameJa;
  const location = [spot?.prefecture, spot?.city]
    .filter((part): part is string => Boolean(part?.trim()))
    .filter((part, index, all) => all.indexOf(part) === index)
    .join(' · ') || meta.nameZh;
  const date = stamp ? displayDate(stamp.collectedAt) : '';
  const weather = stamp?.weatherTag?.trim() ?? '';

  let text: string;
  let source: string;
  if (diary) {
    text = diary;
    source = '我的微日记';
  } else if (excerpt) {
    text = excerpt;
    source = `《铃兰》${chapter ? ` · ${chapter}` : ' · 原作摘句'}`;
  } else if (stop) {
    // 预告旁白为独立创作，只有数据中的 excerptQuote 标为原作摘句。
    text = stop[season];
    source = suzuran ? '《铃兰》· 终章旁白' : '旅途旁白';
  } else if (sceneText) {
    text = sceneText;
    source = work ? `${work} · 场景手记` : '圣地手记';
  } else {
    text = season === 'winter' ? meta.winterLine : meta.summerLine;
    source = '旅途旁白';
  }

  return {
    key,
    region,
    season,
    designId,
    nameZh,
    nameJa,
    location,
    date,
    weather,
    pages: subtitlePages(text),
    source,
    work,
    credit: chapter || stampMeta.tagline,
    isSuzuran: suzuran,
  };
}

function buildReel(
  season: Season,
  collectedStamps: Record<string, CollectedStamp>,
  poiMap: Record<string, Spot>,
): { preview: boolean; scenes: FilmScene[] } {
  const spots = Object.values(poiMap);
  const lookup = new Map(spots.map(spot => [spot.id, spot]));
  const visits = Object.entries(collectedStamps).map(([key, stamp], order) => {
    const parsed = Date.parse(stamp.collectedAt);
    return { key, stamp, order, time: Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER };
  });

  if (visits.length > 0) {
    visits.sort((a, b) => a.time - b.time || a.order - b.order);
    return {
      preview: false,
      scenes: visits.map(({ key, stamp }) => {
        const spot = poiMap[stamp.poiId] ?? lookup.get(stamp.poiId);
        // 每张实访画面还原打卡季节，昼夜沿用当前观影主题。
        return makeScene(`visit-${key}`, stamp.season, stamp.stampDesignId, spot, stamp, undefined);
      }),
    };
  }

  const candidates = [...spots].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const chosen = new Map<StampDesignId, Spot>();
  const used = new Set<string>();

  // 先为终幕保留《铃兰》取景地，避免其他场次提前选中它。
  const castingOrder = [...TRAILER].sort((a, b) =>
    Number(b.designId === 'suzuran-soya') - Number(a.designId === 'suzuran-soya'),
  );

  for (const stop of castingOrder) {
    const region = STAMP_DESIGN_CATALOG[stop.designId].region;
    const finale = stop.designId === 'suzuran-soya';
    let selected: Spot | undefined;
    let best = -1;
    for (const spot of candidates) {
      if (used.has(spot.id)) continue;
      const title = `${spot.nameZh} ${spot.nameJa}`;
      const named = stop.match.test(title);
      const sameDesign = spot.stampDesignId === stop.designId;
      const suzuran = isSuzuranSpot(spot);
      if (finale) {
        if (!suzuran && !(named && spot.region === region)) continue;
      } else {
        if (spot.region !== region || (!named && !sameDesign)) continue;
      }
      let score = 0;
      if (spot.region === region) score += 20;
      if (sameDesign) score += 36;
      if (named) score += 75;
      if (spot.seasonSuitability === season) score += 8;
      if (spot.seasonSuitability === 'all') score += 3;
      if (spot.works.some(work => work.tier === 1)) score += 5;
      if (finale && suzuran) score += 100;
      if (finale && spot.suzuranMeta?.excerptQuote.trim()) score += 80;
      if (!finale && suzuran) score -= 8;
      if (score > best) {
        selected = spot;
        best = score;
      }
    }
    if (selected) {
      chosen.set(stop.designId, selected);
      used.add(selected.id);
    }
  }

  return {
    preview: true,
    scenes: TRAILER.map(stop => {
      const spot = chosen.get(stop.designId);
      return makeScene(
        `trailer-${stop.designId}`,
        season,
        spot?.stampDesignId ?? stop.designId,
        spot,
        undefined,
        stop,
      );
    }),
  };
}

function StampMotif({ designId }: { designId: StampDesignId }) {
  switch (designId) {
    case 'tokyo-shimokita':
      return (
        <>
          <path d="M-29 19Q-19 5-17-17L-15-27-13-17Q-11 5-1 19H-8L-15 6-22 19ZM-24 11-10 1-19-8-13-16M-21-3H-9M-18-14H-12M-15-27V-31" />
          <path d="M3 10Q-1 1 6 0L11 1 21-15 25-12 15 5Q20 11 15 17 10 22 4 18 0 15 3 10ZM8 10 22-13M21-15 26-22 31-19 25-12" />
          <circle cx="9" cy="10" r="3" />
          <path d="M-31 23H27M18 1h13M21 6h13" />
        </>
      );
    case 'chichibu-bridge':
      return (
        <>
          <path d="M-35-2-23-15-14-10-3-24 7-15 16-18 34-1M-33 2H33M-32 7H32M-25 7V20M25 7V20M-25 18Q0-6 25 18" />
          <path d="M-30 22Q-20 18-10 22T10 22 30 22M-11-7l4-4 3 4m16-16 3-5 3 5 5 1-4 3 1 5-5-3-5 3 1-5-4-3Z" />
          {[-25, -17, -9, -1, 7, 15, 23].map(x => <path key={x} d={`M${x} 2v5`} />)}
        </>
      );
    case 'uji-byodoin':
      return (
        <>
          <path d="M-33 16H33M-28 15V0H-9V15M9 15V0H28V15M-35 0Q-24 1-18-8-12-1-6 0M6 0Q13-1 18-8 25 1 35 0" />
          <path d="M-12 15V-12H12V15M-19-11Q-7-10 0-21 7-10 19-11M-9-17V-22H9V-17M-5 15V-5H5V15" />
          <path d="M-32 22q8-4 16 0t16 0 16 0 16 0M10-25q5-4 9 1 4-7 12-5" />
        </>
      );
    case 'gifu-sweets':
      return (
        <>
          <path d="M-31 14Q-27-3-15-8-4-6 2 14ZM-32 16H3M-27 7Q-13 0-2 8M-24 1Q-14-4-7 2M-21-5Q-14-10-10-5" />
          <path d="M-17-7Q-24-16-13-19-3-17-10-8M-13-19l4-5M6-10Q6-15 11-15H28Q32-15 32-10V12H6ZM10-9H28V2H10ZM19-9V2M6 7H32" />
          <circle cx="12" cy="14" r="3" />
          <circle cx="26" cy="14" r="3" />
          <path d="M-32 21H33M-28-21l6-5 6 4" />
        </>
      );
    case 'dogo-onsen':
      return (
        <>
          <path d="M-29 20V1H29V20M-34 1Q-18 0-12-10H12Q19 0 34 1M-10-9V-20H10V-9M-16-20Q-5-19 0-27 5-19 16-20M-32 21H32" />
          <path d="M-22 4V18M-15 4V18M-8 4V18M0 4V18M8 4V18M15 4V18M22 4V18M-28 9H28M-6-15H6M-27-10q-7-5 0-10m7 9q-6-6 1-11M3-27q6-7 10-3" />
        </>
      );
    case 'nagasaki-tram':
      return (
        <>
          <path d="M-32 18V-5L-19-19-6-5V18M-29-2-19-12-9-2M-19-26V-14M-24-22H-14M-25 18V8Q-19-2-13 8V18" />
          <circle cx="-19" cy="0" r="4" />
          <path d="M0 15V-9Q0-14 6-14H25Q31-14 31-9V15ZM5-8H26V3H5ZM15-8V3M1 8H30M7-15 1-21 15-27 27-21 20-15M-34 22H33" />
          <circle cx="15.5" cy="11" r="2.6" />
          <circle cx="6" cy="17" r="3" />
          <circle cx="25" cy="17" r="3" />
        </>
      );
    case 'aomori-ferry':
      return (
        <>
          <path d="M-33 4H32L24 15H-24ZM-26 3V-8H23L27 3M-15-8V-15H11V-8M-10-15V-23H-3V-15M16-8V-25M16-25l10 5-10 3" />
          {[-20, -11, -2, 7, 16].map(x => <rect key={x} x={x} y="-4" width="4.5" height="4" />)}
          <path d="M-33 20q8-4 16 0t16 0 16 0 16 0M-26-17Q-35-24-27-28L-23-26Q-13-31-16-21L-20-16ZM-24-26l-2-5" />
        </>
      );
    case 'sapporo-noria':
      return (
        <>
          <circle cy="-4" r="22" />
          <circle cy="-4" r="18" />
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 22.5} 0 -4)`}>
              <path d="M0-4V-25" strokeWidth="1" />
              <circle cy="-26" r="2.2" fill="currentColor" stroke="none" />
            </g>
          ))}
          <path d="M-12 23 0-4 12 23M-30 23H30M25-13V3M18-9 32-1M18-1 32-9" />
          <circle cy="-4" r="4" fill="currentColor" />
        </>
      );
    case 'otaru-canal':
      return (
        <>
          <path d="M-34 7H8M-32 12H7M-31 20Q-12 3 6 20M-27 6V-8L-15-17-3-8V6M-21-1H-10V6M-33 24q7-4 14 0t14 0 14 0 14 0" />
          <path d="M19 20V-10M13 20H25M11-23H27L24-10H14ZM9-23 19-30 29-23ZM19-23V-10M10-7H28M-3-20q5-4 9 0 3-6 9-5" />
        </>
      );
    case 'suzuran-soya':
      return (
        <>
          <path d="M-33 19-12-25 9 19ZM-25 14-12-13 1 14ZM-35 23H12" />
          <path d="m-12-5 2 5 6 .3-4.5 3.8 1.6 5.5-5.1-3.2-5.1 3.2 1.6-5.5L-20 .3-14 0Z" fill="currentColor" stroke="none" />
          <path d="M14 22Q9-4 20-18T31-9M15 22Q28 4 34 8Q29 20 15 22M14 19Q5 12 8 1 15 7 14 19" />
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M${16 + i * 2.4} ${-14 + (i - 2) ** 2 * .7}q-3 3-2 6 2 2 4 0 1-3-2-6Z`} strokeWidth="1.1" />
          ))}
          <path d="M-5-24q5-3 9 1 3-5 9-6" />
        </>
      );
  }
}

// 邮戳直接使用图鉴的印色与十种刻面，印刷日期跟随当前打卡记录。
const StationStampSvg = React.memo(function StationStampSvg({
  designId,
  date,
  season,
}: {
  designId: StampDesignId;
  date: string;
  season: Season;
}) {
  const meta = STAMP_DESIGN_CATALOG[designId];
  const place = meta.nameJa.split('・')[0] || meta.nameJa;
  const ink = meta.inkColor;
  const octagon = designId === 'uji-byodoin';
  const square = designId === 'gifu-sweets';
  const oval = designId === 'chichibu-bridge';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label={meta.nameZh}
      focusable="false"
      style={{ display: 'block', width: '100%', height: '100%', color: ink }}
    >
      <title lang="ja">{meta.nameJa}</title>
      <desc>{meta.motifDescription}</desc>
      <rect x="2" y="2" width="116" height="116" rx="4" fill="#eee6ce" />
      <rect x="4" y="4" width="112" height="112" rx="3" fill="#fff6dc" />
      <path
        d={Array.from({ length: 19 }, (_, i) => `M${7 + i * 5.9} 2v3M${7 + i * 5.9} 115v3M2 ${7 + i * 5.9}h3M115 ${7 + i * 5.9}h3`).join(' ')}
        stroke="#d4c8a9"
        strokeWidth="1.3"
      />
      <g stroke={ink} fill="none" strokeLinejoin="round" strokeLinecap="round" opacity=".94">
        {octagon ? (
          <>
            <path d="M39 9H81L111 39V81L81 111H39L9 81V39Z" strokeWidth="3.1" />
            <path d="M41 14H79L106 41V79L79 106H41L14 79V41Z" strokeWidth="1.1" />
          </>
        ) : square ? (
          <>
            <rect x="10" y="10" width="100" height="100" rx="19" strokeWidth="3.3" />
            <rect x="15" y="15" width="90" height="90" rx="15" strokeWidth="1.2" />
          </>
        ) : oval ? (
          <>
            <ellipse cx="60" cy="60" rx="52" ry="46" strokeWidth="3.3" />
            <ellipse cx="60" cy="60" rx="47" ry="41" strokeWidth="1.1" />
          </>
        ) : (
          <>
            <circle cx="60" cy="60" r="50" strokeWidth="3.3" />
            <circle cx="60" cy="60" r="45.5" strokeWidth="1.1" />
            <circle cx="60" cy="60" r="42.5" strokeWidth=".8" strokeDasharray="1 3.3" opacity=".6" />
          </>
        )}
        <g transform={`translate(60 ${oval ? 59 : 60}) scale(${oval ? .8 : .88})`} strokeWidth="2.2">
          <StampMotif designId={designId} />
        </g>
        <path d={oval ? 'M36 83H84' : 'M32 86H88'} strokeWidth="1.4" />
      </g>
      <g lang="ja" fill={ink} textAnchor="middle" style={{ fontFamily: 'var(--font-ja-serif)' }} fontWeight="700">
        <text x="60" y={oval ? 31 : 29} fontSize={place.length > 5 ? 8 : 10.4} letterSpacing="1.3">{place}</text>
        <text x="60" y={oval ? 94 : 98} fontFamily="Georgia,monospace" fontSize={date ? 8.2 : 9} letterSpacing=".55">
          {date || (season === 'winter' ? '冬 の 旅' : '夏 の 旅')}
        </text>
        <text x="20" y="63" fontSize="7">✦</text>
        <text x="100" y="63" fontSize="7">✦</text>
      </g>
      <path d="M12 39h3m2 48 4-2m21-68 3-1m41 8 3 2m-8 75 4-2m21-30-2 1M47 49h3m21 23h2m-37 6 2-1" stroke="#fff6dc" strokeWidth="1.35" opacity=".8" />
    </svg>
  );
});

function FilmEdge({ number, lower = false }: { number: number; lower?: boolean }) {
  const id = `cinema-perf-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className={`mc35-edge${lower ? ' mc35-edge-bottom' : ''}`} aria-hidden="true">
      <svg width="100%" height="100%" focusable="false">
        <defs>
          <pattern id={id} width="23" height="18" patternUnits="userSpaceOnUse">
            <rect x="4" y="4" width="13" height="10" rx="2.2" fill="#04070c" />
            <rect x="4.6" y="4.6" width="11.8" height="8.8" rx="1.9" fill="#c8c4ad" opacity=".78" />
            <path d="M6 5.7H15" stroke="#fff9e9" strokeWidth=".8" opacity=".8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      <span>{lower ? `◀ ${twoDigits(number)}A` : '35 MM'}</span>
    </div>
  );
}

type IconName = 'film' | 'close' | 'play' | 'pause' | 'prev' | 'next' | 'credits' | 'screen' | 'replay' | 'speed';

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    film: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4V20M17 4V20M3 8H7M3 12H7M3 16H7M17 8H21M17 12H21M17 16H21M7 12H17" />
      </>
    ),
    close: <path d="M5 5 19 19M19 5 5 19" />,
    play: <path d="M7 4.5 20 12 7 19.5Z" fill="currentColor" stroke="none" />,
    pause: <path d="M6 5H10V19H6ZM14 5H18V19H14Z" fill="currentColor" stroke="none" />,
    prev: <path d="M5 5V19M19 5 8 12 19 19Z" fill="currentColor" />,
    next: <path d="M19 5V19M5 5 16 12 5 19Z" fill="currentColor" />,
    credits: (
      <>
        <path d="M5 5H19M7 9H17M4 13H20M7 17H17M9 21H15" />
        <path d="M3 2H21" opacity=".4" />
      </>
    ),
    screen: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M7 21H17M12 17V21M10 8 15 10.5 10 13Z" />
      </>
    ),
    replay: <path d="M4 10A8.5 8.5 0 1 1 5 16M4 4V10H10" />,
    speed: (
      <>
        <path d="M4 18A9 9 0 1 1 20 18M12 13 17 7M5 18H19" />
        <circle cx="12" cy="13" r="1.4" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

function useMotionPreference(requested: boolean | undefined): boolean {
  const [systemReduced, setSystemReduced] = React.useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(MOTION_QUERY).matches,
  );

  React.useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(MOTION_QUERY);
    const changed = () => setSystemReduced(media.matches);
    changed();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', changed);
      return () => media.removeEventListener('change', changed);
    }
    media.addListener(changed);
    return () => media.removeListener(changed);
  }, []);

  return Boolean(requested || systemReduced);
}

function sceneDuration(scene: FilmScene, mode: CinemaMode): number {
  if (mode === 'credits') return 6800 + Math.max(0, scene.pages.length - 1) * 2800;
  return scene.pages.length === 1 ? 8100 : 1500 + scene.pages.length * 5350;
}

function useProjector(scenes: FilmScene[], reduced: boolean) {
  const [frame, setFrame] = React.useState<FilmFrame>(FIRST_FRAME);
  const [playing, setPlaying] = React.useState(!reduced);
  const [mode, setModeState] = React.useState<CinemaMode>('slides');
  const [speed, setSpeed] = React.useState(1);
  const cursor = React.useRef(0);
  const rendered = React.useRef<FilmFrame>(FIRST_FRAME);
  const scrubbing = React.useRef(false);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const rollRef = React.useRef<HTMLDivElement>(null);
  const seekRef = React.useRef<HTMLInputElement>(null);
  const count = scenes.length;

  // 时间轴以幕为单位。连续运动直接绘制到合成层，React 只处理换幕与字幕换页。
  const paint = React.useCallback((requested: number) => {
    const position = Math.min(count, Math.max(0, Number.isFinite(requested) ? requested : 0));
    cursor.current = position;
    const index = Math.min(count - 1, Math.floor(position));
    const current = scenes[index]!;
    const phase = Math.max(0, Math.min(1, position - index));
    const ended = position >= count;
    const page = Math.min(current.pages.length - 1, Math.floor(phase * current.pages.length));
    const last = rendered.current;

    if (last.index !== index || last.page !== page || last.ended !== ended) {
      const next = { index, page, ended };
      rendered.current = next;
      setFrame(next);
    }

    const viewport = viewportRef.current;
    if (viewport) {
      const ease = phase * phase * (3 - 2 * phase);
      const blendAt = Math.min(.16, 950 / sceneDuration(current, mode));
      const blendPhase = Math.min(1, Math.max(0, (phase - (1 - blendAt)) / blendAt));
      const dissolve = blendPhase * blendPhase * (3 - 2 * blendPhase);
      viewport.style.setProperty('--mc35-zoom', reduced ? '1' : (1 + ease * .054).toFixed(5));
      viewport.style.setProperty('--mc35-blend', reduced || index === count - 1 ? '0' : dissolve.toFixed(5));
    }

    if (rollRef.current) {
      const lead = .5 * (1 - Math.min(1, position)) ** 2;
      const tail = .5 * (1 - Math.min(1, count - position)) ** 2;
      const rollPosition = reduced
        ? (ended ? count + .5 : index + .5)
        : position - lead + tail;
      const offset = 50 - rollPosition * ROLL_ROW_HEIGHT;
      rollRef.current.style.transform = `translate3d(0,${offset.toFixed(5)}%,0)`;
    }

    const slider = seekRef.current;
    if (slider) {
      slider.value = String(position);
      slider.style.setProperty('--mc35-progress', `${(100 * position / count).toFixed(4)}%`);
    }

    if (ended) setPlaying(false);
  }, [count, mode, reduced, scenes]);

  React.useLayoutEffect(() => {
    paint(cursor.current);
  }, [paint, mode]);

  React.useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  React.useEffect(() => {
    if (!playing) return;
    let active = true;
    let handle = 0;
    let previous: number | undefined;
    const hasAnimationFrame = typeof window.requestAnimationFrame === 'function';
    const schedule = (callback: FrameRequestCallback) => {
      if (hasAnimationFrame) return window.requestAnimationFrame(callback);
      return window.setTimeout(() => callback(performance.now()), 32);
    };
    const resetClock = () => { previous = undefined; };
    const tick = (now: number) => {
      if (!active) return;
      const elapsed = previous === undefined ? 0 : Math.min(120, Math.max(0, now - previous));
      previous = now;
      if (!document.hidden && !scrubbing.current && cursor.current < count) {
        const index = Math.min(count - 1, Math.floor(cursor.current));
        const duration = sceneDuration(scenes[index]!, mode);
        paint(cursor.current + elapsed * speed / duration);
      }
      if (active && cursor.current < count) handle = schedule(tick);
    };
    document.addEventListener('visibilitychange', resetClock);
    handle = schedule(tick);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', resetClock);
      if (hasAnimationFrame) window.cancelAnimationFrame(handle);
      else window.clearTimeout(handle);
    };
  }, [playing, speed, count, mode, paint, scenes]);

  React.useEffect(() => {
    const release = () => { scrubbing.current = false; };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  const togglePlaying = React.useCallback(() => {
    if (cursor.current >= count) {
      paint(0);
      setPlaying(true);
      return;
    }
    setPlaying(current => !current);
  }, [count, paint]);

  const move = React.useCallback((direction: -1 | 1) => {
    const index = Math.min(count - 1, Math.floor(cursor.current));
    if (direction === -1 && cursor.current >= count) {
      paint(count - 1);
      return;
    }
    paint((index + direction + count) % count);
  }, [count, paint]);

  const setMode = React.useCallback((next: CinemaMode) => {
    if (next === mode) return;
    if (cursor.current >= count) {
      paint(0);
      setPlaying(!reduced);
    }
    setModeState(next);
  }, [count, mode, paint, reduced]);

  const startScrub = React.useCallback(() => {
    scrubbing.current = true;
  }, []);

  const endScrub = React.useCallback(() => {
    scrubbing.current = false;
  }, []);

  return {
    frame,
    playing,
    speed,
    mode,
    viewportRef,
    rollRef,
    seekRef,
    togglePlaying,
    move,
    setMode,
    setSpeed,
    seek: paint,
    startScrub,
    endScrub,
  };
}

function CreditsRoll({
  scenes,
  index,
  preview,
  reduced,
  ended,
  trackRef,
}: {
  scenes: FilmScene[];
  index: number;
  preview: boolean;
  reduced: boolean;
  ended: boolean;
  trackRef: React.RefObject<HTMLDivElement>;
}) {
  const start = Math.max(0, index - 2);
  const end = Math.min(scenes.length, index + 3);
  const visible = scenes.slice(start, end);
  const position = (row: number): React.CSSProperties => ({
    top: `${row * ROLL_ROW_HEIGHT}%`,
    height: `${ROLL_ROW_HEIGHT}%`,
  });

  return (
    <div className="mc35-roll-window" aria-hidden="true">
      <div className="mc35-roll-track" ref={trackRef}>
        {index <= 1 && !reduced && (
          <div className="mc35-credit-row mc35-credit-intro" style={position(-1)}>
            <small lang="ja">旅 の 記 憶</small>
            <strong>旅途回忆放映机</strong>
            <span>CAST &amp; LOCATIONS</span>
          </div>
        )}
        {visible.map((scene, offset) => {
          const row = start + offset;
          if (reduced && (row !== index || ended)) return null;
          const original = scene.work || scene.credit;
          return (
            <div className="mc35-credit-row" style={position(row)} key={scene.key}>
              <small>第 {twoDigits(row + 1)} 幕　·　<span lang="ja">{REGION_POSTER_META[scene.region].nameJa}</span></small>
              <strong lang="ja">{scene.nameJa}</strong>
              <div className="mc35-credit-line">
                <b>取景地</b>
                <span>{scene.location}</span>
              </div>
              <div className="mc35-credit-line">
                <b>{scene.work ? '关联作品' : '纪念印'}</b>
                <span>{original}</span>
              </div>
              <div className="mc35-credit-line">
                <b>{preview ? '季节' : '旅途记录'}</b>
                <span>{scene.date || <span lang="ja">{scene.season === 'winter' ? '冬の旅' : '夏の旅'}</span>}{scene.weather ? ` · ${scene.weather}` : ''}</span>
              </div>
            </div>
          );
        })}
        {index >= scenes.length - 2 && (!reduced || ended) && (
          <div className="mc35-credit-row mc35-credit-outro" lang="ja" style={position(scenes.length)}>
            <small>{preview ? '予 告 編' : '旅 の 記 録'}</small>
            <strong>終</strong>
            <span>また、どこかの駅で。</span>
          </div>
        )}
      </div>
    </div>
  );
}

function VerticalName({ scene }: { scene: FilmScene }) {
  const length = Math.max(1, Array.from(scene.nameJa).length);
  const size = Math.min(9.4, 70 / Math.min(length, 13));
  return (
    <div className="mc35-vertical" title={scene.nameJa} lang="ja">
      <span style={{ fontSize: `clamp(11px, ${size.toFixed(2)}cqh, 42px)` }}>{scene.nameJa}</span>
    </div>
  );
}

const CINEMA_CSS = `
.mc35-dialog,
.mc35-dialog *,
.mc35-dialog *::before,
.mc35-dialog *::after {
  box-sizing: border-box;
}
.mc35-dialog {
  --mc35-gold: #edcc91;
  --mc35-ivory: #faf5e8;
  --mc35-dim: #b5bdc6;
  --mc35-black: #080e17;
  --mc35-serif: var(--font-serif);
  --mc35-sans: var(--font-sans);
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 14px;
  padding-top: max(14px,env(safe-area-inset-top,0px));
  padding-bottom: max(14px,env(safe-area-inset-bottom,0px));
  padding-left: max(14px,env(safe-area-inset-left,0px));
  padding-right: max(14px,env(safe-area-inset-right,0px));
  border: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  background:
    radial-gradient(ellipse at 50% 28%,rgba(58,65,85,.37),transparent 69%),
    rgba(4,7,14,.91);
  color: var(--mc35-ivory);
  color-scheme: dark;
  font-family: var(--mc35-sans);
  font-size: 14px;
  line-height: 1.45;
  text-align: left;
  isolation: isolate;
  -webkit-tap-highlight-color: transparent;
  z-index: 2147483600;
}
.mc35-dialog:not([open]) {
  display: none;
}
.mc35-dialog[open] {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.mc35-dialog::backdrop {
  background: rgba(2,5,12,.74);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}
.mc35-card {
  flex: 0 0 auto;
  width: min(100%,1040px);
  width: min(100%,1040px,max(600px,calc(169dvh - 503px)));
  min-width: 0;
  max-width: 100%;
  margin: auto;
  border-radius: 17px;
  border: 1px solid rgba(234,216,177,.2);
  overflow: hidden;
  outline: 0;
  background: var(--mc35-black);
  box-shadow: 0 32px 100px rgba(0,0,0,.65),0 0 55px rgba(85,120,167,.09);
  animation: mc35-arrive .48s cubic-bezier(.18,.76,.24,1) both;
}
.mc35-dialog h2,
.mc35-dialog p {
  margin: 0;
}
.mc35-dialog button,
.mc35-dialog input,
.mc35-dialog select {
  box-sizing: border-box;
  min-width: 0;
  margin: 0;
  font: inherit;
  color: inherit;
  text-transform: none;
  letter-spacing: normal;
}
.mc35-dialog button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  gap: 6px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  appearance: none;
  cursor: pointer;
  line-height: 1;
  transition: color .18s ease,background .18s ease,box-shadow .18s ease;
  touch-action: manipulation;
}
.mc35-dialog button:disabled {
  opacity: .35;
  cursor: default;
}
.mc35-dialog button:focus-visible,
.mc35-dialog input:focus-visible,
.mc35-dialog select:focus-visible {
  outline: 2px solid var(--mc35-gold);
  outline-offset: 3px;
}
.mc35-dialog button svg,
.mc35-dialog .mc35-speed svg {
  flex: 0 0 auto;
  display: block;
}
.mc35-top {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 62px;
  min-width: 0;
  padding: 10px 17px 10px 20px;
  background: linear-gradient(110deg,#15202f,#0b121d 70%);
}
.mc35-brand {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 35px;
  height: 35px;
  color: var(--mc35-gold);
  border: 1px solid rgba(237,204,145,.36);
  border-radius: 50%;
}
.mc35-heading {
  flex: 1 1 auto;
  min-width: 0;
}
.mc35-heading h2 {
  color: var(--mc35-ivory);
  font-family: var(--mc35-serif);
  font-size: 18px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: .12em;
}
.mc35-heading p {
  color: var(--mc35-dim);
  margin-top: 3px;
  font-size: 11px;
  line-height: 1.35;
  letter-spacing: .07em;
  overflow-wrap: anywhere;
}
.mc35-heading p strong {
  color: var(--mc35-gold);
  font-weight: 500;
}
.mc35-format {
  display: flex;
  align-items: center;
  gap: 9px;
  font: 10px/1.2 Georgia,serif;
  letter-spacing: .2em;
  color: #a0aab7;
}
.mc35-format i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #d8ad74;
  box-shadow: 0 0 8px #d8ad74;
}
.mc35-dialog .mc35-close {
  width: 39px;
  height: 39px;
  border-radius: 50%;
  color: #eee8da;
  background: rgba(255,255,255,.06);
}
.mc35-edge {
  position: relative;
  display: block;
  height: 18px;
  width: 100%;
  overflow: hidden;
  background: linear-gradient(#10131b,#191b22 50%,#090b11);
  border-top: 1px solid rgba(255,255,255,.07);
  border-bottom: 1px solid #040609;
}
.mc35-edge svg {
  display: block;
  opacity: .7;
}
.mc35-edge span {
  position: absolute;
  top: 0;
  right: 5.5%;
  height: 100%;
  display: flex;
  align-items: center;
  padding: 0 6px;
  background: #12151c;
  color: #c4a878;
  font: 8px/1 monospace;
  letter-spacing: .13em;
}
.mc35-edge-bottom span {
  right: auto;
  left: 6%;
}
.mc35-screen {
  --mc35-zoom: 1;
  --mc35-blend: 0;
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  aspect-ratio: 12 / 7;
  overflow: hidden;
  isolation: isolate;
  container-type: size;
  background: #0a1628;
}
.mc35-plates,
.mc35-plate,
.mc35-vignette,
.mc35-roll-shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.mc35-plates {
  overflow: hidden;
  z-index: 0;
}
.mc35-plate {
  overflow: hidden;
  backface-visibility: hidden;
  will-change: opacity,transform;
}
.mc35-plate > svg {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
}
.mc35-current {
  transform: scale(var(--mc35-zoom));
}
.mc35-next {
  opacity: var(--mc35-blend);
}
.mc35-vignette {
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 44%,transparent 48%,rgba(6,13,25,.16) 76%,rgba(3,7,16,.61)),
    linear-gradient(90deg,rgba(3,8,20,.12),transparent 22%,transparent 76%,rgba(3,8,20,.19)),
    linear-gradient(0deg,rgba(2,8,16,.36),transparent 20%);
}
.mc35-shot-label {
  position: absolute;
  z-index: 4;
  top: 5.8%;
  left: 3.6%;
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: 66%;
  min-height: 25px;
  border: 1px solid rgba(255,249,230,.44);
  border-radius: 3px;
  padding: 4px 9px;
  background: rgba(7,19,34,.45);
  color: #fff9e8;
  font-size: clamp(9px,1.15vw,12px);
  line-height: 1.3;
  letter-spacing: .1em;
  box-shadow: 0 2px 8px rgba(0,0,0,.08);
  pointer-events: none;
}
.mc35-shot-label em {
  font: normal 11px/1 Georgia,serif;
  color: #ffdda2;
  letter-spacing: .13em;
}
.mc35-shot-label span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mc35-vertical {
  position: absolute;
  z-index: 4;
  top: 7%;
  right: 3.7%;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  max-width: 24%;
  height: 82%;
  min-width: 0;
  font-family: var(--mc35-serif);
  font-weight: 600;
  color: #fffef2;
  pointer-events: none;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,.39));
  animation: mc35-title-in .75s cubic-bezier(.24,.65,.24,1) both;
}
.mc35-vertical span {
  display: block;
  writing-mode: vertical-rl;
  text-orientation: upright;
  word-break: break-all;
  letter-spacing: .12em;
  line-height: 1.28;
  max-height: 100%;
  max-width: 100%;
  overflow: hidden;
  padding-right: .27em;
  border-right: 1px solid rgba(255,245,205,.9);
  font-size: clamp(16px,3.5vw,38px);
  text-shadow: 0 1px 2px rgba(5,13,28,.65),0 0 9px rgba(0,0,0,.42);
}
.mc35-stamp {
  position: absolute;
  z-index: 4;
  width: clamp(65px,17.5%,132px);
  aspect-ratio: 1;
  bottom: 6.7%;
  left: 4.4%;
  transform: rotate(-9deg);
  transform-origin: 47% 50%;
  filter: drop-shadow(0 4px 5px rgba(2,7,17,.38));
  animation: mc35-imprint .68s cubic-bezier(.17,.7,.23,1) both;
  pointer-events: none;
}
.mc35-stamp-date {
  position: absolute;
  z-index: 4;
  left: 4%;
  bottom: 2.4%;
  color: #fff4d6;
  font: 9px/1.2 monospace;
  letter-spacing: .13em;
  text-shadow: 0 1px 3px #000;
  pointer-events: none;
}
.mc35-roll-shade {
  z-index: 2;
  background: linear-gradient(90deg,rgba(4,11,24,.39),rgba(4,11,24,.84) 29%,rgba(4,11,24,.88) 72%,rgba(4,11,24,.43));
  animation: mc35-fade .55s ease both;
}
.mc35-roll-window {
  position: absolute;
  z-index: 3;
  inset: 0 14%;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(transparent,#000 15%,#000 85%,transparent);
  mask-image: linear-gradient(transparent,#000 15%,#000 85%,transparent);
}
.mc35-roll-track {
  position: absolute;
  inset: 0;
  height: 100%;
  width: 100%;
  will-change: transform;
  transform: translate3d(0,79%,0);
}
.mc35-credit-row {
  position: absolute;
  left: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: clamp(4px,2.4cqh,14px);
  padding: 0 3%;
  color: #f9f4e9;
  text-align: center;
  font-family: var(--mc35-serif);
}
.mc35-dialog [lang|="ja"] {
  --mc35-serif: var(--font-ja-serif);
  --mc35-sans: var(--font-ja-sans);
}
.mc35-credit-row strong[lang|="ja"] {
  font-family: var(--font-ja-serif);
}
.mc35-credit-row small {
  display: block;
  color: #edcf98;
  font-family: var(--mc35-sans);
  font-size: clamp(9px,3cqh,15px);
  letter-spacing: .18em;
}
.mc35-credit-row strong {
  display: -webkit-box;
  overflow: hidden;
  max-width: 100%;
  color: #fff8e7;
  font-size: clamp(15px,6.3cqh,35px);
  line-height: 1.25;
  letter-spacing: .13em;
  font-weight: 500;
  overflow-wrap: anywhere;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.mc35-credit-line {
  display: grid;
  grid-template-columns: minmax(0,32%) minmax(0,68%);
  width: min(100%,424px);
  gap: 9px;
  align-items: baseline;
  font-size: clamp(10px,3.1cqh,16px);
  line-height: 1.25;
}
.mc35-credit-line b {
  display: block;
  color: #c7c3b9;
  font-weight: 400;
  text-align: right;
  font-size: .86em;
  letter-spacing: .1em;
}
.mc35-credit-line span {
  display: block;
  overflow: hidden;
  text-align: left;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.mc35-credit-intro > span,
.mc35-credit-outro > span {
  color: #e9e0cc;
  font-size: clamp(10px,3.2cqh,15px);
  letter-spacing: .17em;
}
.mc35-credit-outro strong {
  font-size: clamp(28px,11cqh,64px);
}
.mc35-screen[data-mode="credits"] .mc35-stamp {
  width: clamp(48px,12%,92px);
  left: 3%;
  opacity: .9;
}
.mc35-screen[data-mode="credits"] .mc35-vertical {
  opacity: .49;
}
.mc35-screen[data-mode="credits"] .mc35-shot-label,
.mc35-screen[data-mode="credits"] .mc35-stamp-date {
  display: none;
}
.mc35-fin {
  position: absolute;
  z-index: 5;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
  background: radial-gradient(ellipse,rgba(6,13,26,.66),rgba(6,13,26,.35));
  font-family: var(--mc35-serif);
  text-shadow: 0 2px 8px #080e1c;
  animation: mc35-fade .8s ease both;
}
.mc35-fin strong {
  font-size: clamp(32px,9vw,67px);
  font-weight: 400;
  letter-spacing: .22em;
  padding-left: .22em;
}
.mc35-fin span {
  font-size: clamp(11px,2.1vw,17px);
  color: #fff0c9;
  letter-spacing: .2em;
}
.mc35-subtitles {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  min-height: 86px;
  min-width: 0;
  margin: 0;
  padding: 10px 24px 12px;
  background: linear-gradient(#080d15,#0b1019);
  text-align: center;
}
.mc35-subtitle-info {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: #c6b899;
  font-family: var(--mc35-sans);
  font-size: 11px;
  line-height: 1.35;
  letter-spacing: .06em;
}
.mc35-subtitle-info b,
.mc35-subtitle-info span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  min-width: 0;
}
.mc35-subtitle-info b {
  max-width: 52%;
  font-weight: 500;
  color: #f2d49e;
}
.mc35-subtitle-info span {
  max-width: 43%;
}
.mc35-subtitle-info i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}
.mc35-subtitle-info em {
  flex-shrink: 0;
  font: normal 10px/1 monospace;
  color: #99a6b6;
}
.mc35-subtitles p {
  align-self: center;
  max-width: 100%;
  font-family: var(--mc35-serif);
  font-size: clamp(16px,2.1vw,21px);
  font-weight: 500;
  line-height: 1.65;
  color: #faf6eb;
  letter-spacing: .065em;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  text-wrap: balance;
  animation: mc35-caption .42s ease both;
}
.mc35-bottom {
  min-width: 0;
  padding: 10px 20px 15px;
  background: linear-gradient(165deg,#101925,#0a111d);
}
.mc35-timeline {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 13px;
  height: 27px;
  margin-bottom: 6px;
}
.mc35-counter {
  display: flex;
  align-items: baseline;
  flex-shrink: 0;
  gap: 5px;
  color: #9fa9b9;
  font: 11px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;
  font-variant-numeric: tabular-nums;
}
.mc35-counter strong {
  color: var(--mc35-gold);
  font-size: 14px;
  font-weight: 500;
}
.mc35-dialog .mc35-seek {
  --mc35-progress: 0%;
  flex: 1 1 0;
  display: block;
  width: 0;
  min-width: 0;
  height: 25px;
  color: var(--mc35-gold);
  cursor: pointer;
  padding: 0;
  border: 0;
  background: transparent;
  appearance: none;
  -webkit-appearance: none;
  touch-action: pan-y;
  border-radius: 3px;
}
.mc35-seek::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 4px;
  background: linear-gradient(to right,#e9c58c 0%,#e9c58c var(--mc35-progress),#354052 var(--mc35-progress),#354052 100%);
}
.mc35-seek::-webkit-slider-thumb {
  width: 13px;
  height: 13px;
  margin-top: -5px;
  border: 2px solid #fff0cb;
  border-radius: 50%;
  background: #dda962;
  box-shadow: 0 0 9px rgba(240,188,112,.39);
  appearance: none;
  -webkit-appearance: none;
}
.mc35-seek::-moz-range-track {
  height: 3px;
  border-radius: 4px;
  background: #354052;
}
.mc35-seek::-moz-range-progress {
  height: 3px;
  background: #e9c58c;
}
.mc35-seek::-moz-range-thumb {
  width: 11px;
  height: 11px;
  border: 2px solid #fff0cb;
  border-radius: 50%;
  background: #dda962;
}
.mc35-status {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 33%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #a7b3c3;
  font-size: 11px;
}
.mc35-toolbar {
  display: grid;
  grid-template-columns: minmax(0,1fr) auto minmax(0,1fr);
  grid-template-areas: "modes transport speed";
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.mc35-modes {
  grid-area: modes;
  display: inline-flex;
  width: max-content;
  max-width: 100%;
  min-width: 0;
  align-items: center;
  gap: 3px;
  padding: 3px;
  background: #080e18;
  border: 1px solid #2b3544;
  border-radius: 10px;
}
.mc35-dialog .mc35-mode {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 35px;
  border-radius: 7px;
  padding: 0 10px;
  white-space: nowrap;
  color: #abb6c6;
  font-size: 12px;
}
.mc35-dialog .mc35-mode[aria-pressed="true"] {
  color: #ffdfa8;
  background: #283140;
  box-shadow: 0 1px 4px rgba(0,0,0,.22);
}
.mc35-transport {
  grid-area: transport;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.mc35-dialog .mc35-step {
  width: 39px;
  height: 39px;
  color: #d8dce0;
  border-radius: 50%;
}
.mc35-dialog .mc35-play {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: #17202d;
  background: linear-gradient(145deg,#ffedc8,#d5a969);
  box-shadow: 0 4px 14px rgba(215,168,101,.22),inset 0 1px 1px rgba(255,255,255,.55);
}
.mc35-speed {
  grid-area: speed;
  justify-self: end;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  padding: 0 6px 0 10px;
  height: 40px;
  max-width: 100%;
  border: 1px solid #344052;
  border-radius: 9px;
  color: #d7dfeb;
  background: #141f2e;
}
.mc35-speed > svg {
  color: var(--mc35-gold);
}
.mc35-dialog .mc35-speed select {
  width: auto;
  max-width: 100%;
  height: 36px;
  padding: 0 2px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #e7e5de;
  cursor: pointer;
  font-size: 12px;
  line-height: normal;
}
.mc35-speed option {
  background: #101a29;
  color: #f7eed6;
}
.mc35-sr {
  position: absolute !important;
  padding: 0 !important;
  margin: -1px !important;
  width: 1px !important;
  height: 1px !important;
  border: 0 !important;
  overflow: hidden !important;
  white-space: nowrap !important;
  clip-path: inset(50%) !important;
}
@media (hover: hover) {
  .mc35-dialog .mc35-step:hover:not(:disabled),
  .mc35-dialog .mc35-close:hover,
  .mc35-dialog .mc35-mode:hover {
    color: #fff4d7;
    background: #364153;
  }
  .mc35-dialog .mc35-play:hover {
    box-shadow: 0 0 24px rgba(255,209,133,.52);
  }
}
@media (max-width: 760px) {
  .mc35-dialog {
    padding-left: max(10px,env(safe-area-inset-left,0px));
    padding-right: max(10px,env(safe-area-inset-right,0px));
  }
  .mc35-card {
    width: min(100%,660px);
    border-radius: 14px;
  }
  .mc35-top {
    min-height: 60px;
    padding: 10px 12px;
    gap: 9px;
  }
  .mc35-heading h2 {
    font-size: 17px;
    letter-spacing: .08em;
  }
  .mc35-heading p {
    font-size: 10.5px;
    letter-spacing: .02em;
  }
  .mc35-brand {
    width: 31px;
    height: 31px;
  }
  .mc35-format {
    display: none;
  }
  .mc35-edge {
    height: 16px;
  }
  .mc35-dialog .mc35-close {
    width: 36px;
    height: 36px;
  }
  .mc35-shot-label {
    min-height: 20px;
    padding: 3px 6px;
    gap: 5px;
    font-size: 9px;
    letter-spacing: .03em;
  }
  .mc35-shot-label em {
    font-size: 9px;
  }
  .mc35-stamp {
    width: 18%;
  }
  .mc35-stamp-date {
    font-size: 7px;
  }
  .mc35-subtitles {
    min-height: 99px;
    gap: 7px;
    padding: 11px 15px 13px;
  }
  .mc35-subtitles p {
    font-size: 16px;
    line-height: 1.65;
    letter-spacing: .035em;
  }
  .mc35-subtitle-info {
    font-size: 10.5px;
    gap: 6px;
    letter-spacing: .01em;
  }
  .mc35-bottom {
    padding: 9px 14px 14px;
  }
  .mc35-toolbar {
    grid-template-columns: minmax(0,1fr) auto;
    grid-template-areas: "transport transport" "modes speed";
    gap: 12px 8px;
  }
  .mc35-transport {
    gap: 24px;
  }
  .mc35-dialog .mc35-play {
    width: 49px;
    height: 49px;
  }
  .mc35-dialog .mc35-step {
    width: 43px;
    height: 43px;
  }
  .mc35-modes {
    width: 100%;
    gap: 2px;
    padding: 3px;
  }
  .mc35-dialog .mc35-mode {
    padding: 0 7px;
    gap: 4px;
    font-size: 12px;
    min-height: 36px;
  }
  .mc35-speed {
    min-width: 0;
    height: 43px;
    padding: 0 4px 0 7px;
    gap: 3px;
  }
  .mc35-dialog .mc35-speed select {
    font-size: 12px;
    padding: 0;
  }
  .mc35-timeline {
    gap: 10px;
    margin-bottom: 8px;
  }
  .mc35-status {
    font-size: 10px;
    max-width: 29%;
  }
  .mc35-roll-window {
    inset: 0 11%;
  }
  .mc35-credit-row {
    gap: 4px;
  }
  .mc35-credit-row strong {
    font-size: clamp(14px,6.4cqh,25px);
    letter-spacing: .06em;
  }
  .mc35-credit-row small {
    font-size: 9px;
    letter-spacing: .1em;
  }
  .mc35-credit-line {
    font-size: 10px;
    gap: 6px;
  }
  .mc35-screen[data-mode="credits"] .mc35-stamp {
    width: 13.5%;
    left: 2.5%;
    bottom: 5%;
  }
  .mc35-screen[data-mode="credits"] .mc35-vertical {
    opacity: .32;
  }
}
@media (max-width: 410px) {
  .mc35-dialog .mc35-mode svg {
    width: 14px;
    height: 14px;
  }
  .mc35-dialog .mc35-mode {
    padding: 0 4px;
    font-size: 11.5px;
  }
  .mc35-heading h2 {
    font-size: 16px;
  }
  .mc35-dialog .mc35-speed select {
    font-size: 11.5px;
  }
  .mc35-bottom {
    padding-left: 12px;
    padding-right: 12px;
  }
  .mc35-status {
    max-width: 73px;
  }
}
@media (max-width: 350px) {
  .mc35-brand,
  .mc35-speed > svg,
  .mc35-dialog .mc35-mode svg {
    display: none;
  }
  .mc35-heading h2 {
    letter-spacing: .04em;
  }
  .mc35-subtitles p {
    font-size: 15px;
  }
  .mc35-subtitles {
    padding-left: 12px;
    padding-right: 12px;
  }
  .mc35-toolbar {
    column-gap: 5px;
  }
  .mc35-bottom {
    padding-left: 9px;
    padding-right: 9px;
  }
  .mc35-status {
    display: none;
  }
  .mc35-speed {
    padding: 0 2px;
  }
}
@media (min-width: 761px) and (max-height: 615px) {
  .mc35-card {
    width: min(100%,720px);
  }
  .mc35-top {
    min-height: 50px;
    padding-top: 6px;
    padding-bottom: 6px;
  }
  .mc35-subtitles {
    min-height: 70px;
    padding-top: 7px;
    padding-bottom: 7px;
  }
  .mc35-subtitles p {
    font-size: 16px;
  }
  .mc35-bottom {
    padding-top: 5px;
    padding-bottom: 9px;
  }
}
@keyframes mc35-arrive {
  from { opacity: 0; transform: scale(.977) translateY(9px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes mc35-title-in {
  from { opacity: 0; transform: translateY(-9px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes mc35-imprint {
  0% { opacity: 0; transform: rotate(-15deg) scale(1.24); }
  56% { opacity: 1; transform: rotate(-8deg) scale(.96); }
  100% { opacity: 1; transform: rotate(-9deg) scale(1); }
}
@keyframes mc35-caption {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes mc35-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
.mc35-dialog[data-reduced="true"] *,
.mc35-dialog[data-reduced="true"] *::before,
.mc35-dialog[data-reduced="true"] *::after {
  animation: none !important;
  transition: none !important;
  scroll-behavior: auto !important;
}
.mc35-dialog[data-reduced="true"] .mc35-plate,
.mc35-dialog[data-reduced="true"] .mc35-roll-track {
  will-change: auto;
}
@media (prefers-reduced-motion: reduce) {
  .mc35-dialog *,
  .mc35-dialog *::before,
  .mc35-dialog *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
`;

function CinemaSession({
  season,
  timeOfDay,
  collectedStamps,
  poiMap,
  reducedMotion,
  onClose,
}: CinemaSessionProps) {
  const { preview, scenes } = React.useMemo(
    () => buildReel(season, collectedStamps, poiMap),
    [season, collectedStamps, poiMap],
  );
  const reduced = useMotionPreference(reducedMotion);
  const projector = useProjector(scenes, reduced);
  const {
    frame,
    playing,
    mode,
    speed,
    viewportRef,
    rollRef,
    seekRef,
    move,
    seek,
    setMode,
    setSpeed,
    togglePlaying,
    startScrub,
    endScrub,
  } = projector;

  const index = Math.min(scenes.length - 1, frame.index);
  const scene = scenes[index]!;
  const nextScene = reduced ? undefined : scenes[index + 1];
  const page = Math.min(scene.pages.length - 1, frame.page);
  const count = scenes.length;
  const meta = REGION_POSTER_META[scene.region];
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const cardRef = React.useRef<HTMLElement>(null);
  const titleId = React.useId();
  const helpId = React.useId();

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function' && dialog.isConnected) {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    cardRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = oldOverflow;
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleKeys = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    const target = event.target;
    if (target instanceof HTMLSelectElement) return;

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      move(event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      seek(event.key === 'Home' ? 0 : Math.max(0, count - 1));
      return;
    }

    if (event.code === 'Space' || event.key === ' ') {
      if (target instanceof HTMLButtonElement || (target instanceof Element && target.closest('button'))) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) togglePlaying();
    }
  };

  const playLabel = frame.ended ? '重新放映' : playing ? '暂停' : '播放';
  const sessionTitle = preview
    ? `${season === 'winter' ? '冬日' : '夏日'}剧场预告精选集`
    : '我的旅途回忆';
  const statusText = frame.ended
    ? '放映结束'
    : [scene.date, scene.weather].filter(Boolean).join(' · ') ||
      `${scene.season === 'winter' ? '冬' : '夏'} · ${timeOfDay === 'night' ? '夜景' : '日景'}`;

  return (
    <dialog
      ref={dialogRef}
      className="mc35-dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={helpId}
      data-reduced={reduced ? 'true' : 'false'}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeys}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <style>{CINEMA_CSS}</style>
      <section ref={cardRef} tabIndex={-1} className="mc35-card">
        <div className="mc35-sr" id={helpId}>
          空格键播放或暂停，左右方向键换幕，Home 键回到第一幕，End 键前往最后一幕，Escape 键关闭放映机。
        </div>

        <header className="mc35-top">
          <div className="mc35-brand" aria-hidden="true"><Icon name="film" size={20} /></div>
          <div className="mc35-heading">
            <h2 id={titleId}>旅途回忆放映机</h2>
            <p>
              <strong>{sessionTitle}</strong>
              {'　·　'}{twoDigits(count)} 幕
              {preview && '　·　含《铃兰》'}
            </p>
          </div>
          <div className="mc35-format" aria-hidden="true">
            <i />
            {mode === 'credits' ? 'END CREDITS' : 'TRAVEL CINEMA'}
          </div>
          <button type="button" className="mc35-close" aria-label="关闭放映机" title="关闭放映机（Esc）" onClick={onClose}>
            <Icon name="close" size={19} />
          </button>
        </header>

        <FilmEdge number={index + 1} />

        <div
          className="mc35-screen"
          ref={viewportRef}
          data-mode={mode}
          role="group"
          aria-label={`第 ${index + 1} 幕，共 ${count} 幕，${scene.nameZh}，${scene.nameJa}`}
        >
          <div className="mc35-plates" aria-hidden="true">
            {[scene, nextScene].map((item, layer) => item && (
              <div
                key={item.key}
                className={`mc35-plate ${layer === 0 ? 'mc35-current' : 'mc35-next'}`}
                style={{
                  transformOrigin:
                    item.designId === 'suzuran-soya' ? '73% 54%' :
                    item.designId === 'sapporo-noria' ? '21% 39%' :
                    item.region === 'kyushu' ? '60% 64%' :
                    item.region === 'chugoku-shikoku' ? '37% 48%' :
                    item.region === 'kansai' ? '39% 48%' :
                    item.region === 'chubu' ? '53% 53%' : '50% 54%',
                }}
              >
                <RegionPosterSvg
                  region={item.region}
                  season={item.season}
                  timeOfDay={timeOfDay}
                  showTitleOverlay={false}
                />
              </div>
            ))}
          </div>

          <div className="mc35-vignette" aria-hidden="true" />

          {mode === 'credits' && (
            <>
              <div className="mc35-roll-shade" aria-hidden="true" />
              <CreditsRoll
                scenes={scenes}
                index={index}
                preview={preview}
                reduced={reduced}
                ended={frame.ended}
                trackRef={rollRef}
              />
            </>
          )}

          <div className="mc35-shot-label" aria-hidden="true">
            <em>{twoDigits(index + 1)}</em>
            <span>{scene.isSuzuran ? '《铃兰》' : meta.nameZh}</span>
          </div>
          <VerticalName key={`name-${scene.key}`} scene={scene} />
          <div className="mc35-stamp" key={`stamp-${scene.key}`}>
            <StationStampSvg designId={scene.designId} date={scene.date} season={scene.season} />
          </div>
          <div className="mc35-stamp-date" aria-hidden="true">
            {scene.date || meta.roman}
          </div>

          {frame.ended && mode === 'slides' && (
            <div className="mc35-fin" aria-hidden="true" lang="ja">
              <strong>終</strong>
              <span>また、どこかの駅で。</span>
            </div>
          )}
        </div>

        <div className="mc35-subtitles" aria-live="polite" aria-atomic="true">
          <div className="mc35-subtitle-info">
            <b title={scene.nameZh}>{scene.nameZh}</b>
            <i aria-hidden="true" />
            <span title={scene.source}>{scene.source}</span>
            {scene.pages.length > 1 && <em>{page + 1}/{scene.pages.length}</em>}
          </div>
          <p key={`${scene.key}-${page}`}>{scene.pages[page]}</p>
          {frame.ended && <span className="mc35-sr">放映结束，可重新播放。</span>}
        </div>

        <FilmEdge number={index + 1} lower />

        <footer className="mc35-bottom">
          <div className="mc35-timeline">
            <div className="mc35-counter" aria-hidden="true">
              <strong>{twoDigits(index + 1)}</strong>
              <span>/</span>
              <span>{twoDigits(count)}</span>
            </div>
            <input
              ref={seekRef}
              className="mc35-seek"
              type="range"
              min={0}
              max={count}
              step={.001}
              defaultValue={0}
              aria-label="放映进度"
              aria-valuetext={frame.ended ? '放映结束' : `第 ${index + 1} 幕，共 ${count} 幕，${scene.nameZh}`}
              onPointerDown={startScrub}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              onLostPointerCapture={endScrub}
              onBlur={endScrub}
              onChange={event => seek(event.currentTarget.valueAsNumber)}
            />
            <span className="mc35-status" title={statusText}>{statusText}</span>
          </div>

          <div className="mc35-toolbar">
            <div className="mc35-modes" role="group" aria-label="放映模式">
              <button
                type="button"
                className="mc35-mode"
                aria-label="剧场幻灯模式"
                aria-pressed={mode === 'slides'}
                onClick={() => setMode('slides')}
              >
                <Icon name="screen" size={16} />
                剧场幻灯
              </button>
              <button
                type="button"
                className="mc35-mode"
                aria-label="片尾滚动职员表模式"
                aria-pressed={mode === 'credits'}
                onClick={() => setMode('credits')}
              >
                <Icon name="credits" size={16} />
                片尾字幕
              </button>
            </div>

            <div className="mc35-transport" role="group" aria-label="播放控制">
              <button
                type="button"
                className="mc35-step"
                aria-label="上一幕"
                title="上一幕（←）"
                disabled={count === 1 && !frame.ended}
                onClick={() => move(-1)}
              >
                <Icon name="prev" size={21} />
              </button>
              <button
                type="button"
                className="mc35-play"
                aria-label={playLabel}
                title={`${playLabel}（空格键）`}
                onClick={togglePlaying}
              >
                <Icon name={frame.ended ? 'replay' : playing ? 'pause' : 'play'} size={25} />
              </button>
              <button
                type="button"
                className="mc35-step"
                aria-label="下一幕"
                title="下一幕（→）"
                disabled={count === 1}
                onClick={() => move(1)}
              >
                <Icon name="next" size={21} />
              </button>
            </div>

            <label className="mc35-speed">
              <Icon name="speed" size={16} />
              <select
                aria-label="放映倍速"
                value={speed}
                onChange={event => setSpeed(Number(event.currentTarget.value))}
              >
                <option value={.65}>慢赏 0.65×</option>
                <option value={1}>标准 1×</option>
                <option value={1.6}>快速 1.6×</option>
              </select>
            </label>
          </div>
        </footer>
      </section>
    </dialog>
  );
}

export function MemoryCinemaModal({
  open,
  ...props
}: MemoryCinemaModalProps) {
  if (!open || typeof document === 'undefined') return null;
  return <CinemaSession {...props} />;
}
