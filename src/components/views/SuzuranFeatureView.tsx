import * as React from 'react';
import { SoyaShortcut } from './SoyaGuide';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { POI_MAP, SUZURAN_DATA } from '@/data/pois/index';
import { SuzuranSprigSvg, WaveSeigaihaDivider } from '@/assets/svg/JapanArtDecor';
import { STAMP_DESIGN_CATALOG } from '@/types/stamps';
import type { Spot } from '@/types/travel';
import {
  TravelDayPicker,
  TravelJournal,
  TravelSpotActions,
  useTravelDesk,
} from './WorksIndexWallView';

interface SuzuranFeatureViewProps {
  onOpenStampModal: (spot: Spot) => void;
}

const LOCATION_TITLES: Record<string, string> = {
  'suzuran-aomori-ferry': '青森港 · 青函渡轮',
  'suzuran-hakodate-motomachi': '函馆元町坡道',
  'suzuran-hakodate-mt': '函馆山',
  'suzuran-noboribetsu': '登别地狱谷',
  'suzuran-tarumae': '樽前山',
  'suzuran-otaru-canal': '小樽运河 · 玻璃工坊',
  'suzuran-shikotsu': '支笏湖白桦湾',
  'suzuran-sapporo-noria': '薄野 · 七号座舱',
  'suzuran-soya-cape': '稚内与宗谷岬',
};

const MOTIFS = [
  {
    kind: 'specimen',
    title: 'S-39-112 · 七朵标本',
    source: 0,
    location: 'suzuran-soya-cape',
  },
  {
    kind: 'perfume',
    title: '磨砂玻璃铃兰香水',
    source: 1,
    location: 'suzuran-sapporo-noria',
  },
  {
    kind: 'bracelet',
    title: '深蓝编绳与素木珠',
    source: 3,
    location: 'suzuran-noboribetsu',
  },
  {
    kind: 'glass',
    title: '小樽的玻璃铃兰',
    source: 4,
    location: 'suzuran-otaru-canal',
  },
  {
    kind: 'snow',
    title: '支笏湖的雪下灯',
    source: 5,
    location: 'suzuran-shikotsu',
  },
  {
    kind: 'swallow',
    title: '压花器里的小燕子',
    source: 2,
    location: 'suzuran-soya-cape',
  },
] as const;

type MotifKind = (typeof MOTIFS)[number]['kind'];

const pageVariants = {
  entering: (direction: number) => ({
    opacity: 0,
    rotateY: direction * 8,
    y: 5,
  }),
  reading: { opacity: 1, rotateY: 0, y: 0 },
  leaving: (direction: number) => ({
    opacity: 0,
    rotateY: direction * -6,
    y: 3,
  }),
};

function MotifDrawing({ kind }: { kind: MotifKind }) {
  return (
    <svg
      viewBox="0 0 100 84"
      className="sz-drawing"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'specimen' && (
        <g>
          <rect x="20" y="5" width="60" height="74" rx="2" />
          <path d="M26 12H74V61H26ZM26 67H45M26 72H52M59 67H74V73H59Z" />
          <path d="M43 56Q52 44 52 22Q55 14 66 17M44 55Q29 49 33 29Q46 36 44 55ZM45 55Q48 39 61 31Q63 49 45 55Z" />
          {Array.from({ length: 7 }, (_, index) => {
            const x = 56 + Math.sin(index * 0.64) * 7;
            const y = 17 + index * 4.2;
            return (
              <path
                key={index}
                transform={`translate(${x} ${y})`}
                d="M-2 0Q1-3 3 0L4 3Q2 5 0 3Q-2 5-3 3Z"
                fill="var(--j-surface)"
                strokeWidth="1.1"
              />
            );
          })}
        </g>
      )}
      {kind === 'perfume' && (
        <g>
          <path d="M38 9H62V20H38ZM41 20V28L27 35Q22 38 22 44V68Q22 75 29 75H71Q78 75 78 68V44Q78 38 73 35L59 28V20" />
          <path d="M41 25H59M27 40H73V69H27ZM37 9V5H56L59 9" />
          <path d="M49 64Q54 53 49 46M49 61Q36 56 39 48Q48 51 49 61ZM50 53Q56 43 64 48Q63 57 50 57" />
          <path d="M32 44V60M69 49V64" opacity=".35" />
          <path d="M62 9 58 13 62 15" stroke="var(--j-warm)" />
        </g>
      )}
      {kind === 'bracelet' && (
        <g>
          <ellipse cx="47" cy="40" rx="31" ry="24" transform="rotate(-22 47 40)" />
          <ellipse cx="47" cy="40" rx="27" ry="20" transform="rotate(-22 47 40)" />
          <path d="M19 48Q14 21 40 16M27 58Q46 71 69 51M72 48Q85 46 86 33M73 51Q84 61 85 72M79 42Q86 43 89 48" />
          <circle cx="68" cy="53" r="10" fill="var(--j-surface)" />
          <circle cx="68" cy="53" r="6" stroke="var(--j-gold)" />
          <path d="M65 49Q71 47 72 54M61 52Q61 58 68 60" />
          <circle cx="85" cy="72" r="2.5" />
          <circle cx="86" cy="33" r="2.5" />
        </g>
      )}
      {kind === 'glass' && (
        <g>
          <circle cx="50" cy="8" r="4" />
          <path d="M50 12Q41 25 48 42L51 65M50 16Q62 14 68 26M48 24Q38 21 33 31M47 32Q60 27 65 40M48 40Q34 38 31 49M49 48Q60 48 62 57" />
          {[
            [68, 26],
            [33, 31],
            [65, 40],
            [31, 49],
            [62, 57],
          ].map(([x, y], index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              <path d="M-6 6Q-5-2 0-2Q5-2 6 6L8 10Q4 13 0 10Q-4 13-8 10Z" fill="var(--j-wash)" />
              <path d="M-3 1-4 5" stroke="var(--j-surface)" strokeWidth="2.5" />
            </g>
          ))}
          <path d="M51 71Q30 73 24 59Q41 55 51 71ZM51 71Q64 64 78 69Q67 79 51 71Z" />
        </g>
      )}
      {kind === 'snow' && (
        <g>
          <path d="M9 52Q25 44 38 51T65 51 91 49M12 60Q28 54 43 60T85 58M20 69Q44 63 78 69" />
          <path d="M50 53V30M50 49Q32 45 30 29Q45 30 50 49ZM50 48Q51 31 70 29Q68 45 50 48Z" />
          <path d="M42 32Q35 24 43 20Q43 11 50 17Q56 10 58 20Q66 24 58 32Q50 38 42 32Z" fill="var(--j-wash)" />
          <circle cx="50" cy="25" r="4" stroke="var(--j-gold)" />
          <path d="M19 18V27M15 22H23M79 11V20M75 15H83M75 40V46M72 43H78" />
        </g>
      )}
      {kind === 'swallow' && (
        <g>
          <rect x="12" y="18" width="56" height="57" rx="3" />
          <path d="M20 18V75M15 28H25M15 39H25M15 50H25M15 61H25M31 63H58M31 69H49" />
          <path
            d="M30 42Q39 42 46 36Q45 24 34 17Q48 17 56 28Q67 15 88 12Q71 23 68 34L82 39 65 40Q57 49 47 52L51 43 38 50Z"
            fill="var(--j-wash)"
          />
          <path d="M51 36Q56 34 61 34M66 30H67" />
        </g>
      )}
    </svg>
  );
}

const featureStyles = `
.sz{
  --sz-leaf:#456e60;
  --sz-blue:#315c77;
  --sz-copy:var(--j-ink);
}
.sz[data-night="true"]{--sz-leaf:#afd4b8;--sz-blue:#a8cde4}
.sz .sz-cover{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  border:1px solid var(--j-line);
  background:var(--j-surface);
  border-radius:4px 16px 16px 4px;
  overflow:hidden;
  box-shadow:var(--j-shadow);
}
.sz .sz-front{
  display:grid;
  grid-template-columns:minmax(0,1fr) auto;
  gap:14px;
  align-items:center;
  padding:clamp(18px,3.5vw,44px);
  min-height:340px;
  position:relative;
  background-image:linear-gradient(110deg,var(--j-wash),transparent 80%);
}
.sz .sz-front::before{content:"";position:absolute;inset:12px;border:1px solid var(--j-line);pointer-events:none}
.sz .sz-flower{display:grid;justify-items:center;align-content:center;gap:14px;position:relative}
.sz .sz-flower>svg{display:block;width:min(100%,225px);height:auto;max-height:280px;color:var(--sz-leaf)}
.sz .sz-specimen-number{font-family:var(--j-mono);font-size:12px;letter-spacing:.14em;color:var(--sz-blue);text-align:center}
.sz .vertical-jp{
  writing-mode:vertical-rl;
  text-orientation:upright;
  font-family:var(--j-serif);
  font-size:clamp(24px,3.4vw,38px);
  line-height:1.35;
  letter-spacing:.13em;
  white-space:nowrap;
  color:var(--sz-blue);
  font-weight:500;
  justify-self:center;
}
.sz .sz-intro{display:grid;align-content:center;gap:19px;padding:clamp(18px,3vw,38px);border-top:1px solid var(--j-line)}
.sz .sz-intro h1{font-size:clamp(27px,4vw,40px);letter-spacing:.08em}
.sz .sz-intro .sz-opening{font-family:var(--j-serif);font-size:16px;line-height:2.05;color:var(--j-muted)}
.sz .sz-person{display:grid;gap:4px;padding-top:13px;border-top:1px solid var(--j-line)}
.sz .sz-person h3{font-size:20px}
.sz .sz-person p{font-size:14px;line-height:1.9;color:var(--j-muted)}
.sz .sz-home{position:relative;display:grid;gap:8px;margin:20px 0;padding:18px 20px;border:1px dashed var(--sz-leaf);background:var(--j-wash);border-radius:9px}
.sz .sz-home h2{font-size:20px;color:var(--sz-leaf)}
.sz .sz-home p{font-family:var(--j-serif);font-size:15px;line-height:1.95}
.sz .sz-divider{margin:22px 0;color:var(--j-accent);opacity:.65}
.sz .sz-divider svg{display:block;width:100%;height:auto;max-height:40px}
.sz .sz-section-head{display:grid;gap:6px;margin:22px 0 16px}
.sz .sz-motifs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,228px),1fr));gap:12px}
.sz .sz-object{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  text-align:left;
  gap:8px;
  padding:17px;
  border:1px solid var(--j-line);
  border-radius:10px;
  background:var(--j-surface);
  color:var(--j-ink);
  line-height:1.7;
  transition:border-color .2s,box-shadow .2s;
}
.sz .sz-object:hover{border-color:var(--sz-leaf);box-shadow:var(--j-shadow)}
.sz .sz-object-inner{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;width:100%}
.sz .sz-drawing{width:100px;height:84px;color:var(--sz-blue);display:block}
.sz .sz-object strong{font-family:var(--j-serif);font-size:17px}
.sz .sz-object-text{font-size:13px;color:var(--j-muted);line-height:1.85}
.sz .sz-object-link{margin-top:auto;padding-top:9px;font-size:12px;color:var(--j-accent);font-weight:600}
.sz .sz-toc{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,148px),1fr));gap:8px;margin:16px 0 22px}
.sz .sz-toc li{display:flex}
.sz .sz-toc button{
  width:100%;
  display:flex;
  align-items:center;
  gap:8px;
  padding:11px 10px;
  border:1px solid var(--j-line);
  background:var(--j-surface);
  color:var(--j-ink);
  border-radius:7px;
  text-align:left;
  font-size:13px;
  line-height:1.55;
  min-height:52px;
  white-space:normal;
}
.sz .sz-toc button:hover{border-color:var(--j-accent)}
.sz .sz-toc button[aria-current="page"]{background:var(--j-ink);border-color:var(--j-ink);color:var(--j-paper)}
.sz .sz-toc-num{font-family:var(--j-mono);opacity:.75;font-size:12px;flex:0 0 auto}
.sz .sz-toc-name{flex:1 1 auto}
.sz .sz-toc-mark{font-size:12px;flex:0 0 auto}
.sz .sz-reader{scroll-margin-top:92px;outline-offset:5px;border-radius:9px}
.sz .sz-pagebar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:13px 0}
.sz .sz-pagebar .j-btn{font-size:13px}
.sz .sz-page-counter{font-family:var(--j-mono);font-size:13px;color:var(--j-muted)}
.sz .sz-binding{perspective:1500px;border-radius:5px 13px 13px 5px}
.sz .sz-spread{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  background:var(--j-surface);
  border:1px solid var(--j-line);
  border-radius:5px 13px 13px 5px;
  box-shadow:0 6px 0 -3px var(--j-paper),0 7px 0 -3px var(--j-line),var(--j-shadow);
  transform-origin:center center;
  backface-visibility:hidden;
}
.sz .sz-leaf{
  padding:clamp(17px,3vw,34px);
  display:flex;
  flex-direction:column;
  gap:17px;
}
.sz .sz-leaf:first-child{border-bottom:1px solid var(--j-line)}
.sz .sz-leaf h3{font-size:clamp(22px,3vw,30px)}
.sz .sz-ja{font-family:var(--j-serif);font-size:14px;color:var(--j-muted);margin-top:6px}
.sz .sz-date{font-size:14px;padding:10px 0;display:grid;gap:4px;border-top:1px solid var(--j-line);border-bottom:1px solid var(--j-line)}
.sz .sz-date span{color:var(--sz-blue)}
.sz .sz-quote{font-family:var(--j-serif);font-size:clamp(17px,2vw,22px);line-height:2.1;letter-spacing:.035em;position:relative;padding:22px 0 12px}
.sz .sz-quote::before{content:"“";position:absolute;top:-9px;left:0;font-family:Georgia,serif;font-size:49px;line-height:1;color:var(--sz-leaf);opacity:.65}
.sz .sz-quote cite{display:block;margin-top:16px;font-family:var(--j-sans);font-size:12px;font-style:normal;color:var(--j-muted);text-align:right;letter-spacing:0}
.sz .sz-air{margin-top:auto;border-top:1px dashed var(--j-line);padding-top:14px;display:grid;gap:6px}
.sz .sz-air p{font-family:var(--j-serif);font-size:15px;line-height:2}
.sz .sz-seal{display:flex;align-items:center;gap:13px;padding:13px 0;border-top:1px dashed var(--j-line);border-bottom:1px dashed var(--j-line)}
.sz .sz-seal-symbol{
  display:grid;
  place-content:center;
  flex:0 0 58px;
  width:58px;
  height:58px;
  border:3px double currentColor;
  border-radius:50%;
  background:#faf5e8;
  transform:rotate(-7deg);
  font-family:var(--j-serif);
  font-size:17px;
  font-weight:700;
  letter-spacing:.08em;
}
.sz .sz-seal-text{display:grid;gap:3px;flex:1 1 auto}
.sz .sz-seal-text strong{font-family:var(--j-serif);font-size:15px}
.sz .sz-page-foot{margin-top:auto;padding-top:3px;font-family:var(--j-mono);font-size:11px;letter-spacing:.1em;color:var(--j-muted)}
.sz .sz-timeline{margin-top:24px;padding:16px 18px;border-top:3px double var(--j-line);border-bottom:3px double var(--j-line)}
.sz .sz-timeline summary{font-family:var(--j-serif);font-size:18px;font-weight:600}
.sz .sz-timeline ol{list-style:none;padding:0;margin-top:18px}
.sz .sz-timeline li{position:relative;display:grid;gap:4px;padding:0 0 22px 23px;border-left:1px solid var(--j-line)}
.sz .sz-timeline li:last-child{padding-bottom:0}
.sz .sz-timeline li::before{content:"";position:absolute;left:-5px;top:8px;width:9px;height:9px;background:var(--sz-leaf);border:2px solid var(--j-paper);border-radius:50%}
.sz .sz-timeline h4{font-size:17px}
.sz .sz-timeline li p{font-size:14px;line-height:1.85}
.sz .sz-colophon{margin-top:21px}
.sz[data-reduced="true"] .sz-object{transition:none}
@container travel-journal (min-width:690px){
  .sz .sz-cover{grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr)}
  .sz .sz-intro{border-top:0;border-left:1px solid var(--j-line);box-shadow:inset 8px 0 15px -15px var(--j-ink)}
  .sz .sz-spread{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sz .sz-leaf:first-child{border-bottom:0;border-right:1px solid var(--j-line);box-shadow:inset -9px 0 16px -17px var(--j-ink)}
  .sz .sz-leaf:last-child{box-shadow:inset 9px 0 16px -17px var(--j-ink)}
}
@container travel-journal (min-width:980px){
  .sz .sz-motifs{grid-template-columns:repeat(3,minmax(0,1fr))}
  .sz .sz-toc{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@container travel-journal (max-width:340px){
  .sz .sz-pagebar .j-btn{font-size:12px;padding:7px 9px}
  .sz .sz-page-counter{font-size:12px}
  .sz .sz-front{gap:8px;padding:20px}
  .sz .sz-toc{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sz .sz-toc button{padding:9px 7px;gap:5px;font-size:12px}
}
@media(prefers-reduced-motion:reduce){.sz .sz-object{transition:none}}
`;

export function SuzuranFeatureView({
  onOpenStampModal,
}: SuzuranFeatureViewProps) {
  const desk = useTravelDesk(onOpenStampModal);
  const prefersReducedMotion = useReducedMotion();
  const quiet = desk.reducedMotion || Boolean(prefersReducedMotion);
  const locations = SUZURAN_DATA.realLocations;
  const [reading, setReading] = React.useState({ page: 0, direction: 1 });
  const readerRef = React.useRef<HTMLElement>(null);
  const current = locations[reading.page]!;
  const spot = POI_MAP[current.poiId];
  const design = spot ? STAMP_DESIGN_CATALOG[spot.stampDesignId] : undefined;
  const collectedCount = locations.filter((location) =>
    desk.stamped.has(location.poiId),
  ).length;
  const collected = desk.stamped.has(current.poiId);

  function goToPage(page: number, bringIntoView = false) {
    if (page < 0 || page >= locations.length) return;
    setReading((previous) =>
      previous.page === page
        ? previous
        : { page, direction: page > previous.page ? 1 : -1 },
    );
    if (bringIntoView) {
      readerRef.current?.focus({ preventScroll: true });
      readerRef.current?.scrollIntoView?.({
        behavior: quiet ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  function handleReaderKey(event: React.KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input,select,textarea,[contenteditable="true"]')
    ) {
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToPage(reading.page - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToPage(reading.page + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToPage(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToPage(locations.length - 1);
    }
  }

  function pageControls(bottom: boolean) {
    return (
      <div className="sz-pagebar">
        <button
          type="button"
          className="j-btn"
          disabled={reading.page === 0}
          onClick={() => goToPage(reading.page - 1, bottom)}
        >
          ← 上一页
        </button>
        <span
          className="sz-page-counter"
          aria-live={bottom ? 'off' : 'polite'}
          aria-atomic="true"
        >
          {String(reading.page + 1).padStart(2, '0')} /{' '}
          {String(locations.length).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="j-btn"
          disabled={reading.page === locations.length - 1}
          onClick={() => goToPage(reading.page + 1, bottom)}
        >
          下一页 →
        </button>
      </div>
    );
  }

  return (
    <TravelJournal desk={desk} className="sz" label="铃兰特别文学专栏">
      <style>{featureStyles}</style>
      <header className="sz-cover">
        <div className="sz-front">
          <div className="sz-flower">
            <SuzuranSprigSvg />
            <div className="sz-specimen-number">
              S-39-112
              <br />
              宗谷郡 · 六月二日
            </div>
          </div>
          <div className="vertical-jp" lang="ja">
            {SUZURAN_DATA.titleJa}
          </div>
        </div>
        <div className="sz-intro">
          <div>
            <div className="j-eyebrow">02 / A literary journey</div>
            <h1>{SUZURAN_DATA.titleZh}</h1>
          </div>
          <p className="sz-opening">
            一张标本纸上有七朵铃兰。沿着它的采集地往北走，途中会经过一座港口、一间玻璃工坊，还有山与湖之间那一道极窄的蓝。
          </p>
          {SUZURAN_DATA.protagonists.map((person, index) => (
            <section className="sz-person" key={person.name}>
              <span className="j-eyebrow">
                PERSON / {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{person.name}</h3>
              <p>{person.role}</p>
            </section>
          ))}
        </div>
      </header>

      <aside className="sz-home">
        <div className="j-eyebrow">Literary homeport</div>
        <h2>虚构母港 · 香崎</h2>
        <p>{SUZURAN_DATA.fictionalHomeport.name}</p>
        <p>
          香崎是小说里的滨海大学城。压叶馆的标本柜、废弃红砖温室和天井川河堤都留在书页里，没有现实经纬度。实地对照从青森港开始。
        </p>
      </aside>

      <section aria-labelledby="suzuran-motif-heading">
        <div className="sz-section-head">
          <div className="j-eyebrow">The objects / 01–06</div>
          <h2 className="j-subtitle" id="suzuran-motif-heading">
            她们带在身边的六件东西
          </h2>
          <p className="j-small">翻看一件器物，找到它在旅途里留下的那一页。</p>
        </div>
        <div className="sz-motifs">
          {MOTIFS.map((motif, index) => {
            const page = locations.findIndex(
              (location) => location.id === motif.location,
            );
            return (
              <button
                type="button"
                className="sz-object"
                key={motif.kind}
                onClick={() => goToPage(page, true)}
                aria-label={`${motif.title}，翻到${LOCATION_TITLES[motif.location]}`}
              >
                <span className="sz-object-inner">
                  <MotifDrawing kind={motif.kind} />
                  <span className="j-eyebrow">
                    OBJ. {String(index + 1).padStart(2, '0')}
                  </span>
                </span>
                <strong>{motif.title}</strong>
                <span className="sz-object-text">
                  {SUZURAN_DATA.coreMotifs[motif.source]}
                </span>
                <span className="sz-object-link">
                  {LOCATION_TITLES[motif.location]} ↗
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="sz-divider" aria-hidden="true">
        <WaveSeigaihaDivider />
      </div>

      <section aria-labelledby="suzuran-real-heading">
        <div className="j-between">
          <div className="sz-section-head">
            <div className="j-eyebrow">Nine places / Aomori to Soya</div>
            <h2 className="j-subtitle" id="suzuran-real-heading">
              从青森港到宗谷岬
            </h2>
            <p className="j-small">
              现实圣地对照书页 · 已盖 {collectedCount} / {locations.length} 处
            </p>
          </div>
          <TravelDayPicker desk={desk} />
        </div>
        <nav aria-label="铃兰现实圣地章节目录">
          <ol className="sz-toc">
            {locations.map((location, index) => (
              <li key={location.id}>
                <button
                  type="button"
                  aria-current={reading.page === index ? 'page' : undefined}
                  onClick={() => goToPage(index, true)}
                >
                  <span className="sz-toc-num">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="sz-toc-name">
                    {LOCATION_TITLES[location.id] ?? location.nameZh}
                  </span>
                  {desk.stamped.has(location.poiId) && (
                    <span className="sz-toc-mark" aria-label="已盖章">✓</span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <section
          className="sz-reader"
          ref={readerRef}
          tabIndex={0}
          aria-label="现实圣地对照书，使用左右方向键翻页"
          onKeyDown={handleReaderKey}
        >
          {pageControls(false)}
          <div className="sz-binding">
            <AnimatePresence initial={false} mode="wait" custom={reading.direction}>
              <motion.article
                className="sz-spread"
                key={current.id}
                custom={reading.direction}
                variants={pageVariants}
                initial={quiet ? false : 'entering'}
                animate="reading"
                exit={quiet ? 'reading' : 'leaving'}
                transition={{
                  duration: quiet ? 0 : 0.31,
                  ease: 'easeOut',
                }}
                aria-label={current.nameZh}
              >
                <div className="sz-leaf">
                  <div className="j-between">
                    <span className="j-eyebrow">
                      {current.prefecture} / 原文摘录
                    </span>
                    <span className="j-tag">书中时间</span>
                  </div>
                  <header>
                    <h3>{current.nameZh}</h3>
                    <p className="sz-ja" lang="ja">{current.nameJa}</p>
                  </header>
                  {current.id === 'suzuran-soya-cape' && <SoyaShortcut />}
                  <div className="sz-date">
                    <strong>{current.chapter}</strong>
                    <span>{current.storyDate}</span>
                  </div>
                  <blockquote className="sz-quote">
                    <p>{current.excerptQuote}</p>
                    <cite>《{SUZURAN_DATA.titleZh}》</cite>
                  </blockquote>
                  <div className="sz-air">
                    <div className="j-eyebrow">光线、气味与声音</div>
                    <p>{current.atmosphere}</p>
                  </div>
                  <span className="sz-page-foot">
                    {String(reading.page * 2 + 1).padStart(2, '0')} / STORY
                  </span>
                </div>

                <div className="sz-leaf">
                  <div className="j-between">
                    <span className="j-eyebrow">FIELD NOTES / 实地对照</span>
                    <span className="j-tag">
                      {desk.season === 'winter' ? '冬季行程' : '夏季行程'}
                    </span>
                  </div>
                  <h3>怎样抵达这一页</h3>
                  <div className="j-note">{current.transportNote}</div>
                  {spot && (
                    <>
                      <dl className="j-facts">
                        <div>
                          <dt>现实接驳</dt>
                          <dd>{spot.access}</dd>
                        </div>
                        <div>
                          <dt>营业时间</dt>
                          <dd>{spot.openingHours}</dd>
                        </div>
                        <div>
                          <dt>定休日</dt>
                          <dd>{spot.closedDays}</dd>
                        </div>
                        <div>
                          <dt>到访时段</dt>
                          <dd>{spot.bestTime}</dd>
                        </div>
                        {spot.recommendedDurationMin !== undefined && (
                          <div>
                            <dt>建议停留</dt>
                            <dd>{spot.recommendedDurationMin} 分钟</dd>
                          </div>
                        )}
                        {spot.estimatedCostJpy !== undefined && (
                          <div>
                            <dt>预估费用</dt>
                            <dd>¥{spot.estimatedCostJpy.toLocaleString('ja-JP')}</dd>
                          </div>
                        )}
                        <div>
                          <dt>现场笔记</dt>
                          <dd>{spot.tips}</dd>
                        </div>
                        <div>
                          <dt>天气预案</dt>
                          <dd>{spot.planB}</dd>
                        </div>
                      </dl>
                      {spot.suzuranMeta?.motif && (
                        <p className="j-small">
                          相关意象 · {spot.suzuranMeta.motif}
                        </p>
                      )}
                      {design && (
                        <div
                          className="sz-seal"
                          data-stamp-design={spot.stampDesignId}
                        >
                          <span
                            className="sz-seal-symbol"
                            style={{ color: design.inkColor }}
                            aria-hidden="true"
                          >
                            {collected ? '已印' : '朱印'}
                          </span>
                          <div className="sz-seal-text">
                            <strong>{design.nameZh}</strong>
                            <span className="j-small">{design.tagline}</span>
                          </div>
                        </div>
                      )}
                      <TravelSpotActions desk={desk} spot={spot} />
                    </>
                  )}
                  <span className="sz-page-foot">
                    {String(reading.page * 2 + 2).padStart(2, '0')} / JOURNEY
                  </span>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
          {pageControls(true)}
          <p className="j-small">
            可用左右方向键翻页，Home 与 End 键可直达首尾。故事日期与实际营业日分别列示。
          </p>
        </section>
      </section>

      <details className="sz-timeline">
        <summary>沿着故事的年月重读 · 含终章情节</summary>
        <ol>
          {SUZURAN_DATA.literaryTimeline.map((event) => (
            <li key={event.order}>
              <span className="j-eyebrow">
                {String(event.order).padStart(2, '0')} / {event.date}
              </span>
              <h4>{event.place}</h4>
              <p>{event.event}</p>
            </li>
          ))}
        </ol>
      </details>
      <footer className="sz-colophon j-between">
        <div>
          <div className="j-eyebrow">Epilogue / 終章</div>
          <p className="j-small">
            {STAMP_DESIGN_CATALOG['suzuran-soya'].nameZh}
          </p>
        </div>
        <span className="j-small">
          原文修订 · {SUZURAN_DATA.lastRevised}
        </span>
      </footer>
    </TravelJournal>
  );
}
