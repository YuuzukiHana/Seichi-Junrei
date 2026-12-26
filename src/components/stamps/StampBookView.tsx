import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import { motion } from 'framer-motion';
import type { Season, Spot } from '../../types/travel';
import type { CollectedStamp, StampDesignId, StampDesignMeta } from '../../types/stamps';
import { STAMP_DESIGN_CATALOG, STAMP_DESIGN_LIST } from '../../types/stamps';
import { useTravelReducedMotion } from '../animations/AmbientParticleCanvas';
import { StationStampSvg } from './StationStampSvg';

export interface StampBookViewProps {
  collectedStamps: Record<string, CollectedStamp>;
  poiMap: Record<string, Spot>;
  season: Season;
  reducedMotion?: boolean;
  onOpenSpot?: (spot: Spot) => void;
}

const SERIF = 'var(--font-serif)';
const PAPER = '#fbf6e9';
const PAPER_INK = '#363e3d';
const MUTED = '#776e61';
const RULE = '#d9ceb8';
const EXPORT_WIDTH = 720;
const EXPORT_SCALE = 2;
const BAND_HEIGHT = 768;
const PAGE_COUNT = STAMP_DESIGN_LIST.length;

interface Turn {
  from: number;
  to: number;
  step: number;
}

interface DiaryLayout {
  entry: CollectedStamp;
  meta: StampDesignMeta;
  image: HTMLImageElement;
  title: string[];
  details: string[];
  note: string[];
  y: number;
  height: number;
  number: number;
}

interface Roll {
  height: number;
  paint: (context: CanvasRenderingContext2D, top: number, bottom: number) => void;
}

function dateText(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

function dateValue(entry: CollectedStamp): number {
  const value = Date.parse(entry.collectedAt);
  return Number.isFinite(value) ? value : 0;
}

function detailsText(entry: CollectedStamp): string {
  return [
    dateText(entry.collectedAt),
    entry.season === 'winter' ? '冬' : '夏',
    entry.weatherTag,
  ].filter(Boolean).join('  ·  ');
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('浏览器未能创建手账绘图画布');
  return context;
}

function serializeStamp(element: SVGSVGElement): string {
  const clone = element.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('style');
  clone.removeAttribute('class');
  clone.removeAttribute('xmlns');
  clone.setAttribute('width', '512');
  clone.setAttribute('height', '512');
  return new XMLSerializer().serializeToString(clone);
}

async function loadStamp(markup: string): Promise<HTMLImageElement> {
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const image = new Image();
    image.decoding = 'async';

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('车站朱印图像解析失败'));
      image.src = url;
    });

    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface GraphemeSegmenter {
  segment: (input: string) => Iterable<{ segment: string }>;
}

type SegmenterConstructor = new (
  locale: string,
  options: { granularity: 'grapheme' },
) => GraphemeSegmenter;

function makeSegmenter(): GraphemeSegmenter | null {
  const api = Intl as unknown as { Segmenter?: SegmenterConstructor };
  return api.Segmenter ? new api.Segmenter('zh', { granularity: 'grapheme' }) : null;
}

function wrapText(
  context: CanvasRenderingContext2D,
  input: string,
  width: number,
  segmenter: GraphemeSegmenter | null,
): string[] {
  if (!input) return [];

  const lines: string[] = [];

  for (const paragraph of input.replace(/\r\n?/g, '\n').split('\n')) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }

    const characters = segmenter
      ? Array.from(segmenter.segment(paragraph), (part) => part.segment)
      : Array.from(paragraph);

    let current = '';

    for (const character of characters) {
      const next = current + character;
      if (!current || context.measureText(next).width <= width) {
        current = next;
        continue;
      }

      const lastSpace = current.lastIndexOf(' ');

      if (lastSpace > current.length * 0.55 && /[A-Za-z0-9]/.test(character)) {
        lines.push(current.slice(0, lastSpace));
        current = current.slice(lastSpace + 1) + character;
      } else {
        lines.push(current);
        current = character;
      }
    }

    if (current) lines.push(current);
  }

  return lines;
}

function makePaperTile(): HTMLCanvasElement {
  const canvas = makeCanvas(160, 160);
  const context = contextOf(canvas);
  let seed = 1743;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  context.lineCap = 'round';

  for (let i = 0; i < 650; i += 1) {
    const x = random() * 160;
    const y = random() * 160;
    const length = 1 + random() * 10;
    context.strokeStyle = i % 3 === 0
      ? `rgba(108,80,47,${0.018 + random() * 0.035})`
      : `rgba(255,255,253,${0.06 + random() * 0.15})`;
    context.lineWidth = 0.25 + random() * 0.6;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * 0.4, y + random() * 2, x + length, y - 1 + random() * 2);
    context.stroke();
  }

  return canvas;
}

function createRoll(
  entries: CollectedStamp[],
  poiMap: Record<string, Spot>,
  images: Map<StampDesignId, HTMLImageElement>,
  season: Season,
): Roll {
  const measure = contextOf(makeCanvas(2, 2));
  const segmenter = makeSegmenter();
  const tile = makePaperTile();
  const distinct = new Set(entries.map((entry) => entry.stampDesignId));
  const accent = season === 'winter' ? '#365f82' : '#386e5e';
  // Canvas needs resolved family names for both measurement and painting.
  const styles = getComputedStyle(document.documentElement);
  const zhSerif = styles.getPropertyValue('--font-zh-serif').trim() || 'serif';
  const jaSerif = styles.getPropertyValue('--font-ja-serif').trim() || 'serif';
  const zhSans = styles.getPropertyValue('--font-zh-sans').trim() || 'sans-serif';
  const titleFont = `700 23px ${zhSerif}`;
  const detailFont = `14px ${zhSans}`;
  const noteFont = `17px ${zhSans}`;
  let cursor = 210;

  const rows: DiaryLayout[] = entries.map((entry, i) => {
    const meta = STAMP_DESIGN_CATALOG[entry.stampDesignId];
    const image = images.get(entry.stampDesignId);
    if (!image) throw new Error(`未能渲染${meta.nameZh}`);

    const spot = poiMap[entry.poiId];
    measure.font = titleFont;
    const title = wrapText(measure, spot?.nameZh || meta.nameZh, 425, segmenter);
    measure.font = detailFont;
    const details = wrapText(measure, detailsText(entry), 425, segmenter);
    measure.font = noteFont;
    const note = wrapText(measure, entry.diaryNote, 425, segmenter);

    const height = Math.max(
      228,
      85 + title.length * 31 + details.length * 23 + note.length * 27,
    );

    const row: DiaryLayout = {
      entry,
      meta,
      image,
      title,
      details,
      note,
      y: cursor,
      height,
      number: i + 1,
    };

    cursor += height;
    return row;
  });

  const footer = cursor;
  const height = footer + 104;

  function paint(context: CanvasRenderingContext2D, top: number, bottom: number) {
    context.save();
    context.fillStyle = PAPER;
    context.fillRect(0, top, EXPORT_WIDTH, bottom - top);

    const tilePattern = context.createPattern(tile, 'repeat');
    if (tilePattern) {
      context.fillStyle = tilePattern;
      context.fillRect(0, top, EXPORT_WIDTH, bottom - top);
    }

    context.lineWidth = 1;
    context.strokeStyle = '#cdbf9f';
    context.beginPath();
    context.moveTo(21, top);
    context.lineTo(21, bottom);
    context.moveTo(EXPORT_WIDTH - 21, top);
    context.lineTo(EXPORT_WIDTH - 21, bottom);
    context.stroke();

    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';

    if (top < 210) {
      context.fillStyle = accent;
      context.fillRect(39, 33, 4, 100);
      context.font = 'italic 17px Georgia,serif';
      context.fillText('Seichi-Junrei', 59, 51);
      context.fillStyle = PAPER_INK;
      context.font = `700 36px ${zhSerif}`;
      context.fillText('巡礼回忆手账', 57, 98);
      context.font = `15px ${jaSerif}`;
      context.fillStyle = MUTED;
      context.fillText('駅スタンプ  /  余白に咲くスズラン', 59, 127);

      context.textAlign = 'right';
      context.fillStyle = accent;
      context.font = '700 36px Georgia,serif';
      context.fillText(`${distinct.size} / ${PAGE_COUNT}`, 674, 83);
      context.font = `14px ${zhSans}`;
      context.fillStyle = MUTED;
      context.fillText(`${entries.length} 站留印  ·  ${season === 'winter' ? '冬日巡礼' : '夏日巡礼'}`, 674, 118);

      context.textAlign = 'left';
      for (let i = 0; i < STAMP_DESIGN_LIST.length; i += 1) {
        const meta = STAMP_DESIGN_LIST[i]!;
        const x = 60 + i * 65.8;
        context.beginPath();
        context.arc(x, 165, 9.5, 0, Math.PI * 2);
        context.strokeStyle = distinct.has(meta.id) ? meta.inkColor : '#bdb09b';
        context.lineWidth = 1.7;
        context.stroke();

        if (distinct.has(meta.id)) {
          context.fillStyle = meta.inkColor;
          context.beginPath();
          context.arc(x, 165, 5.7, 0, Math.PI * 2);
          context.fill();
        }

        if (i < STAMP_DESIGN_LIST.length - 1) {
          context.strokeStyle = '#c8b99f';
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(x + 12, 165);
          context.lineTo(x + 53, 165);
          context.stroke();
        }
      }

      context.strokeStyle = '#b6a885';
      context.lineWidth = 1.3;
      context.beginPath();
      context.moveTo(39, 195);
      context.lineTo(681, 195);
      context.stroke();
    }

    for (const row of rows) {
      if (row.y + row.height <= top || row.y >= bottom) continue;

      context.save();
      context.translate(0, row.y);

      context.font = 'italic 12px Georgia,serif';
      context.fillStyle = MUTED;
      context.textAlign = 'center';
      context.fillText(`Nº ${String(row.number).padStart(2, '0')}`, 132, 20);

      context.save();
      context.translate(132, 112);
      context.rotate(((row.number * 7) % 11 - 5) * Math.PI / 180);
      context.drawImage(row.image, -85, -85, 170, 170);
      context.restore();

      context.font = `12px ${jaSerif}`;
      context.fillStyle = row.meta.inkColor;
      context.textAlign = 'center';
      context.fillText(row.meta.nameJa, 132, 209, 189);

      context.textAlign = 'left';
      context.fillStyle = row.meta.inkColor;
      context.font = `700 12px ${zhSans}`;
      context.fillText(row.meta.nameZh, 247, 27, 423);

      let y = 60;
      context.fillStyle = PAPER_INK;
      context.font = titleFont;
      for (const line of row.title) {
        context.fillText(line, 246, y);
        y += 31;
      }

      context.font = detailFont;
      context.fillStyle = MUTED;
      for (const line of row.details) {
        context.fillText(line, 248, y - 3);
        y += 23;
      }

      y += 9;

      if (row.note.length) {
        context.font = noteFont;
        context.fillStyle = PAPER_INK;

        for (const line of row.note) {
          context.fillText(line, 248, y);
          context.beginPath();
          context.moveTo(247, y + 7);
          context.lineTo(676, y + 7);
          context.strokeStyle = '#dfd6c3';
          context.lineWidth = 0.7;
          context.stroke();
          y += 27;
        }
      } else {
        context.font = `italic 15px ${zhSerif}`;
        context.fillStyle = '#82745d';
        context.fillText(row.meta.tagline, 248, y, 425);
      }

      context.setLineDash([3.5, 5]);
      context.strokeStyle = '#bcae96';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(40, row.height - 1);
      context.lineTo(680, row.height - 1);
      context.stroke();
      context.setLineDash([]);
      context.restore();
    }

    if (bottom > footer) {
      context.textAlign = 'center';
      context.fillStyle = accent;
      context.font = `16px ${jaSerif}`;
      context.fillText('余白に咲くスズラン', 360, footer + 43);
      context.font = 'italic 12px Georgia,serif';
      context.fillStyle = MUTED;
      context.fillText('Seichi-Junrei   ·   Railway Stamp Book', 360, footer + 68);
      context.strokeStyle = '#cdbf9f';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(21, footer + 86);
      context.lineTo(699, footer + 86);
      context.stroke();
    }

    context.restore();
  }

  return { height, paint };
}

const PNG_CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let i = 0; i < 8; i += 1) {
    value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  }
  return value >>> 0;
});

function pngChunk(name: string, payload: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(payload.length + 12);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  view.setUint32(0, payload.length);
  for (let i = 0; i < 4; i += 1) bytes[i + 4] = name.charCodeAt(i);
  bytes.set(payload, 8);

  let crc = 0xffffffff;
  for (let i = 4; i < bytes.length - 4; i += 1) {
    crc = (crc >>> 8) ^ PNG_CRC_TABLE[(crc ^ bytes[i]!) & 255]!;
  }

  view.setUint32(bytes.length - 4, (~crc) >>> 0);
  return buffer;
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
}

function yieldPaint(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

async function encodeLongRoll(
  roll: Roll,
  report: (value: number) => void,
): Promise<Blob> {
  const width = EXPORT_WIDTH * EXPORT_SCALE;
  const height = roll.height * EXPORT_SCALE;

  if (height > 0x7fffffff) throw new Error('手账高度超过 PNG 格式可记录的范围');

  const header = new Uint8Array(13);
  const dimensions = new DataView(header.buffer);
  dimensions.setUint32(0, width);
  dimensions.setUint32(4, height);
  header[8] = 8;
  header[9] = 6;

  const chunks: BlobPart[] = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer,
    pngChunk('IHDR', header),
  ];

  const canvas = makeCanvas(width, Math.min(BAND_HEIGHT, height));
  const context = contextOf(canvas);
  const stride = width * 4;

  function append(data: Uint8Array) {
    if (data.length) chunks.push(pngChunk('IDAT', data));
  }

  const compression = typeof CompressionStream === 'function'
    ? new CompressionStream('deflate')
    : null;
  const writer = compression?.writable.getWriter();

  let adlerA = 1;
  let adlerB = 0;

  function writeStored(raw: Uint8Array) {
    const stored = new Uint8Array(raw.length + Math.ceil(raw.length / 65535) * 5);
    let offset = 0;

    for (let start = 0; start < raw.length; start += 65535) {
      const length = Math.min(65535, raw.length - start);
      stored.set([0, length, length >>> 8, ~length, ~length >>> 8], offset);
      offset += 5;
      stored.set(raw.subarray(start, start + length), offset);
      offset += length;
    }

    for (let i = 0; i < raw.length; i += 1) {
      adlerA = (adlerA + raw[i]!) % 65521;
      adlerB = (adlerB + adlerA) % 65521;
    }

    append(stored);
  }

  async function drain() {
    if (!compression) return;

    const reader = compression.readable.getReader();
    try {
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        append(result.value);
      }
    } finally {
      reader.releaseLock();
    }
  }

  async function renderBands() {
    if (!writer) append(new Uint8Array([0x78, 0x01]));

    try {
      for (let top = 0; top < height; top += BAND_HEIGHT) {
        const rows = Math.min(BAND_HEIGHT, height - top);
        if (canvas.height !== rows) canvas.height = rows;

        context.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, -top);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';

        roll.paint(context, top / EXPORT_SCALE, (top + rows) / EXPORT_SCALE);

        const pixels = context.getImageData(0, 0, width, rows).data;
        const scanlines = new Uint8Array((stride + 1) * rows);

        for (let line = 0; line < rows; line += 1) {
          const destination = line * (stride + 1);
          scanlines[destination] = 0;
          scanlines.set(pixels.subarray(line * stride, (line + 1) * stride), destination + 1);
        }

        if (writer) await writer.write(scanlines);
        else writeStored(scanlines);

        report((top + rows) / height);
        await yieldPaint();
      }

      if (writer) {
        await writer.close();
      } else {
        const end = new Uint8Array(9);
        end.set([1, 0, 0, 255, 255]);
        const view = new DataView(end.buffer);
        view.setUint32(5, ((adlerB << 16) | adlerA) >>> 0);
        append(end);
      }
    } catch (error) {
      if (writer) {
        try {
          await writer.abort(error);
        } catch {
          // 压缩流可能已经由读取端关闭。
        }
      }
      throw error;
    } finally {
      writer?.releaseLock();
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  await Promise.all([drain(), renderBands()]);
  chunks.push(pngChunk('IEND', new Uint8Array(0)));
  return new Blob(chunks, { type: 'image/png' });
}

async function encodeRoll(
  roll: Roll,
  report: (value: number) => void,
): Promise<Blob> {
  const width = EXPORT_WIDTH * EXPORT_SCALE;
  const height = roll.height * EXPORT_SCALE;

  if (height <= 8192 && width * height <= 14000000) {
    const canvas = makeCanvas(width, height);

    try {
      const context = contextOf(canvas);
      context.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      roll.paint(context, 0, roll.height);
      const blob = await canvasBlob(canvas);

      if (blob?.size) {
        report(1);
        return blob;
      }
    } finally {
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  return encodeLongRoll(roll, report);
}

async function exportBook(
  source: HTMLDivElement,
  entries: CollectedStamp[],
  poiMap: Record<string, Spot>,
  season: Season,
  report: (value: number) => void,
): Promise<string> {
  const designs = Array.from(new Set(entries.map((entry) => entry.stampDesignId)));

  const sources = designs.map((id) => {
    const svg = source.querySelector<SVGSVGElement>(`svg[data-stamp-design="${id}"]`);
    if (!svg) throw new Error(`找不到${STAMP_DESIGN_CATALOG[id].nameZh}的矢量图`);
    return { id, markup: serializeStamp(svg) };
  });

  if (document.fonts) await document.fonts.ready;

  const images = new Map<StampDesignId, HTMLImageElement>();

  await Promise.all(sources.map(async ({ id, markup }) => {
    images.set(id, await loadStamp(markup));
  }));

  report(0.12);
  const roll = createRoll(entries, poiMap, images, season);
  const blob = await encodeRoll(roll, (value) => report(0.12 + value * 0.88));

  if (isAndroidNativeApp()) return saveAndroidFile('seichi-junrei-stamp-book.png', blob);

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'seichi-junrei-stamp-book.png';
  anchor.style.display = 'none';

  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return '巡礼回忆长图已生成，下载已启动。';
}

interface PageProps {
  index: number;
  meta: StampDesignMeta;
  entries: CollectedStamp[];
  poiMap: Record<string, Spot>;
  candidates: Spot[];
  side: 'left' | 'right' | 'single';
  transient?: boolean;
  onOpenSpot?: ((spot: Spot) => void) | undefined;
}

function BookPage({
  index,
  meta,
  entries,
  poiMap,
  candidates,
  side,
  transient = false,
  onOpenSpot,
}: PageProps) {
  const collected = entries.length > 0;
  const visited = new Set(entries.map((entry) => entry.poiId));
  const destination = candidates.find((spot) => !visited.has(spot.id)) ?? candidates[0];
  const rotation = ((index * 7) % 11) - 5;

  const edgeShadow = side === 'left'
    ? 'inset -18px 0 24px -20px #5d432b8c'
    : side === 'right'
      ? 'inset 18px 0 24px -20px #5d432b8c'
      : 'inset 7px 0 20px -16px #5d432b8c';

  return (
    <article
      aria-label={meta.nameZh}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        minWidth: 0,
        padding: '20px clamp(16px,3vw,29px) 14px',
        color: PAPER_INK,
        backgroundColor: PAPER,
        backgroundImage:
          'repeating-linear-gradient(108deg,transparent 0 6px,#70542b04 6px 7px),radial-gradient(ellipse at 28% 10%,#fffef4,#f7efdc)',
        boxShadow: edgeShadow,
        borderRadius: side === 'left' ? '11px 2px 2px 11px' : side === 'right' ? '2px 11px 11px 2px' : 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span style={{ font: 'italic 13px Georgia,serif', color: MUTED }}>
          Nº {String(index + 1).padStart(2, '0')}
        </span>
        <span style={{
          color: collected ? meta.inkColor : MUTED,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '.12em',
        }}>
          {collected ? `${entries.length} 站留印` : '未盖印'}
        </span>
      </div>

      <h3 style={{
        textAlign: 'center',
        fontFamily: SERIF,
        fontSize: 17,
        fontWeight: 700,
        margin: '10px 0 4px',
        color: collected ? meta.inkColor : PAPER_INK,
        lineHeight: 1.45,
      }}>
        {meta.nameZh}
      </h3>

      <div lang="ja" style={{ textAlign: 'center', color: MUTED, fontSize: 12, lineHeight: 1.6 }}>
        {meta.nameJa}
      </div>

      <div
        style={{
          flex: '0 0 auto',
          display: 'grid',
          placeItems: 'center',
          margin: '9px auto',
          width: 'min(100%,178px)',
          transform: `rotate(${rotation}deg)`,
        }}
      >
        <StationStampSvg designId={meta.id} size={178} faded={!collected} showTexture={collected} />
      </div>

      <div
        style={{
          textAlign: 'center',
          color: MUTED,
          fontFamily: SERIF,
          fontSize: 12,
          paddingBottom: 12,
          marginBottom: 10,
          borderBottom: `1px dashed ${RULE}`,
        }}
      >
        {meta.tagline}
      </div>

      <div
        tabIndex={transient ? -1 : 0}
        aria-label={`${meta.nameZh}的巡礼记录`}
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          paddingRight: 4,
          scrollbarWidth: 'thin',
        }}
      >
        {entries.map((entry, i) => {
          const spot = poiMap[entry.poiId];
          return (
            <section
              key={`${entry.poiId}-${entry.collectedAt}-${i}`}
              style={{
                marginBottom: 13,
                paddingBottom: 11,
                borderBottom: i < entries.length - 1 ? `1px dotted ${RULE}` : undefined,
              }}
            >
              {spot && onOpenSpot ? (
                <button
                  type="button"
                  tabIndex={transient ? -1 : 0}
                  onClick={() => onOpenSpot(spot)}
                  style={{
                    display: 'block',
                    padding: 0,
                    background: 'transparent',
                    border: 0,
                    cursor: 'pointer',
                    color: meta.inkColor,
                    fontSize: 14,
                    fontWeight: 700,
                    textAlign: 'left',
                    lineHeight: 1.6,
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  {spot.nameZh}
                </button>
              ) : (
                <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.6 }}>
                  {spot?.nameZh ?? meta.nameZh}
                </div>
              )}

              <div className="tabular-nums" style={{ fontSize: 11.5, marginTop: 4, marginBottom: 6, color: MUTED }}>
                {detailsText(entry)}
              </div>

              {entry.diaryNote && (
                <p style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  fontSize: 13,
                  lineHeight: '24px',
                  backgroundImage: 'repeating-linear-gradient(transparent 0 23px,#e3d8c4 23px 24px)',
                }}>
                  {entry.diaryNote}
                </p>
              )}
            </section>
          );
        })}

        {!collected && (
          <p style={{ fontFamily: SERIF, fontSize: 13, lineHeight: 1.9, color: MUTED, margin: '4px 0 12px' }}>
            {meta.motifDescription}
          </p>
        )}

        {destination && onOpenSpot && (!collected || !visited.has(destination.id)) && (
          <button
            type="button"
            tabIndex={transient ? -1 : 0}
            onClick={() => onOpenSpot(destination)}
            style={{
              padding: '8px 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              color: meta.inkColor,
              border: `1px solid ${meta.inkColor}66`,
              borderRadius: 6,
              fontSize: 12,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            前往{destination.nameZh}
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M1 7H12M7 2L12 7L7 12" />
            </svg>
          </button>
        )}
      </div>

      <div style={{
        paddingTop: 9,
        marginTop: 5,
        fontFamily: 'Georgia,serif',
        color: '#8c806c',
        fontSize: 10.5,
        textAlign: side === 'left' ? 'left' : 'right',
        letterSpacing: '.16em',
      }}>
        SEICHI-JUNREI  /  {String(index + 1).padStart(2, '0')}
      </div>
    </article>
  );
}

const CONTROL_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  border: '1px solid var(--border-hairline)',
  borderRadius: 9,
  color: 'var(--ink-primary)',
  background: 'var(--bg-elevated)',
  minHeight: 39,
  padding: '8px 13px',
  fontSize: 13,
};

export function StampBookView({
  collectedStamps,
  poiMap,
  season,
  reducedMotion = false,
  onOpenSpot,
}: StampBookViewProps) {
  const still = useTravelReducedMotion(reducedMotion);
  const container = React.useRef<HTMLDivElement>(null);
  const sources = React.useRef<HTMLDivElement>(null);
  const busy = React.useRef(false);
  const mounted = React.useRef(true);

  const [single, setSingle] = React.useState(false);
  const [selected, setSelected] = React.useState(0);
  const [turn, setTurn] = React.useState<Turn | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [percent, setPercent] = React.useState(0);
  const [message, setMessage] = React.useState('');

  const entries = React.useMemo(
    () => Object.values(collectedStamps)
      .filter((entry) => Boolean(STAMP_DESIGN_CATALOG[entry.stampDesignId]))
      .sort((a, b) => dateValue(a) - dateValue(b) || a.poiId.localeCompare(b.poiId)),
    [collectedStamps],
  );

  const groups = React.useMemo(() => {
    const result = new Map<StampDesignId, CollectedStamp[]>();
    for (const entry of entries) {
      const list = result.get(entry.stampDesignId) ?? [];
      list.push(entry);
      result.set(entry.stampDesignId, list);
    }
    return result;
  }, [entries]);

  const destinations = React.useMemo(() => {
    const result = new Map<StampDesignId, Spot[]>();
    for (const spot of Object.values(poiMap)) {
      const list = result.get(spot.stampDesignId) ?? [];
      list.push(spot);
      result.set(spot.stampDesignId, list);
    }
    return result;
  }, [poiMap]);

  const step = single ? 1 : 2;
  const position = Math.floor(selected / step) * step;
  const last = Math.floor((PAGE_COUNT - 1) / step) * step;
  const currentTurn = turn?.step === step && !still ? turn : null;
  const forward = currentTurn ? currentTurn.to > currentTurn.from : false;
  const count = groups.size;
  const completed = count === PAGE_COUNT;

  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  React.useEffect(() => {
    const node = container.current;
    if (!node) return;

    function measure() {
      if (!node) return;
      const width = node.getBoundingClientRect().width;
      if (width > 0) setSingle(width < 570);
    }

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(measure)
      : null;

    measure();
    observer?.observe(node);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  React.useEffect(() => {
    if (!turn) return;

    if (still || turn.step !== step) {
      setTurn(null);
      return;
    }

    const timer = window.setTimeout(() => setTurn(null), 580);
    return () => window.clearTimeout(timer);
  }, [turn, still, step]);

  function goTo(index: number) {
    if (turn) return;
    const safeIndex = Math.max(0, Math.min(PAGE_COUNT - 1, index));
    const next = Math.floor(safeIndex / step) * step;

    if (next === position) {
      setSelected(safeIndex);
      return;
    }

    if (!still) setTurn({ from: position, to: next, step });
    setSelected(safeIndex);
  }

  function page(index: number, side: 'left' | 'right' | 'single', transient = false) {
    const meta = STAMP_DESIGN_LIST[index];
    if (!meta) return null;

    return (
      <BookPage
        key={`${index}-${side}-${transient ? 'moving' : 'fixed'}`}
        index={index}
        meta={meta}
        entries={groups.get(meta.id) ?? []}
        candidates={destinations.get(meta.id) ?? []}
        poiMap={poiMap}
        side={side}
        transient={transient}
        onOpenSpot={onOpenSpot}
      />
    );
  }

  async function download() {
    if (busy.current || !sources.current) return;
    busy.current = true;
    setExporting(true);
    setPercent(0);
    setMessage('');

    const snapshot = entries.map((entry) => ({ ...entry }));
    const locations = { ...poiMap };

    try {
      const result = await exportBook(sources.current, snapshot, locations, season, (value) => {
        if (mounted.current) setPercent(Math.round(value * 100));
      });

      if (mounted.current) setMessage(result);
    } catch (error) {
      if (mounted.current) {
        setMessage(error instanceof Error ? error.message : '长图生成失败，请重新导出。');
      }
    } finally {
      busy.current = false;
      if (mounted.current) setExporting(false);
    }
  }

  const baseLeft = currentTurn && forward && !single
    ? currentTurn.from
    : position;
  const baseRight = currentTurn && !forward && !single
    ? currentTurn.from + 1
    : position + 1;

  const movingFront = currentTurn
    ? currentTurn.from + (!single && forward ? 1 : 0)
    : 0;
  const movingBack = currentTurn
    ? currentTurn.to + (!single && !forward ? 1 : 0)
    : 0;

  const exportSources = React.useMemo(() => (
    STAMP_DESIGN_LIST.filter((meta) => groups.has(meta.id)).map((meta) => (
      <StationStampSvg key={meta.id} designId={meta.id} size={512} showTexture />
    ))
  ), [groups]);

  return (
    <section
      aria-label="车站印章本"
      style={{ width: '100%', maxWidth: 1080, marginInline: 'auto', color: 'var(--ink-primary)' }}
    >
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--ink-secondary)', letterSpacing: '.2em', marginBottom: 5 }}>
            SEICHI-JUNREI / <span lang="ja">旅の記録</span>
          </div>
          <h2 style={{ display: 'flex', gap: 12, alignItems: 'baseline', flexWrap: 'wrap', margin: 0, fontFamily: SERIF, fontSize: 'clamp(24px,4vw,34px)', lineHeight: 1.3 }}>
            <span lang="ja" style={{ fontFamily: SERIF }}>駅スタンプ</span>
            <span style={{ fontSize: 15, fontWeight: 400, color: 'var(--ink-secondary)' }}>车站印章本</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={download}
          disabled={exporting}
          aria-busy={exporting}
          style={{
            ...CONTROL_STYLE,
            background: 'var(--accent-primary)',
            color: 'var(--bg-canvas)',
            borderColor: 'transparent',
            padding: '11px 17px',
            fontWeight: 600,
            cursor: exporting ? 'wait' : 'pointer',
            opacity: exporting ? 0.8 : 1,
          }}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 2V14M6 9L11 14L16 9M3 14V19H19V14" />
          </svg>
          {exporting ? `生成长图 ${percent}%` : '导出巡礼回忆长图 PNG'}
        </button>
      </header>

      <div style={{ display: 'flex', gap: 15, flexWrap: 'wrap', alignItems: 'center', marginBottom: 17 }}>
        <div style={{ flex: '0 0 auto' }}>
          <span className="tabular-nums" style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 700, color: 'var(--accent-primary)' }}>
            {count} / {PAGE_COUNT}
          </span>
          <span style={{ marginLeft: 9, color: 'var(--ink-secondary)', fontSize: 13 }}>
            {completed ? '全套集齐' : '种朱印'} · {entries.length} 站
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="朱印收集进度"
          aria-valuemin={0}
          aria-valuemax={PAGE_COUNT}
          aria-valuenow={count}
          style={{
            flex: '1 1 145px',
            minWidth: 100,
            height: 7,
            background: 'var(--accent-soft)',
            borderRadius: 9,
            overflow: 'hidden',
          }}
        >
          <div style={{
            height: '100%',
            background: 'var(--accent-primary)',
            transformOrigin: 'left center',
            transform: `scaleX(${count / PAGE_COUNT})`,
            transition: still ? 'none' : 'transform 250ms cubic-bezier(.23,1,.32,1)',
          }} />
        </div>
      </div>

      <div role="status" aria-live="polite" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
        {message && <p style={{ margin: '0 0 13px' }}>{message}</p>}
      </div>

      <div
        ref={container}
        role="group"
        aria-label="翻阅印章本"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            goTo(position - step);
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            goTo(position + step);
          } else if (event.key === 'Home') {
            event.preventDefault();
            goTo(0);
          } else if (event.key === 'End') {
            event.preventDefault();
            goTo(last);
          }
        }}
        style={{
          position: 'relative',
          borderRadius: 16,
          padding: single ? 7 : 10,
          background: season === 'winter'
            ? 'linear-gradient(125deg,#3e617d,#203d52 55%,#344f64)'
            : 'linear-gradient(125deg,#436f5a,#254b3f 55%,#375e50)',
          boxShadow: '0 16px 40px -18px rgba(25,31,35,.48),inset 0 0 0 2px #ffffff1f',
        }}
      >
        <div
          style={{
            perspective: 1800,
            position: 'relative',
            height: 'clamp(487px,65vh,620px)',
          }}
        >
          <div
            style={{
              display: 'grid',
              height: '100%',
              gridTemplateColumns: single ? 'minmax(0,1fr)' : 'repeat(2,minmax(0,1fr))',
            }}
          >
            {single ? page(position, 'single') : (
              <>
                {page(baseLeft, 'left')}
                {page(baseRight, 'right')}
              </>
            )}
          </div>

          {!single && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 16,
                pointerEvents: 'none',
                background: 'linear-gradient(90deg,transparent,#58391b19 43%,#674a2c44 50%,#58391b19 57%,transparent)',
              }}
            />
          )}

          {currentTurn && (
            <motion.div
              key={`${currentTurn.from}-${currentTurn.to}`}
              aria-hidden="true"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: forward ? -180 : 180 }}
              transition={{ duration: 0.48, ease: [0.77, 0, 0.175, 1] }}
              onAnimationComplete={() => setTurn(null)}
              style={{
                position: 'absolute',
                width: single ? '100%' : '50%',
                height: '100%',
                top: 0,
                left: single ? 0 : forward ? '50%' : 0,
                transformStyle: 'preserve-3d',
                transformOrigin: single ? '50% 50%' : forward ? '0% 50%' : '100% 50%',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  boxShadow: '0 12px 28px rgba(49,35,22,.18)',
                }}
              >
                {page(movingFront, single ? 'single' : forward ? 'right' : 'left', true)}
              </div>

              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  boxShadow: '0 12px 28px rgba(49,35,22,.18)',
                }}
              >
                {page(movingBack, single ? 'single' : forward ? 'left' : 'right', true)}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 9, marginTop: 17 }}>
        <button
          type="button"
          onClick={() => goTo(position - step)}
          disabled={position === 0 || Boolean(turn)}
          style={{
            ...CONTROL_STYLE,
            opacity: position === 0 ? 0.4 : 1,
            cursor: position === 0 || turn ? 'default' : 'pointer',
          }}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M11 3L5 8L11 13" />
          </svg>
          上一页
        </button>

        <span aria-live="polite" className="tabular-nums" style={{ fontFamily: 'Georgia,serif', fontSize: 16, color: 'var(--ink-secondary)' }}>
          {single ? position + 1 : `${position + 1} – ${Math.min(PAGE_COUNT, position + 2)}`} / {PAGE_COUNT}
        </span>

        <button
          type="button"
          onClick={() => goTo(position + step)}
          disabled={position >= last || Boolean(turn)}
          style={{
            ...CONTROL_STYLE,
            opacity: position >= last ? 0.4 : 1,
            cursor: position >= last || turn ? 'default' : 'pointer',
          }}
        >
          下一页
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M5 3L11 8L5 13" />
          </svg>
        </button>
      </div>

      <div
        role="group"
        aria-label="按朱印跳转"
        style={{
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 7,
          marginTop: 15,
        }}
      >
        {STAMP_DESIGN_LIST.map((meta, i) => {
          const visible = i >= position && i < position + step;
          const collected = groups.has(meta.id);

          return (
            <button
              type="button"
              key={meta.id}
              title={meta.nameZh}
              aria-label={`${meta.nameZh}，${collected ? '已盖印' : '未盖印'}`}
              aria-current={visible ? 'page' : undefined}
              disabled={Boolean(turn)}
              onClick={() => goTo(i)}
              style={{
                minWidth: 32,
                minHeight: 32,
                borderRadius: '50%',
                fontFamily: 'Georgia,serif',
                fontSize: 12,
                fontWeight: 700,
                background: collected ? meta.inkColor : 'var(--bg-surface)',
                color: collected ? '#fff' : 'var(--ink-secondary)',
                border: `1px ${collected ? 'solid' : 'dashed'} ${collected ? meta.inkColor : 'var(--border-dashed)'}`,
                outline: visible ? '2px solid var(--accent-primary)' : undefined,
                outlineOffset: 2,
                cursor: turn ? 'default' : 'pointer',
              }}
            >
              {String(i + 1).padStart(2, '0')}
            </button>
          );
        })}
      </div>

      <div ref={sources} hidden aria-hidden="true" style={{ display: 'none' }}>
        {exportSources}
      </div>
    </section>
  );
}
