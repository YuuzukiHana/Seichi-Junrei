import * as React from 'react';
import {
  ONSEN_BUDGET_BASIS,
  ONSEN_ETIQUETTE_CARDS,
  ONSEN_ETIQUETTE_SOURCES,
  ONSEN_RYOKAN_CATALOG,
  ONSEN_VERIFIED_ON,
  ONSEN_WATER_AXES,
} from '../../data/onsen-etiquette';
import type {
  OnsenEtiquetteIcon,
  OnsenRyokanEntry,
  OnsenSource,
} from '../../data/onsen-etiquette';
import { REGION_META } from '../../types/travel';
import type { Season } from '../../types/travel';

export interface OnsenSanctuaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  /** 传出温泉目录的稳定 ID，由宿主对应到地图地点。 */
  onSelectPoi?: (poiId: string) => void;
}

type View = 'explore' | 'compare' | 'etiquette';
type BathFilter = 'all' | 'room' | 'kashikiri';

interface Selection {
  ids: string[];
  toggle: (id: string) => void;
}

const MAX_COMPARISON = 3;
const JPY = new Intl.NumberFormat('ja-JP', {
  maximumFractionDigits: 0,
});
const money = (value: number): string => `¥${JPY.format(value)}`;

const PLOT_COLORS = [
  'var(--os-plot-1)',
  'var(--os-plot-2)',
  'var(--os-plot-3)',
] as const;

const DASHES = ['', '7 3', '2 4'] as const;

const FILTERS: readonly { id: BathFilter; text: string }[] = [
  { id: 'all', text: '全部' },
  { id: 'room', text: '客室露天' },
  { id: 'kashikiri', text: '贷切风吕' },
];

const STYLES = `
.os-sanctuary {
  --os-default-bg:#eff4f6;
  --os-default-paper:#fcfdfd;
  --os-default-ink:#203c4a;
  --os-default-muted:#536d78;
  --os-default-line:#cbdce3;
  --os-winter:#23668b;
  --os-summer:#196c5b;
  --os-winter-soft:#e1eff7;
  --os-summer-soft:#e0f1e7;
  --os-winter-sky:#d5eaf6;
  --os-summer-sky:#d9edde;
  --os-winter-hill:#6496b0;
  --os-summer-hill:#4a896e;
  --os-fallback-accent:var(--os-winter);
  --os-soft-fallback:var(--os-winter-soft);
  --os-sky:var(--os-winter-sky);
  --os-hill:var(--os-winter-hill);
  --os-bg:var(--bg-primary,var(--bg-main,var(--page-bg,var(--bg,var(--os-default-bg)))));
  --os-paper:var(--card-bg,var(--panel-bg,var(--surface,var(--paper,var(--os-default-paper)))));
  --os-ink:var(--text-primary,var(--text-main,var(--ink,var(--text,var(--os-default-ink)))));
  --os-muted:var(--text-secondary,var(--text-muted,var(--muted,var(--os-default-muted))));
  --os-line:var(--border-color,var(--line,var(--border,var(--os-default-line))));
  --os-accent:var(--accent-color,var(--theme-accent,var(--accent,var(--os-fallback-accent))));
  --os-soft:var(--os-soft-fallback);
  --os-strong:var(--os-fallback-accent);
  --os-plot-1:var(--os-fallback-accent);
  --os-plot-2:#b45525;
  --os-plot-3:#8250ae;
  --os-warn:#955014;
  --os-warn-bg:#fdf0dc;
  --os-on-strong:#fff;
  --os-art-sun:#e6ad70;
  --os-art-snow:#f9fcff;
  --os-depth:0 24px 100px rgb(9 29 43 / .26);
  --os-font:var(--font-sans, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif);
  --os-serif:var(--font-serif, "Songti SC", "STSong", "Noto Serif CJK SC", "Yu Mincho", serif);
  color-scheme:light;
  position:fixed;
  inset:0;
  z-index:2147483600;
  width:100%;
  max-width:none;
  height:100%;
  height:100dvh;
  max-height:none;
  margin:0;
  padding:18px;
  padding-top:max(18px,env(safe-area-inset-top));
  padding-right:max(18px,env(safe-area-inset-right));
  padding-bottom:max(18px,env(safe-area-inset-bottom));
  padding-left:max(18px,env(safe-area-inset-left));
  border:0;
  overflow:hidden;
  background:rgb(5 25 36 / .48);
  color:var(--os-ink);
  font-family:var(--os-font);
  font-size:14px;
  font-weight:400;
  line-height:1.65;
  text-align:left;
  letter-spacing:normal;
  isolation:isolate;
  -webkit-text-size-adjust:100%;
}
.os-sanctuary[open] { display:grid; place-items:center; }
.os-sanctuary:not([open]) { display:none; }
.os-sanctuary::backdrop { background:transparent; backdrop-filter:blur(7px); }
.os-sanctuary[data-os-season="summer"] {
  --os-fallback-accent:var(--os-summer);
  --os-soft-fallback:var(--os-summer-soft);
  --os-sky:var(--os-summer-sky);
  --os-hill:var(--os-summer-hill);
}
@media (prefers-color-scheme:dark) {
  .os-sanctuary {
    --os-default-bg:#122129;
    --os-default-paper:#1a2d36;
    --os-default-ink:#e5f1f5;
    --os-default-muted:#abc2cd;
    --os-default-line:#37515e;
    --os-winter:#8ec9f0;
    --os-summer:#84d8b5;
    --os-winter-soft:#233f50;
    --os-summer-soft:#204338;
    --os-winter-sky:#233f50;
    --os-summer-sky:#1d423a;
    --os-winter-hill:#71a4bf;
    --os-summer-hill:#70b596;
    --os-plot-2:#f4aa75;
    --os-plot-3:#ceb0fa;
    --os-warn:#efbe81;
    --os-warn-bg:#403223;
    --os-on-strong:#10242c;
    --os-art-sun:#f0cda0;
    color-scheme:dark;
  }
}
:where([data-theme="light"],[data-theme="day"],[data-theme$="-light"],[data-theme$="-day"],[data-mode="light"],[data-time="day"],[data-time-of-day="day"],.light,.theme-light,.day-mode) .os-sanctuary {
  --os-default-bg:#eff4f6;
  --os-default-paper:#fcfdfd;
  --os-default-ink:#203c4a;
  --os-default-muted:#536d78;
  --os-default-line:#cbdce3;
  --os-winter:#23668b;
  --os-summer:#196c5b;
  --os-winter-soft:#e1eff7;
  --os-summer-soft:#e0f1e7;
  --os-winter-sky:#d5eaf6;
  --os-summer-sky:#d9edde;
  --os-winter-hill:#6496b0;
  --os-summer-hill:#4a896e;
  --os-plot-2:#b45525;
  --os-plot-3:#8250ae;
  --os-warn:#955014;
  --os-warn-bg:#fdf0dc;
  --os-on-strong:#fff;
  --os-art-sun:#e6ad70;
  color-scheme:light;
}
:where([data-theme="dark"],[data-theme="night"],[data-theme$="-dark"],[data-theme$="-night"],[data-mode="dark"],[data-mode="night"],[data-time="night"],[data-time-of-day="night"],[data-dark="true"],.dark,.night,.theme-dark,.night-mode) .os-sanctuary {
  --os-default-bg:#122129;
  --os-default-paper:#1a2d36;
  --os-default-ink:#e5f1f5;
  --os-default-muted:#abc2cd;
  --os-default-line:#37515e;
  --os-winter:#8ec9f0;
  --os-summer:#84d8b5;
  --os-winter-soft:#233f50;
  --os-summer-soft:#204338;
  --os-winter-sky:#233f50;
  --os-summer-sky:#1d423a;
  --os-winter-hill:#71a4bf;
  --os-summer-hill:#70b596;
  --os-plot-2:#f4aa75;
  --os-plot-3:#ceb0fa;
  --os-warn:#efbe81;
  --os-warn-bg:#403223;
  --os-on-strong:#10242c;
  --os-art-sun:#f0cda0;
  color-scheme:dark;
}
@supports (color:color-mix(in srgb, white 50%, black)) {
  .os-sanctuary {
    --os-soft:color-mix(in srgb,var(--os-fallback-accent) 10%,var(--os-paper));
    --os-strong:color-mix(in srgb,var(--os-fallback-accent) 82%,var(--os-accent));
  }
}
.os-sanctuary, .os-sanctuary * { box-sizing:border-box; }
.os-sanctuary * { min-width:0; }
.os-sanctuary :where(h1,h2,h3,h4,p,figure,fieldset,legend,ol,ul,dl,dd) { margin:0; padding:0; }
.os-sanctuary :where(p,li,dd,dt,td,th,summary,label,button,a,h1,h2,h3,h4,span,strong,small) {
  overflow-wrap:anywhere;
  word-break:normal;
}
.os-sanctuary :where(button,select,input,textarea) {
  font:inherit;
  color:inherit;
  letter-spacing:inherit;
  max-width:100%;
}
.os-sanctuary button {
  border:0;
  margin:0;
  padding:0;
  background:none;
  box-shadow:none;
  font-weight:inherit;
  line-height:1.35;
  cursor:pointer;
  text-transform:none;
  touch-action:manipulation;
}
.os-sanctuary button:disabled { cursor:not-allowed; opacity:.52; }
.os-sanctuary a { color:var(--os-strong); text-underline-offset:3px; }
.os-sanctuary :where(button,a,input,textarea,summary,select,[tabindex]):focus-visible {
  outline:3px solid var(--os-plot-2);
  outline-offset:3px;
}
.os-sanctuary svg { display:block; max-width:100%; flex-shrink:0; }
.os-sanctuary input[type="checkbox"] {
  width:17px;
  height:17px;
  margin:0;
  padding:0;
  appearance:auto;
  accent-color:var(--os-strong);
  flex:0 0 auto;
  cursor:pointer;
}
.os-sanctuary input[type="checkbox"]:disabled { cursor:not-allowed; }
.os-sanctuary :where(select,textarea,input[type="date"]) {
  border:1px solid var(--os-line);
  border-radius:10px;
  padding:9px 11px;
  background:var(--os-paper);
  color:var(--os-ink);
}
.os-sanctuary select {
  width:100%;
  min-height:44px;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.os-sanctuary option { background:var(--os-paper); color:var(--os-ink); }
.os-sanctuary .os-shell {
  width:min(1180px,100%);
  height:min(940px,100%);
  max-width:100%;
  max-height:100%;
  min-height:0;
  display:grid;
  grid-template-rows:auto auto minmax(0,1fr);
  overflow:hidden;
  border:1px solid var(--os-line);
  border-radius:24px;
  background:var(--os-paper);
  box-shadow:var(--os-depth);
}
.os-sanctuary .os-header {
  position:relative;
  display:flex;
  align-items:center;
  gap:18px;
  padding:21px 25px;
  overflow:hidden;
  isolation:isolate;
  background:var(--os-soft);
}
.os-sanctuary .os-scene {
  position:absolute;
  z-index:-1;
  width:440px;
  height:100%;
  max-width:53%;
  right:19%;
  bottom:0;
  pointer-events:none;
  opacity:.64;
}
.os-sanctuary .os-brand { display:flex; align-items:center; gap:14px; flex:1; }
.os-sanctuary .os-seal {
  display:grid;
  place-items:center;
  color:var(--os-strong);
  border:1.5px solid currentColor;
  outline:1px solid currentColor;
  outline-offset:-5px;
  width:51px;
  height:56px;
  flex:0 0 auto;
  font:700 31px/1 var(--os-serif);
  border-radius:9px 9px 14px 9px;
  transform:rotate(-3deg);
}
.os-sanctuary .os-title {
  font:700 clamp(23px,2.6vw,32px)/1.28 var(--os-serif);
  letter-spacing:.09em;
  color:var(--os-ink);
}
.os-sanctuary .os-kicker {
  color:var(--os-strong);
  font-size:11px;
  font-weight:700;
  letter-spacing:.15em;
}
.os-sanctuary .os-seasons,
.os-sanctuary .os-filters {
  display:flex;
  padding:4px;
  background:var(--os-bg);
  border:1px solid var(--os-line);
  border-radius:13px;
  gap:3px;
}
.os-sanctuary .os-seasons { flex:0 0 auto; }
.os-sanctuary .os-seasons button,
.os-sanctuary .os-filters button {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  flex:1;
  min-height:36px;
  border-radius:9px;
  padding:7px 12px;
  white-space:nowrap;
  font-size:13px;
  color:var(--os-muted);
  font-weight:600;
}
.os-sanctuary .os-seasons button[aria-pressed="true"],
.os-sanctuary .os-filters button[aria-pressed="true"] {
  background:var(--os-strong);
  color:var(--os-on-strong);
}
.os-sanctuary .os-close {
  display:grid;
  place-items:center;
  flex:0 0 42px;
  min-height:42px;
  border-radius:50%;
  color:var(--os-ink);
  background:var(--os-paper);
  border:1px solid var(--os-line);
}
.os-sanctuary .os-nav {
  display:flex;
  align-items:center;
  border-bottom:1px solid var(--os-line);
  padding:0 25px;
  gap:27px;
  background:var(--os-paper);
}
.os-sanctuary .os-nav button {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  min-height:51px;
  font-weight:600;
  color:var(--os-muted);
  border-bottom:3px solid transparent;
  padding:3px 2px 0;
}
.os-sanctuary .os-nav button[aria-pressed="true"] {
  color:var(--os-strong);
  border-bottom-color:currentColor;
}
.os-sanctuary .os-count {
  display:inline-flex;
  justify-content:center;
  align-items:center;
  background:var(--os-soft);
  padding:2px 8px;
  color:var(--os-strong);
  font-size:12px;
  border-radius:20px;
  font-variant-numeric:tabular-nums;
  white-space:nowrap;
}
.os-sanctuary .os-verified {
  margin-left:auto;
  color:var(--os-muted);
  font-size:11px;
}
.os-sanctuary .os-screen { min-height:0; overflow:hidden; }
.os-sanctuary .os-scroll {
  overflow-y:auto;
  overflow-x:hidden;
  min-height:0;
  overscroll-behavior:contain;
  scrollbar-width:thin;
  scrollbar-color:var(--os-line) transparent;
  -webkit-overflow-scrolling:touch;
}
.os-sanctuary .os-explore {
  display:grid;
  height:100%;
  min-height:0;
  grid-template-columns:minmax(285px,32%) minmax(0,1fr);
}
.os-sanctuary .os-index {
  min-height:0;
  display:flex;
  flex-direction:column;
  background:var(--os-bg);
  border-right:1px solid var(--os-line);
}
.os-sanctuary .os-filter-head { padding:16px 15px 10px; }
.os-sanctuary .os-filters button { padding:6px 5px; font-size:12px; }
.os-sanctuary .os-filters { background:var(--os-paper); }
.os-sanctuary .os-filter-meta {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:7px;
  margin-top:9px;
  font-size:12px;
  color:var(--os-muted);
}
.os-sanctuary .os-label {
  display:inline-flex;
  align-items:center;
  gap:7px;
  cursor:pointer;
  min-height:30px;
}
.os-sanctuary .os-catalog-list {
  flex:1;
  padding:2px 12px 15px;
  display:flex;
  flex-direction:column;
  gap:8px;
}
.os-sanctuary .os-item {
  display:grid;
  grid-template-columns:minmax(0,1fr) auto;
  gap:0;
  flex:0 0 auto;
  border:1px solid var(--os-line);
  border-radius:14px;
  background:var(--os-paper);
  overflow:hidden;
}
.os-sanctuary .os-item[data-active="true"] {
  border-color:var(--os-strong);
  box-shadow:inset 3px 0 var(--os-strong);
  background:var(--os-soft);
}
.os-sanctuary .os-item .os-item-main {
  display:block;
  text-align:left;
  padding:12px 4px 12px 14px;
  width:100%;
}
.os-sanctuary .os-item .os-item-main:focus-visible {
  outline-offset:-4px;
  border-radius:12px;
}
.os-sanctuary .os-item-top {
  display:flex;
  align-items:center;
  gap:6px;
  flex-wrap:wrap;
  font-size:11px;
  color:var(--os-muted);
}
.os-sanctuary .os-item-top b { color:var(--os-strong); font-weight:600; }
.os-sanctuary .os-item-name {
  display:block;
  margin:5px 0 6px;
  font-weight:700;
  font-size:15px;
  line-height:1.45;
  color:var(--os-ink);
}
.os-sanctuary .os-item-foot {
  display:flex;
  align-items:center;
  gap:6px;
  flex-wrap:wrap;
  font-size:11px;
  color:var(--os-muted);
}
.os-sanctuary .os-item-foot strong {
  font-size:13px;
  font-weight:700;
  font-variant-numeric:tabular-nums;
  color:var(--os-strong);
}
.os-sanctuary .os-item .os-pick-small {
  padding:8px 11px;
  display:flex;
  align-items:center;
  justify-content:center;
}
.os-sanctuary .os-mobile-choice { display:none; }
.os-sanctuary .os-limit {
  margin:7px 0 0;
  color:var(--os-warn);
  font-size:12px;
  line-height:1.5;
}
.os-sanctuary .os-detail {
  min-height:0;
  padding:23px 26px 34px;
  background:var(--os-paper);
}
.os-sanctuary .os-location {
  display:flex;
  gap:6px;
  align-items:center;
  color:var(--os-strong);
  font-weight:600;
  font-size:12px;
  flex-wrap:wrap;
  margin-bottom:5px;
}
.os-sanctuary .os-detail-head {
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:12px;
}
.os-sanctuary .os-h2 {
  font:700 clamp(21px,2.2vw,28px)/1.4 var(--os-serif);
  color:var(--os-ink);
  letter-spacing:.035em;
}
.os-sanctuary .os-japanese {
  display:block;
  margin-top:4px;
  font-size:12px;
  font-weight:400;
  color:var(--os-muted);
}
.os-sanctuary .os-pick {
  border:1px solid var(--os-line);
  border-radius:10px;
  background:var(--os-paper);
  color:var(--os-strong);
  font-size:13px;
  font-weight:600;
  padding:8px 11px;
  white-space:nowrap;
  min-height:42px;
  flex-shrink:0;
}
.os-sanctuary .os-pick[data-picked="true"] {
  border-color:var(--os-strong);
  background:var(--os-soft);
}
.os-sanctuary .os-label[data-disabled="true"] {
  opacity:.54;
  cursor:not-allowed;
}
.os-sanctuary .os-tags { display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 15px; }
.os-sanctuary .os-tag {
  display:inline-flex;
  align-items:center;
  gap:4px;
  padding:4px 9px;
  border:1px solid var(--os-line);
  border-radius:6px;
  font-size:12px;
  font-weight:500;
  color:var(--os-muted);
  line-height:1.45;
}
.os-sanctuary .os-tag.os-highlight {
  background:var(--os-soft);
  border-color:transparent;
  color:var(--os-strong);
  font-weight:700;
}
.os-sanctuary .os-hero-grid {
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1.14fr);
  align-items:center;
  border:1px solid var(--os-line);
  border-radius:17px;
  overflow:hidden;
  background:var(--os-soft);
}
.os-sanctuary .os-hero-copy { padding:18px; display:grid; gap:13px; }
.os-sanctuary .os-mini-heading {
  font-size:12px;
  font-weight:700;
  letter-spacing:.06em;
  color:var(--os-strong);
}
.os-sanctuary .os-season-title {
  font:700 21px/1.4 var(--os-serif);
  margin:4px 0 6px;
  color:var(--os-ink);
}
.os-sanctuary .os-copy { font-size:13px; line-height:1.8; color:var(--os-ink); }
.os-sanctuary .os-muted { color:var(--os-muted); font-size:12px; line-height:1.65; }
.os-sanctuary .os-radar {
  width:100%;
  padding:10px 6px;
  text-align:center;
  margin:auto;
  max-width:430px;
}
.os-sanctuary .os-radar svg { width:100%; height:auto; overflow:visible; }
.os-sanctuary .os-radar text { font-family:var(--os-font); }
.os-sanctuary .os-radar figcaption {
  color:var(--os-muted);
  font-size:11px;
  line-height:1.5;
  padding:0 6px;
}
.os-sanctuary .os-grid-line { stroke:var(--os-muted); stroke-opacity:.34; }
.os-sanctuary .os-radar-label { fill:var(--os-ink); font-size:13px; font-weight:600; }
.os-sanctuary .os-legend {
  display:flex;
  align-items:center;
  justify-content:center;
  flex-wrap:wrap;
  gap:7px 15px;
  margin:0 0 10px;
}
.os-sanctuary .os-legend span {
  display:inline-flex;
  align-items:center;
  gap:5px;
  font-size:12px;
  font-weight:600;
}
.os-sanctuary .os-legend svg { width:28px; height:12px; }
.os-sanctuary .os-section {
  margin-top:21px;
  padding-top:18px;
  border-top:1px solid var(--os-line);
}
.os-sanctuary .os-section-title {
  display:flex;
  align-items:center;
  gap:8px;
  font:700 18px/1.45 var(--os-serif);
  color:var(--os-ink);
  margin-bottom:10px;
}
.os-sanctuary .os-section-title svg { color:var(--os-strong); }
.os-sanctuary .os-price {
  border:1px solid var(--os-line);
  border-radius:15px;
  overflow:hidden;
  margin-top:16px;
}
.os-sanctuary .os-price-top {
  display:flex;
  justify-content:space-between;
  align-items:center;
  flex-wrap:wrap;
  gap:8px;
  padding:14px 16px 8px;
}
.os-sanctuary .os-price-main { padding:0 16px 14px; }
.os-sanctuary .os-price-number {
  display:flex;
  align-items:baseline;
  flex-wrap:wrap;
  gap:3px 7px;
  margin:1px 0 7px;
  color:var(--os-strong);
  font-size:clamp(22px,2.6vw,29px);
  line-height:1.3;
  font-weight:750;
  font-variant-numeric:tabular-nums;
  letter-spacing:-.025em;
}
.os-sanctuary .os-price-number span { white-space:nowrap; }
.os-sanctuary .os-price-number small { font-size:12px; color:var(--os-muted); font-weight:500; margin-left:3px; }
.os-sanctuary .os-price-sub {
  background:var(--os-bg);
  padding:12px 16px;
  border-top:1px solid var(--os-line);
  display:grid;
  gap:5px;
}
.os-sanctuary .os-price-total {
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:6px;
  padding:10px 12px;
  border-radius:9px;
  background:var(--os-soft);
  margin-top:11px;
  font-size:12px;
}
.os-sanctuary .os-price-total strong {
  color:var(--os-strong);
  font-size:17px;
  font-variant-numeric:tabular-nums;
}
.os-sanctuary .os-status {
  font-size:12px;
  font-weight:600;
  padding:3px 8px;
  border-radius:7px;
  color:var(--os-strong);
  background:var(--os-soft);
}
.os-sanctuary .os-status[data-basis="inquiry"],
.os-sanctuary .os-status[data-basis="formula"] {
  color:var(--os-warn);
  background:var(--os-warn-bg);
}
.os-sanctuary .os-note {
  margin:12px 0;
  padding:12px 14px;
  border-radius:10px;
  border-left:3px solid var(--os-warn);
  background:var(--os-warn-bg);
  color:var(--os-warn);
  font-size:13px;
  line-height:1.75;
}
.os-sanctuary .os-steps { display:grid; gap:13px; }
.os-sanctuary .os-fact {
  display:grid;
  grid-template-columns:83px minmax(0,1fr);
  gap:12px;
  font-size:13px;
  align-items:baseline;
}
.os-sanctuary .os-fact dt { color:var(--os-muted); font-weight:600; }
.os-sanctuary .os-fact dd { color:var(--os-ink); line-height:1.83; }
.os-sanctuary .os-fact b { font-weight:650; color:var(--os-strong); }
.os-sanctuary .os-meals {
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:10px;
  margin:13px 0 9px;
}
.os-sanctuary .os-meal {
  padding:12px 14px;
  border:1px solid var(--os-line);
  border-radius:12px;
  background:var(--os-bg);
}
.os-sanctuary .os-meal span { display:block; font-size:12px; color:var(--os-muted); }
.os-sanctuary .os-meal b { font-size:15px; line-height:1.55; font-variant-numeric:tabular-nums; }
.os-sanctuary .os-actions { display:flex; flex-wrap:wrap; gap:9px; margin:16px 0; }
.os-sanctuary .os-button {
  display:inline-flex;
  justify-content:center;
  align-items:center;
  gap:7px;
  min-height:43px;
  padding:10px 15px;
  border-radius:10px;
  font-size:13px;
  font-weight:650;
  text-decoration:none;
  line-height:1.4;
  background:var(--os-paper);
  color:var(--os-strong);
  border:1px solid var(--os-line);
  cursor:pointer;
}
.os-sanctuary .os-button.os-primary {
  background:var(--os-strong);
  border-color:var(--os-strong);
  color:var(--os-on-strong);
}
.os-sanctuary .os-fold {
  border:1px solid var(--os-line);
  border-radius:12px;
  margin-top:10px;
  background:var(--os-paper);
}
.os-sanctuary .os-fold > summary {
  padding:12px 14px;
  color:var(--os-strong);
  cursor:pointer;
  font-size:13px;
  font-weight:650;
  line-height:1.6;
}
.os-sanctuary .os-fold[open] > summary { border-bottom:1px solid var(--os-line); }
.os-sanctuary .os-fold-body { padding:13px 14px; display:grid; gap:10px; }
.os-sanctuary .os-links { display:flex; flex-wrap:wrap; gap:7px; list-style:none; }
.os-sanctuary .os-links li { display:flex; max-width:100%; }
.os-sanctuary .os-links a {
  display:inline-flex;
  align-items:center;
  gap:5px;
  padding:6px 9px;
  border:1px solid var(--os-line);
  border-radius:8px;
  font-size:12px;
  line-height:1.55;
  text-decoration:none;
  color:var(--os-strong);
}
.os-sanctuary .os-links a svg { flex:0 0 12px; }
.os-sanctuary .os-body-text { font-size:13px; line-height:1.8; }
.os-sanctuary .os-inquiry-date {
  display:flex;
  align-items:center;
  gap:10px;
  flex-wrap:wrap;
  font-size:13px;
}
.os-sanctuary .os-inquiry-date input { flex:1 1 145px; }
.os-sanctuary .os-inquiry textarea {
  display:block;
  width:100%;
  line-height:1.75;
  resize:vertical;
  background:var(--os-bg);
  font-size:13px;
}
.os-sanctuary .os-copy-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.os-sanctuary .os-stars { display:grid; gap:7px; list-style:none; font-size:12px; color:var(--os-muted); }
.os-sanctuary .os-stars strong { color:var(--os-ink); margin-right:8px; }
.os-sanctuary .os-full { padding:22px 26px 28px; height:100%; }
.os-sanctuary .os-wide-head {
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  flex-wrap:wrap;
  gap:12px;
  margin-bottom:18px;
}
.os-sanctuary .os-wide-head p { margin-top:5px; }
.os-sanctuary .os-compare-tools {
  display:flex;
  gap:9px;
  flex-wrap:wrap;
  align-items:center;
  margin-bottom:16px;
}
.os-sanctuary .os-compare-tools select { flex:1 1 225px; width:auto; }
.os-sanctuary .os-compare-tools .os-button { flex:0 0 auto; }
.os-sanctuary .os-compare-grid {
  display:grid;
  grid-template-columns:minmax(250px,.82fr) minmax(0,1.3fr);
  gap:19px;
  align-items:start;
}
.os-sanctuary .os-chart-box {
  background:var(--os-soft);
  border-radius:16px;
  border:1px solid var(--os-line);
  padding:15px 10px 12px;
}
.os-sanctuary .os-chart-box > .os-mini-heading { padding:0 8px; }
.os-sanctuary .os-table-frame {
  width:100%;
  border:1px solid var(--os-line);
  border-radius:14px;
  overflow:hidden;
}
.os-sanctuary .os-table {
  table-layout:fixed;
  border-spacing:0;
  border-collapse:separate;
  width:100%;
  max-width:100%;
  background:var(--os-paper);
  font-size:13px;
  font-variant-numeric:tabular-nums;
  color:var(--os-ink);
  line-height:1.55;
}
.os-sanctuary .os-table th,
.os-sanctuary .os-table td {
  text-align:center;
  vertical-align:middle;
  padding:10px 7px;
  border:0;
  border-right:1px solid var(--os-line);
  border-bottom:1px solid var(--os-line);
  white-space:normal;
}
.os-sanctuary .os-table tr > :last-child { border-right:0; }
.os-sanctuary .os-table tbody tr:last-child > * { border-bottom:0; }
.os-sanctuary .os-table col:first-child { width:80px; }
.os-sanctuary .os-table thead th { background:var(--os-soft); font-size:13px; }
.os-sanctuary .os-table tbody th { background:var(--os-bg); color:var(--os-muted); font-weight:500; }
.os-sanctuary .os-table small { display:block; color:var(--os-muted); font-size:11px; }
.os-sanctuary .os-table .os-score { font-size:16px; font-weight:700; line-height:1.2; }
.os-sanctuary .os-meter {
  display:block;
  height:4px;
  margin:5px auto 0;
  max-width:84px;
  border-radius:8px;
  background:var(--os-line);
  overflow:hidden;
}
.os-sanctuary .os-meter > span { display:block; height:100%; border-radius:8px; }
.os-sanctuary .os-table-name {
  font:700 14px/1.45 var(--os-serif);
  padding:3px 0;
  color:var(--os-ink);
  text-decoration:underline;
  text-decoration-style:dotted;
  text-underline-offset:4px;
}
.os-sanctuary .os-remove {
  display:flex;
  color:var(--os-muted);
  font-size:11px;
  justify-content:center;
  gap:3px;
  align-items:center;
  margin:5px auto -4px;
  min-height:29px;
}
.os-sanctuary .os-table-price { display:block; font-weight:700; font-size:13px; }
.os-sanctuary .os-compare-details { margin-top:18px; }
.os-sanctuary .os-compare-details .os-table td {
  text-align:left;
  padding:13px;
  vertical-align:top;
  font-size:12px;
  line-height:1.72;
}
.os-sanctuary .os-empty {
  display:flex;
  flex-direction:column;
  gap:12px;
  justify-content:center;
  align-items:center;
  border:1px dashed var(--os-line);
  padding:32px 18px;
  margin-top:18px;
  border-radius:15px;
  background:var(--os-bg);
  text-align:center;
}
.os-sanctuary .os-empty h3 { font:700 19px/1.5 var(--os-serif); }
.os-sanctuary .os-empty > svg { width:88px; color:var(--os-strong); }
.os-sanctuary .os-quick-grid {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:9px;
  margin-top:16px;
}
.os-sanctuary .os-quick-grid label {
  display:flex;
  align-items:center;
  gap:10px;
  padding:13px;
  border:1px solid var(--os-line);
  border-radius:12px;
  background:var(--os-paper);
  font-size:13px;
  cursor:pointer;
}
.os-sanctuary .os-quick-grid small { display:block; color:var(--os-muted); }
.os-sanctuary .os-quick-grid label[data-picked="true"] { border-color:var(--os-strong); background:var(--os-soft); }
.os-sanctuary .os-quick-grid label[data-disabled="true"] { opacity:.54; cursor:not-allowed; }
.os-sanctuary .os-etiquette-grid {
  list-style:none;
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}
.os-sanctuary .os-etiquette-card {
  padding:17px;
  border:1px solid var(--os-line);
  background:var(--os-paper);
  border-radius:16px;
  display:flex;
  flex-direction:column;
  gap:11px;
}
.os-sanctuary .os-illustrated {
  display:grid;
  grid-template-columns:88px minmax(0,1fr);
  gap:14px;
  align-items:center;
}
.os-sanctuary .os-illustration {
  color:var(--os-strong);
  background:var(--os-soft);
  border-radius:20px 20px 28px 15px;
  padding:9px;
}
.os-sanctuary .os-illustration svg { width:100%; }
.os-sanctuary .os-step-number {
  display:inline-block;
  letter-spacing:.1em;
  font:italic 600 20px/1.2 var(--os-serif);
  color:var(--os-strong);
  margin-right:7px;
}
.os-sanctuary .os-etiquette-card h3 {
  color:var(--os-ink);
  font:700 18px/1.5 var(--os-serif);
}
.os-sanctuary .os-etiquette-card .os-japanese { margin-top:2px; }
.os-sanctuary .os-etiquette-tip {
  color:var(--os-strong);
  background:var(--os-soft);
  font-size:12px;
  padding:9px 11px;
  border-radius:9px;
  margin-top:auto;
}
.os-sanctuary .os-yukata {
  display:grid;
  justify-items:center;
  gap:8px;
  background:var(--os-soft);
  border-radius:12px;
  padding:9px 5px;
}
.os-sanctuary .os-yukata > svg { width:min(100%,325px); height:auto; }
.os-sanctuary .os-yukata-buttons { display:flex; flex-wrap:wrap; justify-content:center; gap:6px; }
.os-sanctuary .os-yukata-buttons button {
  font-size:12px;
  font-weight:600;
  border:1px solid var(--os-line);
  border-radius:8px;
  min-height:35px;
  padding:6px 10px;
  background:var(--os-paper);
}
.os-sanctuary .os-yukata-buttons button[aria-pressed="true"] {
  color:var(--os-on-strong);
  background:var(--os-strong);
  border-color:var(--os-strong);
}
.os-sanctuary .os-footer {
  margin-top:20px;
  padding-top:14px;
  border-top:1px solid var(--os-line);
  font-size:12px;
  line-height:1.75;
  color:var(--os-muted);
}
.os-sanctuary .os-footer p + p { margin-top:5px; }
.os-sanctuary .os-sr {
  position:absolute;
  width:1px;
  height:1px;
  padding:0;
  margin:-1px;
  overflow:hidden;
  clip:rect(0,0,0,0);
  white-space:nowrap;
  border:0;
}
@media (hover:hover) {
  .os-sanctuary .os-close:hover,
  .os-sanctuary .os-button:not(.os-primary):hover,
  .os-sanctuary .os-links a:hover,
  .os-sanctuary .os-item:hover,
  .os-sanctuary .os-quick-grid label:not([data-disabled="true"]):hover {
    border-color:var(--os-strong);
    background:var(--os-soft);
  }
  .os-sanctuary .os-nav button:hover,
  .os-sanctuary .os-remove:hover { color:var(--os-strong); }
  .os-sanctuary .os-button.os-primary:hover { filter:brightness(1.08); }
}
@media (max-width:980px) {
  .os-sanctuary .os-explore { grid-template-columns:275px minmax(0,1fr); }
  .os-sanctuary .os-detail { padding:19px; }
  .os-sanctuary .os-hero-grid { grid-template-columns:1fr; }
  .os-sanctuary .os-hero-copy { padding:16px 16px 6px; }
  .os-sanctuary .os-radar { max-width:330px; }
  .os-sanctuary .os-compare-grid { grid-template-columns:1fr; }
  .os-sanctuary .os-compare-grid .os-radar { max-width:360px; }
  .os-sanctuary .os-header { gap:12px; padding:18px; }
  .os-sanctuary .os-nav { padding:0 18px; gap:20px; }
  .os-sanctuary .os-illustrated { grid-template-columns:70px minmax(0,1fr); gap:10px; }
  .os-sanctuary .os-quick-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media (max-width:760px) {
  .os-sanctuary {
    padding:0;
    padding-top:env(safe-area-inset-top);
    padding-right:env(safe-area-inset-right);
    padding-bottom:env(safe-area-inset-bottom);
    padding-left:env(safe-area-inset-left);
  }
  .os-sanctuary .os-shell { height:100%; border:0; border-radius:0; }
  .os-sanctuary .os-header { padding:13px 14px; gap:9px; }
  .os-sanctuary .os-title { font-size:22px; letter-spacing:.04em; }
  .os-sanctuary .os-seal { width:37px; height:42px; font-size:23px; }
  .os-sanctuary .os-brand { gap:10px; }
  .os-sanctuary .os-kicker { font-size:10px; letter-spacing:.08em; }
  .os-sanctuary .os-seasons { gap:2px; padding:3px; }
  .os-sanctuary .os-seasons button { padding:7px 9px; min-height:34px; font-size:12px; }
  .os-sanctuary .os-close { flex-basis:38px; min-height:38px; }
  .os-sanctuary .os-scene { right:12%; max-width:55%; opacity:.35; }
  .os-sanctuary .os-nav { padding:0 12px; gap:0; justify-content:space-around; }
  .os-sanctuary .os-nav button { flex:1; min-height:46px; gap:5px; font-size:13px; }
  .os-sanctuary .os-verified { display:none; }
  .os-sanctuary .os-explore {
    display:grid;
    grid-template-columns:minmax(0,1fr);
    grid-template-rows:auto minmax(0,1fr);
  }
  .os-sanctuary .os-index { border-right:0; border-bottom:1px solid var(--os-line); }
  .os-sanctuary .os-filter-head { padding:10px 14px; }
  .os-sanctuary .os-filters { gap:3px; padding:3px; }
  .os-sanctuary .os-filters button { min-height:34px; font-size:13px; }
  .os-sanctuary .os-filter-meta { margin-top:5px; }
  .os-sanctuary .os-catalog-list { display:none; }
  .os-sanctuary .os-mobile-choice { display:block; margin-top:5px; }
  .os-sanctuary .os-mobile-choice select { font-size:14px; min-height:42px; padding:7px 10px; }
  .os-sanctuary .os-detail { padding:17px 15px 26px; }
  .os-sanctuary .os-full { padding:18px 15px 26px; }
  .os-sanctuary .os-h2 { font-size:23px; }
  .os-sanctuary .os-section-title { font-size:17px; }
  .os-sanctuary .os-detail-head { gap:8px; }
  .os-sanctuary .os-pick { font-size:12px; padding:7px 9px; }
  .os-sanctuary .os-hero-grid { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  .os-sanctuary .os-hero-copy { padding:15px; }
  .os-sanctuary .os-etiquette-grid { grid-template-columns:1fr; gap:12px; }
  .os-sanctuary .os-illustrated { grid-template-columns:76px minmax(0,1fr); }
  .os-sanctuary .os-etiquette-card { padding:15px; }
  .os-sanctuary .os-fact { grid-template-columns:72px minmax(0,1fr); gap:9px; }
  .os-sanctuary .os-table col:first-child { width:68px; }
  .os-sanctuary .os-table th,
  .os-sanctuary .os-table td { padding:9px 5px; font-size:12px; }
  .os-sanctuary .os-compare-details .os-table td { padding:9px 7px; }
  .os-sanctuary .os-wide-head { margin-bottom:12px; }
  .os-sanctuary .os-compare-grid { gap:14px; }
}
@media (max-width:540px) {
  .os-sanctuary .os-header { padding:11px 12px; }
  .os-sanctuary .os-title { font-size:21px; letter-spacing:.025em; }
  .os-sanctuary .os-kicker { font-size:10px; }
  .os-sanctuary .os-seal { display:none; }
  .os-sanctuary .os-season-long { display:none; }
  .os-sanctuary .os-seasons button { gap:4px; padding:6px 8px; }
  .os-sanctuary .os-seasons button svg { width:15px; }
  .os-sanctuary .os-hero-grid { grid-template-columns:minmax(0,1fr); }
  .os-sanctuary .os-hero-copy { padding:14px 14px 2px; gap:9px; }
  .os-sanctuary .os-hero-copy .os-copy { font-size:13px; }
  .os-sanctuary .os-radar { padding:6px 4px 10px; max-width:318px; }
  .os-sanctuary .os-season-title { font-size:19px; }
  .os-sanctuary .os-japanese { font-size:12px; }
  .os-sanctuary .os-price-top { padding:13px 12px 6px; }
  .os-sanctuary .os-price-main { padding:0 12px 12px; }
  .os-sanctuary .os-price-sub { padding:11px 12px; }
  .os-sanctuary .os-price-number { font-size:22px; }
  .os-sanctuary .os-price-number small { margin-left:0; }
  .os-sanctuary .os-meals { gap:7px; }
  .os-sanctuary .os-meal { padding:10px; }
  .os-sanctuary .os-meal b { font-size:13px; }
  .os-sanctuary .os-fact { display:block; }
  .os-sanctuary .os-fact dt { margin-bottom:3px; }
  .os-sanctuary .os-table col:first-child { width:54px; }
  .os-sanctuary .os-table thead th { font-size:12px; }
  .os-sanctuary .os-table th,
  .os-sanctuary .os-table td { padding:9px 4px; font-size:12px; }
  .os-sanctuary .os-table .os-score { font-size:15px; }
  .os-sanctuary .os-table-name { font-size:13px; }
  .os-sanctuary .os-table-price { font-size:12px; }
  .os-sanctuary .os-table small { font-size:11px; }
  .os-sanctuary .os-compare-details .os-table td { padding:9px 5px; line-height:1.66; }
  .os-sanctuary .os-quick-grid { gap:7px; }
  .os-sanctuary .os-quick-grid label { font-size:12px; gap:7px; padding:10px; }
  .os-sanctuary .os-compare-tools select { flex-basis:180px; }
  .os-sanctuary .os-actions .os-button { flex:1 1 130px; padding:10px; }
  .os-sanctuary .os-nav .os-count { font-size:11px; padding:2px 6px; }
  .os-sanctuary .os-fold-body { padding:12px; }
}
@media (max-width:355px) {
  .os-sanctuary .os-header { padding-inline:9px; gap:5px; }
  .os-sanctuary .os-title { font-size:18px; }
  .os-sanctuary .os-kicker { font-size:9px; }
  .os-sanctuary .os-seasons button { padding-inline:6px; }
  .os-sanctuary .os-seasons button svg { display:none; }
  .os-sanctuary .os-nav { padding-inline:5px; }
  .os-sanctuary .os-nav button { font-size:12px; }
  .os-sanctuary .os-detail,
  .os-sanctuary .os-full { padding-inline:11px; }
  .os-sanctuary .os-table col:first-child { width:47px; }
  .os-sanctuary .os-table th,
  .os-sanctuary .os-table td { padding-inline:3px; font-size:11px; }
  .os-sanctuary .os-table-name { font-size:12px; }
  .os-sanctuary .os-table-price { font-size:11px; }
}
@media (max-height:560px) {
  .os-sanctuary .os-header { padding-block:8px; }
  .os-sanctuary .os-seal { display:none; }
  .os-sanctuary .os-title { font-size:20px; }
  .os-sanctuary .os-nav button { min-height:39px; }
}
@media (max-height:560px) and (max-width:760px) {
  .os-sanctuary .os-explore {
    display:block;
    height:100%;
    overflow-y:auto;
    overflow-x:hidden;
    overscroll-behavior:contain;
  }
  .os-sanctuary .os-detail { overflow:visible; }
}
@media (prefers-reduced-motion:no-preference) {
  .os-sanctuary .os-shell { animation:os-sanctuary-enter .22s ease-out; }
  .os-sanctuary .os-button,
  .os-sanctuary .os-item,
  .os-sanctuary .os-seasons button,
  .os-sanctuary .os-filters button {
    transition:background-color .16s ease,border-color .16s ease,color .16s ease;
  }
}
@keyframes os-sanctuary-enter {
  from { opacity:0; transform:translateY(8px); }
  to { opacity:1; transform:translateY(0); }
}
@media (forced-colors:active) {
  .os-sanctuary .os-item[data-active="true"],
  .os-sanctuary button[aria-pressed="true"] { outline:2px solid Highlight; outline-offset:-3px; }
  .os-sanctuary .os-meter > span { background:CanvasText!important; }
  .os-sanctuary .os-grid-line { stroke:CanvasText; }
}
`;

type IconName =
  | 'close'
  | 'winter'
  | 'summer'
  | 'external'
  | 'pin'
  | 'bath'
  | 'clock'
  | 'copy'
  | 'check'
  | 'arrow'
  | 'book';

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  let drawing: React.ReactNode;

  switch (name) {
    case 'close':
      drawing = <path d="M6 6 18 18M18 6 6 18" />;
      break;
    case 'winter':
      drawing = (
        <>
          <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" />
          <path d="m9 4 3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M7 19l1-4-4-1M17 5l-1 4 4 1" />
        </>
      );
      break;
    case 'summer':
      drawing = (
        <>
          <path d="M20 3C8 3 3 8 5 15c2 7 13 5 14-4z" />
          <path d="M3 21 16 8M9 15l1-6M12 12l5 1" />
        </>
      );
      break;
    case 'external':
      drawing = (
        <>
          <path d="M14 4h6v6m0-6L10 14" />
          <path d="M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" />
        </>
      );
      break;
    case 'pin':
      drawing = (
        <>
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      );
      break;
    case 'bath':
      drawing = (
        <>
          <path d="M2 13h20l-1 3a6 6 0 0 1-6 4H9a6 6 0 0 1-6-4zM7 20v2m10-2v2" />
          <path d="M7 10c-4-4 3-4 0-8m5 8c-4-4 3-4 0-8m5 8c-4-4 3-4 0-8" />
        </>
      );
      break;
    case 'clock':
      drawing = (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6v6l4 2" />
        </>
      );
      break;
    case 'copy':
      drawing = (
        <>
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1" />
        </>
      );
      break;
    case 'check':
      drawing = <path d="m4 12 5 5L20 6" />;
      break;
    case 'arrow':
      drawing = <path d="M4 12h16m-6-6 6 6-6 6" />;
      break;
    case 'book':
      drawing = (
        <>
          <path d="M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" />
          <path d="M5 8h4M5 12h4m6-4h4m-4 4h4" />
        </>
      );
      break;
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawing}
    </svg>
  );
}

function MountainScene({ season }: { season: Season }) {
  const winter = season === 'winter';
  return (
    <svg
      className="os-scene"
      viewBox="0 0 440 120"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle cx="276" cy="39" r="23" fill="var(--os-art-sun)" opacity=".83" />
      <path
        d="M0 105 63 72 93 79 155 27 197 60 248 37 290 68 343 34 440 103V120H0Z"
        fill="var(--os-hill)"
        opacity=".28"
      />
      <path
        d="M0 111 72 89 120 100 205 53 262 89 327 64 382 84 440 57V120H0Z"
        fill="var(--os-hill)"
        opacity=".38"
      />
      {winter && (
        <g fill="var(--os-art-snow)" opacity=".88">
          <path d="m111 64 44-37 42 33-24-8-12 8-14-13-12 13-8-5z" />
          <path d="m317 55 26-21 30 22-17-6-10 7-8-9z" />
          {[24, 57, 96, 126, 188, 215, 265, 307, 359, 385, 415].map((x, i) => (
            <circle key={x} cx={x} cy={12 + ((i * 23) % 55)} r={1 + (i % 3) * 0.7} />
          ))}
        </g>
      )}
      <g fill="var(--os-hill)" opacity=".78">
        {[67, 90, 118, 313, 332, 350, 380, 402, 422].map((x, i) => {
          const y = 72 + ((i * 7) % 17);
          return winter ? (
            <path
              key={x}
              d={`M${x} ${y - 25}l-12 24h7l-10 16h30l-10-16h7Z`}
            />
          ) : (
            <g key={x}>
              <rect x={x - 1} y={y - 3} width="3" height="32" />
              <ellipse cx={x} cy={y - 7} rx={13 + (i % 3)} ry="17" />
            </g>
          );
        })}
      </g>
      <g stroke="var(--os-hill)" strokeWidth="2" strokeLinejoin="round">
        <path d="M167 82h116v28H167z" fill="var(--os-paper)" />
        <path d="M149 84q22-4 30-22h91q8 18 31 22H149Z" fill="var(--os-hill)" />
        <path d="M192 83v26m30-26v26m30-26v26" />
        <path d="M159 109h131" />
      </g>
      <g fill="var(--os-art-sun)">
        <path d="M176 89h9v12h-9zm24 0h13v12h-13zm30 0h13v12h-13zm30 0h14v12h-14z" />
      </g>
      <g fill="none" stroke="var(--os-hill)" strokeWidth="1.6" opacity=".7" strokeLinecap="round">
        <path d="M0 113q45-8 92 0t92 0 92 0 92 0 92 0" />
        <path d="M22 119q45-7 92 0t92 0 92 0 92 0" />
        <path d="M190 57c-10-11 9-16-1-27m15 27c-10-11 9-16-1-27m15 27c-10-11 9-16-1-27" />
      </g>
    </svg>
  );
}

function bathTitle(entry: OnsenRyokanEntry): string {
  if (entry.privateBathMode === 'both') return '客室露天＋贷切';
  if (entry.privateBathMode === 'reservable-kashikiri') return '贷切风吕';
  return entry.roomBath === 'semi-open-air' ? '客室半露天' : '客室露天';
}

function kashikiriTitle(entry: OnsenRyokanEntry): string {
  switch (entry.kashikiri?.method) {
    case 'advance':
      return '可提前预约';
    case 'check-in':
      return '入住后登记';
    case 'vacancy':
      return '空室即用';
    default:
      return '随房独享';
  }
}

function seasonalText(entry: OnsenRyokanEntry, season: Season): string {
  return season === 'winter' ? entry.winterHighlight : entry.summerHighlight;
}

function totalBudget(entry: OnsenRyokanEntry): number {
  return (
    entry.singleRoomBudgetJpy.estimate +
    entry.singleRoomBudgetJpy.extraBathFeeJpy
  );
}

function sortCatalog(season: Season): OnsenRyokanEntry[] {
  return [...ONSEN_RYOKAN_CATALOG].sort(
    (a, b) => a.seasonOrder[season] - b.seasonOrder[season],
  );
}

function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <Icon name="external" size={14} />
      <span className="os-sr">在新窗口打开</span>
    </a>
  );
}

function References({ sources }: { sources: readonly OnsenSource[] }) {
  return (
    <ul className="os-links">
      {sources.map((source) => {
        const divider = source.indexOf('](');
        const label = source.slice(1, divider);
        const href = source.slice(divider + 2, -1);
        return (
          <li key={source}>
            <ExternalLink href={href}>{label}</ExternalLink>
          </li>
        );
      })}
    </ul>
  );
}

function ProfileExplanation() {
  return (
    <details className="os-fold">
      <summary>五项评分如何阅读</summary>
      <div className="os-fold-body">
        <p className="os-muted">
          每项满分100。评分是根据旅馆设施、泉质和目的地条件整理的旅行编辑评价，
          不能作为医学结论或温泉化验数据使用。雪见分反映冬季条件，切换夏季后仍保留相同尺度。
        </p>
        <ul className="os-stars">
          {ONSEN_WATER_AXES.map((axis) => (
            <li key={axis.key}>
              <strong>{axis.label}</strong>
              {axis.explanation}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

const RADAR_CENTER = { x: 166, y: 116 };
const RADAR_RADIUS = 87;

function radarPoint(index: number, value: number) {
  const angle = index * (Math.PI * 2 / ONSEN_WATER_AXES.length) - Math.PI / 2;
  const radius = RADAR_RADIUS * Math.max(0, Math.min(100, value)) / 100;
  return {
    x: RADAR_CENTER.x + Math.cos(angle) * radius,
    y: RADAR_CENTER.y + Math.sin(angle) * radius,
  };
}

function radarPolygon(values: readonly number[]): string {
  return values
    .map((value, index) => {
      const point = radarPoint(index, value);
      return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
    })
    .join(' ');
}

const RADAR_LABELS: readonly {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
}[] = [
  { x: 166, y: 15, anchor: 'middle' },
  { x: 258, y: 91, anchor: 'start' },
  { x: 229, y: 210, anchor: 'middle' },
  { x: 103, y: 210, anchor: 'middle' },
  { x: 74, y: 91, anchor: 'end' },
];

function PlotMarker({
  x,
  y,
  index,
  color,
}: {
  x: number;
  y: number;
  index: number;
  color: string;
}) {
  if (index === 1) {
    return (
      <rect
        x={x - 3.2}
        y={y - 3.2}
        width="6.4"
        height="6.4"
        fill={color}
        stroke="var(--os-paper)"
        strokeWidth="1.1"
        rx=".6"
      />
    );
  }
  if (index === 2) {
    return (
      <path
        d={`M${x} ${y - 4.4}l4.4 4.4-4.4 4.4-4.4-4.4Z`}
        fill={color}
        stroke="var(--os-paper)"
        strokeWidth="1"
      />
    );
  }
  return (
    <circle
      cx={x}
      cy={y}
      r="3.5"
      fill={color}
      stroke="var(--os-paper)"
      strokeWidth="1.1"
    />
  );
}

function RadarChart({ entries }: { entries: readonly OnsenRyokanEntry[] }) {
  const graphicId = React.useId();
  const solo = entries.length === 1 ? entries[0] : undefined;
  const summary = entries
    .map((entry) =>
      `${entry.nameZh}，${ONSEN_WATER_AXES.map(
        (axis) => `${axis.label}${entry.waterProfile[axis.key]}分`,
      ).join('，')}`,
    )
    .join('。');

  return (
    <figure className="os-radar">
      <svg
        viewBox="0 0 332 224"
        role="img"
        aria-labelledby={`${graphicId}-title ${graphicId}-description`}
      >
        <title id={`${graphicId}-title`}>
          {solo ? solo.nameZh : '私汤旅馆对比'}五维雷达图
        </title>
        <desc id={`${graphicId}-description`}>{summary}</desc>
        {[100, 80, 60, 40, 20].map((level, i) => (
          <polygon
            key={level}
            points={radarPolygon(ONSEN_WATER_AXES.map(() => level))}
            className="os-grid-line"
            fill={i % 2 === 0 ? 'var(--os-paper)' : 'none'}
            fillOpacity=".32"
            strokeWidth={level === 100 ? 1.1 : 0.8}
            strokeDasharray={level === 100 ? undefined : '2.5 2.5'}
          />
        ))}
        {ONSEN_WATER_AXES.map((axis, index) => {
          const outer = radarPoint(index, 100);
          return (
            <line
              key={axis.key}
              className="os-grid-line"
              x1={RADAR_CENTER.x}
              y1={RADAR_CENTER.y}
              x2={outer.x}
              y2={outer.y}
              strokeWidth=".9"
            />
          );
        })}
        {[20, 40, 60, 80, 100].map((level) => {
          const point = radarPoint(0, level);
          return (
            <text
              key={level}
              x={point.x + 4}
              y={point.y + 3}
              fontSize="8.5"
              fill="var(--os-muted)"
              opacity=".8"
            >
              {level}
            </text>
          );
        })}
        {entries.map((entry, index) => {
          const color = PLOT_COLORS[index] ?? 'var(--os-plot-1)';
          const values = ONSEN_WATER_AXES.map((axis) => entry.waterProfile[axis.key]);
          return (
            <polygon
              key={`${entry.id}-shape`}
              points={radarPolygon(values)}
              fill={color}
              fillOpacity={solo ? 0.2 : 0.1}
              stroke={color}
              strokeWidth={solo ? 2.1 : 2.3}
              strokeDasharray={DASHES[index] || undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
        {entries.map((entry, index) => {
          const color = PLOT_COLORS[index] ?? 'var(--os-plot-1)';
          return (
            <g key={`${entry.id}-points`}>
              {ONSEN_WATER_AXES.map((axis, axisIndex) => {
                const value = entry.waterProfile[axis.key];
                const point = radarPoint(axisIndex, value);
                return (
                  <g key={axis.key}>
                    <title>{`${entry.shortName} · ${axis.label} ${value}`}</title>
                    <PlotMarker x={point.x} y={point.y} index={index} color={color} />
                  </g>
                );
              })}
            </g>
          );
        })}
        {ONSEN_WATER_AXES.map((axis, index) => {
          const position = RADAR_LABELS[index];
          if (!position) return null;
          return (
            <text
              key={axis.key}
              className="os-radar-label"
              textAnchor={position.anchor}
              x={position.x}
              y={position.y}
            >
              {axis.label}
              {solo && (
                <tspan
                  dx="4"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--os-strong)"
                >
                  {solo.waterProfile[axis.key]}
                </tspan>
              )}
            </text>
          );
        })}
      </svg>
      {!solo && (
        <div className="os-legend" aria-hidden="true">
          {entries.map((entry, index) => {
            const color = PLOT_COLORS[index] ?? 'var(--os-plot-1)';
            return (
              <span key={entry.id} style={{ color }}>
                <svg viewBox="0 0 28 12">
                  <path
                    d="M1 6H27"
                    stroke={color}
                    strokeWidth="2"
                    strokeDasharray={DASHES[index] || undefined}
                    strokeLinecap="round"
                  />
                  <PlotMarker x={14} y={6} index={index} color={color} />
                </svg>
                {entry.shortName}
              </span>
            );
          })}
        </div>
      )}
      <figcaption>旅行体验评分 · 每项满分100</figcaption>
    </figure>
  );
}

function ComparisonCheck({
  entry,
  selection,
  compact = false,
}: {
  entry: OnsenRyokanEntry;
  selection: Selection;
  compact?: boolean;
}) {
  const picked = selection.ids.includes(entry.id);
  const disabled = !picked && selection.ids.length >= MAX_COMPARISON;
  return (
    <label
      className={`os-label ${compact ? 'os-pick-small' : 'os-pick'}`}
      data-picked={picked}
      data-disabled={disabled}
      title={disabled ? '已选满三家，请先取消一家' : undefined}
    >
      <input
        type="checkbox"
        checked={picked}
        disabled={disabled}
        onChange={() => selection.toggle(entry.id)}
        aria-label={`${picked ? '取消对比' : '加入对比'} ${entry.nameZh}`}
      />
      {!compact && <span>{picked ? '已加入' : '对比'}</span>}
    </label>
  );
}

function BudgetBlock({ entry }: { entry: OnsenRyokanEntry }) {
  const budget = entry.singleRoomBudgetJpy;
  const basis = ONSEN_BUDGET_BASIS[budget.basis];
  const priceLabel = budget.basis === 'published'
    ? '单人整间 · 一泊二食'
    : budget.basis === 'formula'
      ? '单住备款 · 扣餐费前'
      : '单住两餐 · 询价备款';

  return (
    <section className="os-price" aria-label="单人与双人住宿预算">
      <div className="os-price-top">
        <strong>{priceLabel}</strong>
        <span className="os-status" data-basis={budget.basis}>{basis.label}</span>
      </div>
      <div className="os-price-main">
        <div className="os-price-number">
          <span>{money(budget.min)}</span>
          <span aria-hidden="true">–</span>
          <span>{money(budget.max)}</span>
          <small>日元 / 1晚</small>
        </div>
        <p className="os-copy">{budget.calculation}</p>
        <div className="os-price-total">
          <span>
            {budget.basis === 'published' ? '建议准备' : '询价前预留'}
            {budget.extraBathFeeJpy > 0
              ? ` · 含一次贷切 ${money(budget.extraBathFeeJpy)}`
              : ' · 独占浴池无另加费'}
          </span>
          <strong>{money(totalBudget(entry))}</strong>
        </div>
      </div>
      <div className="os-price-sub">
        <strong className="os-mini-heading">双人同行 · 每人参考</strong>
        <p className="os-copy">{entry.twinShareNote}</p>
      </div>
    </section>
  );
}

function BookingInquiry({ entry }: { entry: OnsenRyokanEntry }) {
  const [arrival, setArrival] = React.useState('');
  const [copyState, setCopyState] = React.useState<'idle' | 'copied' | 'selected'>('idle');
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const dateId = React.useId();
  const requestId = React.useId();
  const budget = entry.singleRoomBudgetJpy;
  const requestDate = arrival
    ? `${arrival.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1年$2月$3日')}から1泊`
    : '大人1名での1泊';

  const bathQuestion = entry.kashikiri
    ? entry.kashikiri.method === 'vacancy'
      ? '貸切風呂は空いている時に利用できますでしょうか。利用時の注意事項も教えてください。'
      : '貸切風呂を利用したいです。予約方法、利用可能な時間、料金、温泉の使用有無を教えてください。'
    : '客室のお風呂は温泉でしょうか。露天または半露天のタイプと眺望についても教えてください。';

  const message = [
    `${entry.nameJa} ご担当者様`,
    '',
    'こんにちは。宿泊についてお問い合わせいたします。',
    arrival
      ? `${requestDate}、大人1名、1室で宿泊を希望しております。`
      : `${requestDate}を検討しております。`,
    `希望するお部屋は「${budget.roomJa}」です。`,
    '夕食・朝食付きで1名利用は可能でしょうか。入湯税、宿泊税を含む合計料金を教えていただけますか。',
    '夕食の最終開始時間と朝食の時間についてもお知らせください。',
    bathQuestion,
    'また、タトゥーがある場合の客室風呂・貸切風呂・大浴場の利用条件と、カバーシールの規定があれば教えてください。',
    '',
    'よろしくお願いいたします。',
  ].join('\n');

  let openingDate = '';
  if (arrival && entry.officialBookingDays) {
    const date = new Date(`${arrival}T00:00:00Z`);
    if (Number.isFinite(date.getTime())) {
      date.setUTCDate(date.getUTCDate() - entry.officialBookingDays);
      openingDate = date.toISOString().slice(0, 10);
    }
  }

  const copyMessage = async () => {
    const field = textareaRef.current;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(message);
      setCopyState('copied');
    } catch {
      field?.focus();
      field?.select();
      setCopyState('selected');
    }
  };

  return (
    <details className="os-fold os-inquiry">
      <summary>日文订房问询 · 可复制</summary>
      <div className="os-fold-body">
        <label className="os-inquiry-date" htmlFor={dateId}>
          <span>入住日期（日本当地）</span>
          <input
            id={dateId}
            type="date"
            value={arrival}
            onChange={(event) => {
              setArrival(event.currentTarget.value);
              setCopyState('idle');
            }}
          />
        </label>
        {openingDate && (
          <p className="os-mini-heading" aria-live="polite">
            官方开订日为 {openingDate} 日本时间00:00，按入住日前
            {entry.officialBookingDays}天计算。
          </p>
        )}
        <label className="os-sr" htmlFor={requestId}>日文住宿问询内容</label>
        <textarea
          ref={textareaRef}
          id={requestId}
          rows={9}
          lang="ja"
          value={message}
          readOnly
        />
        <div className="os-copy-row">
          <button
            type="button"
            className="os-button"
            onClick={() => { void copyMessage(); }}
          >
            <Icon name={copyState === 'copied' ? 'check' : 'copy'} size={16} />
            {copyState === 'copied' ? '已复制问询' : '复制日文'}
          </button>
          <span role="status" className="os-muted">
            {copyState === 'selected'
              ? '已选中文字，可使用系统复制操作。'
              : '含一人两餐总价及私汤规定，仅生成文字。'}
          </span>
        </div>
      </div>
    </details>
  );
}

function CatalogFooter() {
  return (
    <footer className="os-footer">
      <p>
        资料核对日期 {ONSEN_VERIFIED_ON}。时间均采用日本当地时间，价格均为日元。
        一泊二食指一晚住宿、当日晚餐与次日早餐。
      </p>
      <p>
        价格取公开方案的查询区间或不同方案起价，实际金额会随日期、房型和库存变化。
        入汤税、住宿税、饮料、交通及额外服务可能另收。预计金额不代表已锁定房源。
      </p>
      <p>
        雪景取决于天气和浴池朝向。季节推荐顺序综合景观、入浴条件和周边游览，
        纹身接待以旅馆对具体浴池的答复为准。
      </p>
    </footer>
  );
}

function StayDetail({
  entry,
  season,
  selection,
  onShowComparison,
  onPoi,
}: {
  entry: OnsenRyokanEntry;
  season: Season;
  selection: Selection;
  onShowComparison: () => void;
  onPoi: ((id: string) => void) | undefined;
}) {
  const alternativeSeason: Season = season === 'winter' ? 'summer' : 'winter';
  const kashikiri = entry.kashikiri;

  return (
    <article
      className="os-detail os-scroll"
      aria-label={`${entry.nameZh}选宿详情`}
      tabIndex={0}
    >
      <div className="os-location">
        <Icon name="pin" size={15} />
        {REGION_META[entry.region].nameZh} · {entry.prefecture} · {entry.city}
      </div>
      <div className="os-detail-head">
        <div>
          <h2 className="os-h2">{entry.nameZh}</h2>
          <span className="os-japanese" lang="ja">{entry.nameJa}</span>
        </div>
        <ComparisonCheck entry={entry} selection={selection} />
      </div>
      <div className="os-tags">
        <span className="os-tag os-highlight">{bathTitle(entry)}</span>
        <span className="os-tag">{kashikiriTitle(entry)}</span>
        <span className="os-tag">{entry.springType}</span>
      </div>

      <div className="os-hero-grid">
        <div className="os-hero-copy">
          <div>
            <div className="os-mini-heading">
              {season === 'winter' ? '冬季推荐' : '夏季推荐'}
              {' · '}
              {String(entry.seasonOrder[season]).padStart(2, '0')}
            </div>
            <h3 className="os-season-title">{entry.seasonTag[season]}</h3>
            <p className="os-copy">{seasonalText(entry, season)}</p>
          </div>
          <p className="os-muted">
            {alternativeSeason === 'winter' ? '冬季' : '夏季'}
            {' · '}
            {entry.seasonTag[alternativeSeason]}
          </p>
        </div>
        <RadarChart entries={[entry]} />
      </div>
      <ProfileExplanation />

      {entry.bookingNotice && (
        <aside className="os-note">
          <strong>订房提醒　</strong>
          {entry.bookingNotice}
        </aside>
      )}

      <BudgetBlock entry={entry} />

      <section className="os-section">
        <h3 className="os-section-title"><Icon name="bath" />私汤与泉质</h3>
        <dl className="os-steps">
          <div className="os-fact">
            <dt>选房重点</dt>
            <dd>{entry.bathDetail}</dd>
          </div>
          <div className="os-fact">
            <dt>泉水特点</dt>
            <dd>{entry.springNotes}</dd>
          </div>
          {kashikiri && (
            <>
              <div className="os-fact">
                <dt>独占方式</dt>
                <dd>
                  <b>{kashikiriTitle(entry)}</b>
                  {' · '}
                  {kashikiri.feeJpy === 0 ? '免费' : `${money(kashikiri.feeJpy)} / 组`}
                  {kashikiri.durationMinutes !== null
                    ? ` · ${kashikiri.durationMinutes}分钟`
                    : ''}
                  <br />
                  {kashikiri.hours}
                </dd>
              </div>
              <div className="os-fact">
                <dt>使用步骤</dt>
                <dd>{kashikiri.instructions}</dd>
              </div>
            </>
          )}
          <div className="os-fact">
            <dt>纹身接待</dt>
            <dd>{entry.tattooPolicy}</dd>
          </div>
        </dl>
      </section>

      <section className="os-section">
        <h3 className="os-section-title"><Icon name="clock" />订房与一泊二食</h3>
        <p className="os-copy">{entry.reservationTimeline}</p>
        <div className="os-meals">
          <div className="os-meal">
            <span>晚餐 · 夕食</span>
            <b>{entry.mealTimes.dinner}</b>
          </div>
          <div className="os-meal">
            <span>早餐 · 朝食</span>
            <b>{entry.mealTimes.breakfast}</b>
          </div>
        </div>
        <p className="os-copy">{entry.mealTimes.notes}</p>
      </section>

      <section className="os-section">
        <h3 className="os-section-title"><Icon name="pin" />车站与接送</h3>
        <p className="os-copy">{entry.nearestStationAccess}</p>
        <div className="os-actions">
          <ExternalLink className="os-button os-primary" href={entry.bookingUrl}>
            官网查房
          </ExternalLink>
          {onPoi && (
            <button
              type="button"
              className="os-button"
              onClick={() => onPoi(entry.id)}
            >
              <Icon name="pin" size={16} />
              地图定位
            </button>
          )}
          {selection.ids.length > 0 && (
            <button type="button" className="os-button" onClick={onShowComparison}>
              查看对比 {selection.ids.length}/3
              <Icon name="arrow" size={15} />
            </button>
          )}
        </div>
      </section>

      <BookingInquiry entry={entry} />

      <details className="os-fold">
        <summary>
          {alternativeSeason === 'winter' ? '冬季' : '夏季'}到访有什么不同
        </summary>
        <div className="os-fold-body">
          <p className="os-copy">{seasonalText(entry, alternativeSeason)}</p>
        </div>
      </details>

      {entry.nearbyStays?.map((stay) => (
        <details className="os-fold" key={stay.nameJa}>
          <summary>同地区选房 · {stay.nameZh}</summary>
          <div className="os-fold-body">
            <strong lang="ja">{stay.nameJa}</strong>
            <p className="os-copy">{stay.description}</p>
            <p className="os-copy">{stay.budgetNote}</p>
            <p className="os-copy">{stay.mealTimes}</p>
            <p className="os-copy">{stay.tattooPolicy}</p>
            <div>
              <ExternalLink className="os-button" href={stay.bookingUrl}>
                访问{stay.nameZh}
              </ExternalLink>
            </div>
            <References sources={stay.sources} />
          </div>
        </details>
      ))}

      <details className="os-fold">
        <summary>核验来源与订房资料 · {entry.sources.length}条</summary>
        <div className="os-fold-body">
          <p className="os-muted">点击资料名称查看旅馆原文、旅行社价格及当地观光信息。</p>
          <References sources={entry.sources} />
        </div>
      </details>

      <CatalogFooter />
    </article>
  );
}

function CatalogIndex({
  entries,
  activeId,
  season,
  filter,
  setFilter,
  publishedOnly,
  setPublishedOnly,
  choose,
  selection,
}: {
  entries: OnsenRyokanEntry[];
  activeId: string;
  season: Season;
  filter: BathFilter;
  setFilter: (filter: BathFilter) => void;
  publishedOnly: boolean;
  setPublishedOnly: (value: boolean) => void;
  choose: (id: string) => void;
  selection: Selection;
}) {
  return (
    <aside className="os-index" aria-label="筛选和选择旅馆">
      <div className="os-filter-head">
        <div className="os-filters" role="group" aria-label="私汤类型">
          {FILTERS.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.text}
            </button>
          ))}
        </div>
        <div className="os-filter-meta">
          <label className="os-label">
            <input
              type="checkbox"
              checked={publishedOnly}
              onChange={(event) => setPublishedOnly(event.currentTarget.checked)}
            />
            仅有单人两餐标价
          </label>
          <span role="status">{entries.length} 家</span>
        </div>
        <div className="os-mobile-choice">
          <select
            aria-label="选择温泉旅馆"
            value={activeId}
            onChange={(event) => choose(event.currentTarget.value)}
            disabled={!entries.length}
          >
            {!entries.length && <option value="">没有符合条件的旅馆</option>}
            {entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.nameZh} · {entry.seasonTag[season]}
              </option>
            ))}
          </select>
        </div>
        {selection.ids.length === MAX_COMPARISON && (
          <p className="os-limit" role="status">
            已选满3家，取消一家后可继续选择。
          </p>
        )}
      </div>
      <div className="os-catalog-list os-scroll" role="list" aria-label="当季推荐旅馆">
        {entries.map((entry) => {
          const budget = entry.singleRoomBudgetJpy;
          return (
            <div
              key={entry.id}
              role="listitem"
              className="os-item"
              data-active={entry.id === activeId}
            >
              <button
                type="button"
                className="os-item-main"
                aria-pressed={entry.id === activeId}
                onClick={() => choose(entry.id)}
              >
                <span className="os-item-top">
                  <b>{String(entry.seasonOrder[season]).padStart(2, '0')}</b>
                  <span>{entry.prefecture}</span>
                  <span>·</span>
                  <span>{entry.seasonTag[season]}</span>
                </span>
                <span className="os-item-name">{entry.nameZh}</span>
                <span className="os-item-foot">
                  <strong>
                    {budget.basis === 'published'
                      ? `${money(budget.min)}起`
                      : ONSEN_BUDGET_BASIS[budget.basis].label}
                  </strong>
                  <span>{bathTitle(entry)}</span>
                </span>
              </button>
              <ComparisonCheck entry={entry} selection={selection} compact />
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function CompactComparisonTable({
  entries,
  selection,
  season,
  inspect,
}: {
  entries: OnsenRyokanEntry[];
  selection: Selection;
  season: Season;
  inspect: (id: string) => void;
}) {
  const rows: {
    label: string;
    render: (entry: OnsenRyokanEntry) => React.ReactNode;
  }[] = [
    {
      label: '当季',
      render: (entry) => entry.seasonTag[season],
    },
    {
      label: '私汤',
      render: (entry) => bathTitle(entry),
    },
    {
      label: '使用',
      render: (entry) => kashikiriTitle(entry),
    },
    {
      label: '贷切费',
      render: (entry) => {
        const bath = entry.kashikiri;
        if (!bath) return '随房';
        return (
          <>
            {bath.feeJpy ? money(bath.feeJpy) : '免费'}
            {bath.durationMinutes !== null && <small>{bath.durationMinutes}分钟</small>}
          </>
        );
      },
    },
    {
      label: '单住口径',
      render: (entry) => ONSEN_BUDGET_BASIS[entry.singleRoomBudgetJpy.basis].label,
    },
    {
      label: '整间两餐',
      render: (entry) => {
        const price = entry.singleRoomBudgetJpy;
        return (
          <>
            <span className="os-table-price">{money(price.min)}</span>
            <small>至</small>
            <span className="os-table-price">{money(price.max)}</span>
            {price.basis !== 'published' && (
              <small>{price.basis === 'formula' ? '扣餐费前' : '询价预留'}</small>
            )}
          </>
        );
      },
    },
    {
      label: '备款合计',
      render: (entry) => (
        <>
          <strong className="os-table-price">{money(totalBudget(entry))}</strong>
          <small>
            {entry.singleRoomBudgetJpy.extraBathFeeJpy > 0 ? '含一次贷切' : '房内或免费'}
          </small>
        </>
      ),
    },
    {
      label: '晚餐',
      render: (entry) => entry.mealTimes.dinner,
    },
    {
      label: '早餐',
      render: (entry) => entry.mealTimes.breakfast,
    },
  ];

  return (
    <div className="os-table-frame">
      <table className="os-table" aria-label="温泉旅馆横向对比">
        <colgroup>
          <col />
          {entries.map((entry) => <col key={entry.id} />)}
        </colgroup>
        <thead>
          <tr>
            <th scope="col">项目</th>
            {entries.map((entry, index) => (
              <th scope="col" key={entry.id}>
                <button
                  type="button"
                  className="os-table-name"
                  style={{ color: PLOT_COLORS[index] }}
                  onClick={() => inspect(entry.id)}
                  aria-label={`查看${entry.nameZh}详情`}
                >
                  {entry.shortName}
                </button>
                <button
                  type="button"
                  className="os-remove"
                  aria-label={`移除${entry.nameZh}`}
                  onClick={() => selection.toggle(entry.id)}
                >
                  <Icon name="close" size={13} />
                  移除
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ONSEN_WATER_AXES.map((axis) => (
            <tr key={axis.key}>
              <th scope="row">{axis.label}</th>
              {entries.map((entry, index) => {
                const score = entry.waterProfile[axis.key];
                const color = PLOT_COLORS[index] ?? 'var(--os-plot-1)';
                return (
                  <td key={entry.id}>
                    <span className="os-score" style={{ color }}>{score}</span>
                    <span className="os-meter" aria-hidden="true">
                      <span style={{ width: `${score}%`, backgroundColor: color }} />
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {entries.map((entry) => (
                <td key={entry.id}>{row.render(entry)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExtendedComparison({ entries }: { entries: OnsenRyokanEntry[] }) {
  const rows: {
    label: string;
    render: (entry: OnsenRyokanEntry) => string;
  }[] = [
    { label: '泉质', render: (entry) => entry.springType },
    { label: '私汤选房', render: (entry) => entry.bathDetail },
    { label: '预约', render: (entry) => entry.reservationTimeline },
    { label: '单人依据', render: (entry) => entry.singleRoomBudgetJpy.calculation },
    { label: '双人参考', render: (entry) => entry.twinShareNote },
    { label: '餐时说明', render: (entry) => entry.mealTimes.notes },
    { label: '纹身', render: (entry) => entry.tattooPolicy },
    { label: '交通', render: (entry) => entry.nearestStationAccess },
    { label: '冬季', render: (entry) => entry.winterHighlight },
    { label: '夏季', render: (entry) => entry.summerHighlight },
  ];

  return (
    <details className="os-fold os-compare-details">
      <summary>展开逐项细读 · 泉质、订房、纹身、交通和四季</summary>
      <div className="os-table-frame" style={{ border: 0, borderRadius: 0 }}>
        <table className="os-table" aria-label="住宿条件详细对照">
          <colgroup>
            <col />
            {entries.map((entry) => <col key={entry.id} />)}
          </colgroup>
          <thead>
            <tr>
              <th scope="col">条件</th>
              {entries.map((entry, index) => (
                <th key={entry.id} scope="col" style={{ color: PLOT_COLORS[index] }}>
                  {entry.shortName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {entries.map((entry) => (
                  <td key={entry.id}>{row.render(entry)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">预订</th>
              {entries.map((entry) => (
                <td key={entry.id}>
                  <ExternalLink href={entry.bookingUrl}>官网查房</ExternalLink>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  );
}

function ComparisonView({
  entries,
  ordered,
  selection,
  season,
  inspect,
  clear,
}: {
  entries: OnsenRyokanEntry[];
  ordered: OnsenRyokanEntry[];
  selection: Selection;
  season: Season;
  inspect: (id: string) => void;
  clear: () => void;
}) {
  const available = ordered.filter((entry) => !selection.ids.includes(entry.id));
  const full = entries.length >= MAX_COMPARISON;

  return (
    <section
      className="os-full os-scroll"
      aria-label="私汤旅馆对比"
      tabIndex={0}
    >
      <div className="os-wide-head">
        <div>
          <h2 className="os-h2">把心仪的汤宿放在一起</h2>
          <p className="os-muted">
            最多选择三家。切换季节或筛选条件会保留已选旅馆。
          </p>
        </div>
        <span className="os-count" role="status">
          已选 {entries.length} / {MAX_COMPARISON}
        </span>
      </div>
      <div className="os-compare-tools">
        <select
          aria-label="添加一家旅馆到对比"
          value=""
          disabled={full}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value) selection.toggle(value);
          }}
        >
          <option value="">
            {full ? '已选满三家，移除后可继续添加' : '从全部旅馆中添加一家'}
          </option>
          {available.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.nameZh} · {entry.prefecture}
            </option>
          ))}
        </select>
        {entries.length > 0 && (
          <button type="button" className="os-button" onClick={clear}>
            清空对比
          </button>
        )}
      </div>

      {entries.length ? (
        <>
          <div className="os-compare-grid">
            <div>
              <div className="os-chart-box">
                <div className="os-mini-heading">泉质与住宿体验</div>
                <RadarChart entries={entries} />
              </div>
              <ProfileExplanation />
              <p className="os-muted" style={{ marginTop: 12 }}>
                {entries.length === 1
                  ? '再选一家，即可在雷达图上叠加不同旅馆的轮廓。'
                  : '颜色、线型和节点形状分别标记各家旅馆，表内可阅读精确分值。'}
              </p>
              {entries.some((entry) => entry.singleRoomBudgetJpy.basis !== 'published') && (
                <p className="os-note">
                  对比中包含需要询价或按公式结算的旅馆。标为预留的金额用于备款，不能直接视为可下单的单人价格。
                </p>
              )}
            </div>
            <CompactComparisonTable
              entries={entries}
              selection={selection}
              season={season}
              inspect={inspect}
            />
          </div>
          <ExtendedComparison entries={entries} />
        </>
      ) : (
        <div className="os-empty">
          <svg viewBox="0 0 100 70" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="50,4 83,27 70,64 30,64 17,27" opacity=".4" />
            <polygon points="50,14 75,30 61,50 35,57 25,30" fill="currentColor" fillOpacity=".12" />
            <polygon points="50,21 66,31 66,58 36,48 31,28" strokeDasharray="4 3" />
            <path d="M50 4v34M83 27 50 38 17 27m13 37 20-26 20 26" opacity=".32" />
          </svg>
          <h3>从一间想住的旅馆开始</h3>
          <p className="os-muted">勾选下方旅馆，查看五维雷达图、独住预算和可用的私汤。</p>
        </div>
      )}

      <section className="os-section">
        <h3 className="os-section-title">全部旅馆</h3>
        <div className="os-quick-grid">
          {ordered.map((entry) => {
            const picked = selection.ids.includes(entry.id);
            const disabled = !picked && full;
            return (
              <label
                key={entry.id}
                data-picked={picked}
                data-disabled={disabled}
              >
                <input
                  type="checkbox"
                  checked={picked}
                  disabled={disabled}
                  onChange={() => selection.toggle(entry.id)}
                />
                <span>
                  <strong>{entry.shortName}</strong>
                  <small>{entry.prefecture} · {entry.seasonTag[season]}</small>
                </span>
              </label>
            );
          })}
        </div>
      </section>
      <CatalogFooter />
    </section>
  );
}

function EtiquetteIllustration({ icon }: { icon: OnsenEtiquetteIcon }) {
  const accent = 'var(--os-plot-2)';
  let illustration: React.ReactNode;

  switch (icon) {
    case 'basket':
      illustration = (
        <>
          <path d="M13 32h62l-7 34H20zM10 27h68v7H10z" />
          <path d="M22 39h44M23 48h42M25 57h38M29 35l4 30M44 35v30M59 35l-4 30" opacity=".6" />
          <path d="M19 26c0-8 6-13 13-13h21q7 0 7 7v6M28 19h22" />
          <circle cx="65" cy="16" r="7" stroke={accent} />
          <path d="M70 21 79 30m-5-5 3-3m-1 6 3-3" stroke={accent} />
        </>
      );
      break;
    case 'shower':
      illustration = (
        <>
          <path d="M17 73V20a11 11 0 0 1 22 0v3M27 29q12-13 24 0l2 4H25z" />
          <path d="M29 39l-3 7m12-7-1 11m10-11 4 9m-19 4-2 5m14-5 2 5" stroke={accent} />
          <path d="M44 62h28l5 11H39zM46 61q0-5 5-5h14q5 0 5 5M10 75h68" />
          <path d="M55 38h18l-3 12H58zM59 43h10" />
        </>
      );
      break;
    case 'towel':
      illustration = (
        <>
          <path d="M15 51h58l-5 16H20zM19 57h50M23 68l-2 6m44-6 2 6" />
          <path d="M24 19h36q6 0 6 6v13H24zM24 25h41M32 20v17M55 20v17" />
          <path d="M25 33h7m24 0h8" />
          <circle cx="45" cy="39" r="28" stroke={accent} />
          <path d="M25 19 65 59" stroke={accent} strokeWidth="3.5" />
        </>
      );
      break;
    case 'hair':
      illustration = (
        <>
          <path d="M29 42q-5-22 15-25 20 3 16 25-3 18-16 18T29 42Z" />
          <path d="M29 36q9-3 14-15 4 10 17 14M37 42h2m10 0h2M40 50q4 3 8 0" />
          <path d="M37 59v6q-15 3-19 12M51 59v6q15 3 19 12" />
          <path d="M32 20Q20 4 39 4q21-2 15 14" />
          <path d="M32 19q10-6 23 0" stroke={accent} strokeWidth="4" />
          <path d="M65 16l5 5 9-12" stroke={accent} strokeWidth="3" />
        </>
      );
      break;
    case 'hydrate':
      illustration = (
        <>
          <circle cx="49" cy="33" r="24" />
          <path d="M49 13v4m0 32v4M29 33h4m32 0h4M49 33V18m0 15 10 7" />
          <path d="M49 9a24 24 0 0 1 24 24" stroke={accent} strokeWidth="4" />
          <path d="M12 39h25l-4 34H16z" fill="var(--os-paper)" />
          <path d="M15 54q4-3 9 0t10 0v15H17z" fill="currentColor" fillOpacity=".2" />
          <path d="M58 62c0-4 5-9 8-14 3 5 8 10 8 14a8 8 0 0 1-16 0Z" stroke={accent} />
        </>
      );
      break;
    case 'yukata':
      illustration = (
        <>
          <path d="M32 9 9 21l4 27 12-4-3 31h44l-3-31 12 4 4-27L56 9" />
          <path d="M32 9 55 49M56 9 32 49" />
          <path d="M61 9 38 49" stroke={accent} strokeWidth="4" />
          <path d="M25 48h38v11H25z" fill="var(--os-paper)" />
        </>
      );
      break;
    case 'key':
      illustration = (
        <>
          <rect x="10" y="17" width="38" height="55" rx="5" />
          <path d="M17 72V25h24v47M32 48h4" />
          <circle cx="63" cy="27" r="12" stroke={accent} />
          <circle cx="63" cy="27" r="4" stroke={accent} />
          <path d="M63 39v27h9m-9-9h7" stroke={accent} strokeWidth="3" />
          <path d="M53 65 42 54m0 0h11M42 54v11" />
        </>
      );
      break;
    case 'curtain':
      illustration = (
        <>
          <path d="M7 21h74M13 18v52m62-52v52M17 22h24v34H17zm30 0h24v34H47z" />
          <path d="M20 12q20-13 44 0m0 0-8-1m8 1-4-7M66 72q-20 13-44 0m0 0 8 1m-8-1 4 7" stroke={accent} />
          <text x="29" y="45" textAnchor="middle" fill="currentColor" stroke="none" fontSize="16" fontWeight="700">男</text>
          <text x="59" y="45" textAnchor="middle" fill="currentColor" stroke="none" fontSize="16" fontWeight="700">女</text>
        </>
      );
      break;
  }

  return (
    <svg
      viewBox="0 0 88 84"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {illustration}
    </svg>
  );
}

function YukataGuide() {
  const [stage, setStage] = React.useState<1 | 2>(2);
  const id = React.useId();

  return (
    <div className="os-yukata">
      <svg
        viewBox="0 0 320 208"
        role="img"
        aria-labelledby={`${id}-title ${id}-detail`}
      >
        <title id={`${id}-title`}>浴衣正面穿法，穿衣人的左襟在外</title>
        <desc id={`${id}-detail`}>
          两步正面示意。先将穿衣人的右襟从画面左肩斜向右腰，再将穿衣人的左襟从画面右肩斜向左腰，覆盖第一层衣襟。
        </desc>
        <defs>
          <pattern
            id={`${id}-weave`}
            width="15"
            height="15"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 7.5 7.5 0 15 7.5 7.5 15Z"
              stroke="var(--os-strong)"
              fill="none"
              strokeWidth=".65"
              opacity=".24"
            />
            <circle cx="7.5" cy="7.5" r="1.4" fill="var(--os-strong)" opacity=".25" />
          </pattern>
          <marker
            id={`${id}-arrow`}
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path d="M0 0 6 3 0 6Z" fill="var(--os-plot-2)" />
          </marker>
        </defs>

        <text x="160" y="13" textAnchor="middle" fontSize="11" fill="var(--os-muted)">
          正面视角
        </text>
        <path
          d="M145 21v10q15 14 30 0V21"
          stroke="var(--os-muted)"
          strokeWidth="1.5"
          fill="var(--os-paper)"
        />
        <path
          d="M138 26 91 41 72 107l29 12 13-39-6 104h104l-6-104 13 39 29-12-19-66-47-15-22 39Z"
          stroke="var(--os-strong)"
          fill="var(--os-paper)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M138 26 91 41 72 107l29 12 13-39-6 104h104l-6-104 13 39 29-12-19-66-47-15-22 39Z"
          fill={`url(#${id}-weave)`}
        />
        <path
          d="M138 26 192 127H108l6-47-13 39-29-12 19-66Z"
          fill="var(--os-sky)"
          stroke="var(--os-hill)"
          strokeWidth="1.2"
        />
        <path
          d="M138 26 192 127"
          stroke={stage === 1 ? 'var(--os-plot-2)' : 'var(--os-hill)'}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M138 26 192 127" stroke="var(--os-paper)" strokeWidth="2" fill="none" />

        {stage === 2 && (
          <>
            <path
              d="M182 26 229 41 248 107 219 119 206 80 212 184H111l4-31Z"
              fill="var(--os-paper)"
              stroke="var(--os-strong)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M182 26 229 41 248 107 219 119 206 80 212 184H111l4-31Z"
              fill={`url(#${id}-weave)`}
            />
            <path
              d="M182 26 115 153"
              stroke="var(--os-plot-2)"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M182 26 115 153"
              stroke="var(--os-paper)"
              strokeWidth="2"
              fill="none"
            />
          </>
        )}

        <g fill="var(--os-strong)" stroke="var(--os-strong)" strokeWidth="1.5">
          <rect x="109" y="124" width="102" height="22" rx="3" />
          <path d="M110 131h100m-100 9h100" stroke="var(--os-paper)" strokeWidth="1" opacity=".65" />
          <rect x="150" y="127" width="20" height="16" rx="4" stroke="var(--os-paper)" />
        </g>

        <g fontSize="11.5" fontWeight="600" fill="var(--os-ink)">
          <text x="6" y="32">自己的右襟</text>
          <text x="314" y="32" textAnchor="end">自己的左襟</text>
        </g>
        <g fill="none" stroke="var(--os-muted)" strokeWidth="1.2" strokeLinecap="round">
          <path d="M48 38h27l57-12" />
          <path d="M272 38h-27l-57-12" />
        </g>
        <g fill="var(--os-plot-2)" fontSize="12" fontWeight="700">
          <text x="8" y="62">① 贴身</text>
          {stage === 2 && <text x="312" y="62" textAnchor="end">② 在外</text>}
        </g>
        <path
          d={stage === 1 ? 'M103 60Q142 81 177 111' : 'M217 60Q178 81 142 111'}
          fill="none"
          stroke="var(--os-plot-2)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeDasharray="4 4"
          markerEnd={`url(#${id}-arrow)`}
        />
        <text
          x="160"
          y="201"
          textAnchor="middle"
          fontSize="12"
          fontWeight="650"
          fill="var(--os-strong)"
        >
          {stage === 1 ? '第一步 · 右襟先贴身' : '第二步 · 左襟盖在右襟外面'}
        </text>
      </svg>
      <div className="os-yukata-buttons" role="group" aria-label="浴衣穿法步骤">
        <button type="button" aria-pressed={stage === 1} onClick={() => setStage(1)}>
          ① 先收右襟
        </button>
        <button type="button" aria-pressed={stage === 2} onClick={() => setStage(2)}>
          ② 左襟在外
        </button>
      </div>
    </div>
  );
}

function EtiquetteView() {
  return (
    <section className="os-full os-scroll" tabIndex={0} aria-label="入浴礼仪八步">
      <div className="os-wide-head">
        <div>
          <h2 className="os-h2">从更衣到归还钥匙</h2>
          <p className="os-muted">
            记住这八个动作，第一次住温泉旅馆也能从容入浴。
          </p>
        </div>
        <span className="os-count">入浴礼仪 · 8步</span>
      </div>
      <ol className="os-etiquette-grid">
        {ONSEN_ETIQUETTE_CARDS.map((card, index) => (
          <li key={card.id} className="os-etiquette-card">
            <div className="os-illustrated">
              <div className="os-illustration">
                <EtiquetteIllustration icon={card.id} />
              </div>
              <div>
                <h3>
                  <span className="os-step-number">{String(index + 1).padStart(2, '0')}</span>
                  {card.title}
                </h3>
                <span className="os-japanese" lang="ja">{card.japanese}</span>
              </div>
            </div>
            <p className="os-body-text">{card.description}</p>
            {card.id === 'yukata' && <YukataGuide />}
            <p className="os-etiquette-tip">{card.tip}</p>
          </li>
        ))}
      </ol>
      <section className="os-section">
        <h3 className="os-section-title"><Icon name="book" />入浴前再确认</h3>
        <p className="os-copy">
          纹身、换汤、拍照与使用时间依旅馆规定执行。温泉温度和个人身体状况各不相同，
          不必把15分钟当作必须达到的时长。高温、空腹、刚吃饱或饮酒后都应谨慎安排入浴。
        </p>
        <div style={{ marginTop: 12 }}>
          <References sources={ONSEN_ETIQUETTE_SOURCES} />
        </div>
      </section>
    </section>
  );
}

function OpenSanctuary({
  onClose,
  season,
  onSelectPoi,
}: OnsenSanctuaryModalProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const backdropStarted = React.useRef(false);
  const headingId = React.useId();
  const descriptionId = React.useId();
  const [activeSeason, setActiveSeason] = React.useState<Season>(season);
  const [view, setView] = React.useState<View>('explore');
  const [filter, setFilter] = React.useState<BathFilter>('all');
  const [publishedOnly, setPublishedOnly] = React.useState(false);
  const [preferredId, setPreferredId] = React.useState('');
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    setActiveSeason(season);
    setPreferredId('');
  }, [season]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const body = document.body;
    const priorRootOverflow = root.style.overflow;
    const priorBodyOverflow = body.style.overflow;

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
      root.style.overflow = priorRootOverflow;
      body.style.overflow = priorBodyOverflow;
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const ordered = React.useMemo(() => sortCatalog(activeSeason), [activeSeason]);

  const filtered = React.useMemo(
    () =>
      ordered.filter((entry) => {
        if (publishedOnly && entry.singleRoomBudgetJpy.basis !== 'published') {
          return false;
        }
        if (filter === 'room') {
          return entry.privateBathMode === 'in-room-rotenburo' ||
            entry.privateBathMode === 'both';
        }
        if (filter === 'kashikiri') {
          return entry.privateBathMode === 'reservable-kashikiri' ||
            entry.privateBathMode === 'both';
        }
        return true;
      }),
    [ordered, filter, publishedOnly],
  );

  const activeEntry = filtered.find((entry) => entry.id === preferredId) ?? filtered[0];

  const selectedEntries = React.useMemo(
    () =>
      selectedIds
        .map((id) => ONSEN_RYOKAN_CATALOG.find((entry) => entry.id === id))
        .filter((entry): entry is OnsenRyokanEntry => entry !== undefined),
    [selectedIds],
  );

  const toggle = React.useCallback((id: string) => {
    if (!ONSEN_RYOKAN_CATALOG.some((entry) => entry.id === id)) return;
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_COMPARISON) return current;
      return [...current, id];
    });
  }, []);

  const selection: Selection = { ids: selectedIds, toggle };

  const changeSeason = (next: Season) => {
    if (next === activeSeason) return;
    setActiveSeason(next);
    setPreferredId('');
  };

  const inspect = (id: string) => {
    setFilter('all');
    setPublishedOnly(false);
    setPreferredId(id);
    setView('explore');
  };

  const selectPoi = onSelectPoi
    ? (id: string) => {
        onSelectPoi(id);
        onClose();
      }
    : undefined;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) =>
      element.tabIndex >= 0 &&
      element.getClientRects().length > 0 &&
      element.getAttribute('aria-hidden') !== 'true',
    );

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }

    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <style>{STYLES}</style>
      <dialog
        ref={dialogRef}
        className="os-sanctuary"
        data-os-season={activeSeason}
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => {
          backdropStarted.current = event.target === event.currentTarget;
        }}
        onPointerCancel={() => {
          backdropStarted.current = false;
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            (backdropStarted.current || event.detail === 0)
          ) {
            onClose();
          }
          backdropStarted.current = false;
        }}
      >
        <div className="os-shell">
          <header className="os-header">
            <MountainScene season={activeSeason} />
            <div className="os-brand">
              <span className="os-seal" aria-hidden="true">湯</span>
              <div>
                <p className="os-kicker">日本温泉 · 十二宿</p>
                <h1 id={headingId} className="os-title">私汤温泉手帖</h1>
              </div>
            </div>
            <p id={descriptionId} className="os-sr">
              按季节和浴池类型挑选旅馆，最多同时比较三家，另有八步入浴礼仪。
            </p>
            <div className="os-seasons" role="group" aria-label="切换推荐季节">
              <button
                type="button"
                aria-label="冬季雪见推荐"
                aria-pressed={activeSeason === 'winter'}
                onClick={() => changeSeason('winter')}
              >
                <Icon name="winter" size={17} />
                <span>冬<span className="os-season-long"> · 雪见</span></span>
              </button>
              <button
                type="button"
                aria-label="夏季新绿推荐"
                aria-pressed={activeSeason === 'summer'}
                onClick={() => changeSeason('summer')}
              >
                <Icon name="summer" size={17} />
                <span>夏<span className="os-season-long"> · 新绿</span></span>
              </button>
            </div>
            <button
              type="button"
              ref={closeRef}
              className="os-close"
              onClick={onClose}
              aria-label="关闭私汤温泉手帖"
              title="关闭（Esc）"
            >
              <Icon name="close" size={22} />
            </button>
          </header>

          <nav className="os-nav" aria-label="温泉手帖栏目">
            <button
              type="button"
              aria-pressed={view === 'explore'}
              onClick={() => setView('explore')}
            >
              挑旅馆
              <span className="os-count">{ONSEN_RYOKAN_CATALOG.length}</span>
            </button>
            <button
              type="button"
              aria-pressed={view === 'compare'}
              onClick={() => setView('compare')}
            >
              横向对比
              <span className="os-count" aria-live="polite">{selectedIds.length}/3</span>
            </button>
            <button
              type="button"
              aria-pressed={view === 'etiquette'}
              onClick={() => setView('etiquette')}
            >
              泡汤礼仪
              <span className="os-count">{ONSEN_ETIQUETTE_CARDS.length}</span>
            </button>
            <span className="os-verified">资料核对 {ONSEN_VERIFIED_ON}</span>
          </nav>

          <div className="os-screen">
            {view === 'explore' && (
              <div className="os-explore">
                <CatalogIndex
                  entries={filtered}
                  activeId={activeEntry?.id ?? ''}
                  season={activeSeason}
                  filter={filter}
                  setFilter={(next) => {
                    setFilter(next);
                    setPreferredId('');
                  }}
                  publishedOnly={publishedOnly}
                  setPublishedOnly={(value) => {
                    setPublishedOnly(value);
                    setPreferredId('');
                  }}
                  choose={setPreferredId}
                  selection={selection}
                />
                {activeEntry ? (
                  <StayDetail
                    key={`${activeSeason}-${activeEntry.id}`}
                    entry={activeEntry}
                    season={activeSeason}
                    selection={selection}
                    onShowComparison={() => setView('compare')}
                    onPoi={selectPoi}
                  />
                ) : (
                  <div className="os-detail os-scroll">
                    <div className="os-empty">
                      <Icon name="bath" size={64} />
                      <h3>当前条件下没有符合的旅馆</h3>
                      <button
                        type="button"
                        className="os-button os-primary"
                        onClick={() => {
                          setFilter('all');
                          setPublishedOnly(false);
                          setPreferredId('');
                        }}
                      >
                        查看全部旅馆
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === 'compare' && (
              <ComparisonView
                entries={selectedEntries}
                ordered={ordered}
                season={activeSeason}
                selection={selection}
                inspect={inspect}
                clear={() => setSelectedIds([])}
              />
            )}

            {view === 'etiquette' && <EtiquetteView />}
          </div>
        </div>
      </dialog>
    </>
  );
}

export function OnsenSanctuaryModal(props: OnsenSanctuaryModalProps) {
  if (!props.isOpen) return null;
  return <OpenSanctuary {...props} />;
}

export default OnsenSanctuaryModal;
