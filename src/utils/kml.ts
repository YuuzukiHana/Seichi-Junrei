import { getSoyaBusGeometry } from '../data/soya-route';
import { isAndroidNativeApp, saveAndroidFile } from './nativeBridge';
import type {
  DayPlan,
  DaySpotItem,
  Season,
  Spot,
  SpotCategory,
} from '../types/travel';

const CATEGORY_PINS: Record<SpotCategory, string> = {
  pilgrimage: 'red',
  nature: 'grn',
  sweets: 'pink',
  'ferris-wheel': 'ylw',
  'night-view': 'purple',
  'private-onsen': 'ltblu',
  transit: 'blue',
  suzuran: 'wht',
};

const ROUTE_COLORS: Record<Season, string> = {
  winter: 'ffb27a36',
  summer: 'ff72872b',
};

/**
 * 将非法 XML 1.0 字符替换为 Unicode 替换字符。
 * 保留合法的补充平面字符，包括罕见汉字和 emoji。
 */
export function escapeXml(str: string): string {
  return str
    .replace(
      /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,
      '\uFFFD',
    )
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * KML 描述支持 HTML。
 * 动态内容逐行转义，只有由导出器生成的换行标签作为 HTML 写入。
 */
function makeDescription(lines: readonly string[]): string {
  const html = lines
    .filter(Boolean)
    .map((line) => escapeXml(line).replace(/\r\n?|\n/g, '<br/>'))
    .join('<br/>');

  return `<description><![CDATA[${html}]]></description>`;
}

function makeSpotDescription(
  spot: Spot,
  item: DaySpotItem,
  day: DayPlan,
): string {
  const works = (spot.works ?? [])
    .map((work) =>
      work.titleJa
        ? `《${work.titleZh}》（${work.titleJa}）`
        : `《${work.titleZh}》`,
    )
    .join('、');

  return makeDescription([
    `中文名：${spot.nameZh}`,
    `日文原名：${spot.nameJa}`,
    `地区：${spot.prefecture} ${spot.city}`,
    `时段：${item.timeSlot} · 停留 ${item.stayMinutes} 分钟`,
    works ? `原作：${works}` : '',
    `原作名场面：${spot.animeScene}`,
    item.highlight ? `巡礼重点：${item.highlight}` : '',
    spot.bestTime ? `推荐时段：${spot.bestTime}` : '',
    `接驳：${spot.access}`,
    `开放时间：${spot.openingHours}`,
    `定休日：${spot.closedDays}`,
    `Plan B：${spot.planB}`,
    day.dayPlanB ? `全日 Plan B：${day.dayPlanB}` : '',
    item.mealOrDessertNote ? `餐饮：${item.mealOrDessertNote}` : '',
    item.customNote ? `个人笔记：${item.customNote}` : '',
    spot.tips ? `旅行提示：${spot.tips}` : '',
    spot.googleMapsUrl ? `Google Maps：${spot.googleMapsUrl}` : '',
  ]);
}

function makeDayDescription(day: DayPlan): string {
  const transportLines = (day.transports ?? []).map(
    (leg) =>
      `${leg.from} → ${leg.to} · ${leg.lineName} · ${leg.durationMin} 分钟${
        leg.reservationRequired ? ' · 需预约' : ''
      }${leg.note ? ` · ${leg.note}` : ''}`,
  );

  const hotel = day.hotel;

  return makeDescription([
    day.subtitle,
    day.baseCity ? `住宿城市：${day.baseCity}` : '',
    day.paceSummary ? `行程节奏：${day.paceSummary}` : '',
    day.weatherSeasonalNote ? `天气与季节：${day.weatherSeasonalNote}` : '',
    ...transportLines,
    hotel
      ? `${hotel.isPrivateOnsen ? '私汤旅馆' : '酒店'}：${hotel.nameZh}（${hotel.nameJa}）`
      : '',
    day.dayPlanB ? `全日 Plan B：${day.dayPlanB}` : '',
  ]);
}

function isMappableSpot(spot: Spot | undefined): spot is Spot {
  return (
    spot !== undefined &&
    spot !== null &&
    Number.isFinite(spot.lat) &&
    Number.isFinite(spot.lng) &&
    Math.abs(spot.lat) <= 90 &&
    Math.abs(spot.lng) <= 180
  );
}

function appendStyles(xml: string[], season: Season): void {
  for (const [category, pin] of Object.entries(CATEGORY_PINS)) {
    xml.push(
      `<Style id="poi-${category}">`,
      '<IconStyle>',
      '<scale>1.05</scale>',
      '<Icon>',
      `<href>https://maps.google.com/mapfiles/kml/pushpin/${pin}-pushpin.png</href>`,
      '</Icon>',
      '</IconStyle>',
      '</Style>',
    );
  }

  xml.push(
    '<Style id="daily-route">',
    '<LineStyle>',
    `<color>${ROUTE_COLORS[season]}</color>`,
    '<width>4</width>',
    '</LineStyle>',
    '</Style>',
  );
}

/**
 * 生成 UTF-8 XML 1.0 和 KML 2.2 文档。
 * 景点顺序沿用行程中的访问顺序，折线连接当日全部有效坐标。
 */
export function generateItineraryKml(
  season: Season,
  days: DayPlan[],
  poiMap: Record<string, Spot>,
): string {
  const seasonName = season === 'winter' ? '冬季' : '夏季';

  const xml: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    '<Document>',
    `<name>日本圣地巡礼 · ${seasonName} 30 天</name>`,
  ];

  appendStyles(xml, season);

  const sortedDays = days.slice().sort((a, b) => a.day - b.day);

  for (const day of sortedDays) {
    const label = `第${day.day}天 · ${day.dateLabel} · ${day.title}`;
    const coordinates: string[] = [];
    let previous: Spot | undefined;
    let number = 0;
    let soya = false;

    xml.push(
      '<Folder>',
      `<name>${escapeXml(label)}</name>`,
      makeDayDescription(day),
    );

    for (const item of day.spots) {
      if (!Object.prototype.hasOwnProperty.call(poiMap, item.poiId)) {
        continue;
      }

      const spot = poiMap[item.poiId];

      if (!isMappableSpot(spot)) {
        continue;
      }

      const coordinate = `${spot.lng},${spot.lat},0`;

      const path = previous && getSoyaBusGeometry(previous, spot);
      if (path) {
        soya = true;
        for (const [lat, lng] of path.slice(1, -1)) coordinates.push(`${lng},${lat},0`);
      }
      coordinates.push(coordinate);
      previous = spot;
      number++;

      const category = Object.prototype.hasOwnProperty.call(
        CATEGORY_PINS,
        spot.category,
      )
        ? spot.category
        : 'transit';

      const name = `${number}. ${spot.nameZh}（${spot.nameJa}）`;

      xml.push(
        '<Placemark>',
        `<name>${escapeXml(name)}</name>`,
        makeSpotDescription(spot, item, day),
        `<styleUrl>#poi-${category}</styleUrl>`,
        `<Point><coordinates>${coordinate}</coordinates></Point>`,
        '</Placemark>',
      );
    }

    // KML LineString 至少需要两个坐标点。
    if (coordinates.length >= 2) {
      xml.push(
        '<Placemark>',
        `<name>第${day.day}天 · 路线</name>`,
        '<styleUrl>#daily-route</styleUrl>',
        ...(soya ? ['<description>稚内至宗谷岬为线路示意。基于北海道 HODA 宗谷巴士（Jorudan）站点与日本国土交通省 N13-24 道路加工，CC BY 4.0 https://creativecommons.org/licenses/by/4.0/</description>'] : []),
        '<LineString>',
        '<tessellate>1</tessellate>',
        '<altitudeMode>clampToGround</altitudeMode>',
        `<coordinates>${coordinates.join(' ')}</coordinates>`,
        '</LineString>',
        '</Placemark>',
      );
    }

    xml.push('</Folder>');
  }

  xml.push('</Document>', '</kml>');

  return xml.join('\n');
}

export function downloadKmlFile(
  season: Season,
  days: DayPlan[],
  poiMap: Record<string, Spot>,
): void | Promise<string> {
  if (
    typeof document === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    throw new Error('KML 下载需要支持 Blob URL 的浏览器环境。');
  }

  const content = generateItineraryKml(season, days, poiMap);

  const blob = new Blob([content], {
    type: 'application/vnd.google-earth.kml+xml;charset=utf-8',
  });

  const filename = `seichi-junrei-${season}-30days.kml`;
  if (isAndroidNativeApp()) return saveAndroidFile(filename, blob);
  const anchor = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);

  try {
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';

    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();

    globalThis.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
}
