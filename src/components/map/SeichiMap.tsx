import * as React from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  POI_MAP,
  PRIMARY_ENTITY_POIS,
  buildCoLocatedMapLayout,
  resolveCanonicalPoiId,
} from '@/data/pois/index';
import { useTravelStore } from '@/store/useTravelStore';
import { REGION_META } from '@/types/travel';
import type { DayPlan, RegionId, Season, Spot } from '@/types/travel';
import type {
  MapFilterState,
  PlaybackState,
  TravelStoreState,
} from '@/types/store';
import { MapFilterBar } from './MapFilterBar';
import { JourneyPlaybackBar } from './JourneyPlaybackBar';
import { groupMapPoints, homeFilters, type HomeMapScope } from './mapLayout';
import { mountStreetMap, type StreetStatus } from './streetMap';
import {
  CATEGORY_STYLE_MAP,
  buildJourney,
  clampJourneyProgress,
  createSpotDivIcon,
  createVehicleDivIcon,
  filterMapSpots,
  hasValidCoordinates,
  sampleJourney,
  spotCoordinates,
} from './mapMarkers';
import type {
  JourneyDay,
  JourneyMode,
  JourneySample,
  JourneySegment,
} from './mapMarkers';

export interface SeichiMapProps {
  className?: string;
  heightClass?: string;
  onOpenStampModal?: (spot: Spot) => void;
  onOpenOutFrameModal?: (spot: Spot) => void;
  onOpenDetails?: (spot: Spot) => void;
  compact?: boolean;
  homeScope?: HomeMapScope;
  homeRequest?: { poiId: string | null };
}

const JAPAN_BOUNDS: L.LatLngTuple[] = [
  [30.6, 128.4],
  [45.65, 145.95],
];

const BASE_PANE = 'scm-route-base';
const TRAIL_PANE = 'scm-route-trail';
const VEHICLE_PANE = 'scm-route-vehicle';

const DAY_DURATION_MS = 7200;
const STORE_INTERVAL_MS = 80;

const MARKER_SYNC_LIMIT = 40;
const MARKER_BATCH_SIZE = 45;
const MARKER_BATCH_BUDGET_MS = 6;

const MARKER_SELECTED = 1;
const MARKER_ACTIVE_DAY = 2;
const MARKER_STAMPED = 4;
const MARKER_DARK = 8;

const FilterPanel = React.memo(MapFilterBar);
const PlaybackPanel = React.memo(JourneyPlaybackBar);

type RegionSelection = RegionId | 'all';
type SetPlayback = TravelStoreState['setPlayback'];
type SetSelectedDay = TravelStoreState['setSelectedDay'];

type FrameRenderer = (
  day: number,
  progress: number,
  playing: boolean,
) => void;

interface MapCard {
  spot: Spot;
  host: HTMLDivElement;
  popup: L.Popup;
}

interface MarkerPoint {
  spot: Spot;
  displayCoords: L.LatLngTuple;
}

interface MarkerEntry {
  spot: Spot;
  marker: L.Marker;
  visualKey: number;
  expanded: boolean;
}

interface MarkerTask {
  point: MarkerPoint;
  visualKey: number;
  expanded: boolean;
}

interface MarkerWork {
  ensure: (id: string) => MarkerEntry | undefined;
  dispose: () => void;
}

interface TrailState {
  journey: JourneyDay[];
  stage: JourneyDay;
  segment: JourneySegment | null;
  mode: JourneyMode;
  dark: boolean;
  onlyActiveDay: boolean;
  movingLines: L.Polyline[];
}

interface CameraFollow {
  stage: JourneyDay;
  segment: JourneySegment | null;
  nextPanAt: number;
  reduced: boolean;
}

type CameraTarget =
  | { center: L.LatLngTuple; zoom: number }
  | { bounds: L.LatLngBounds; maxZoom: number };

interface MapScene {
  map: L.Map;
  baseRoutes: L.LayerGroup;
  traveledRoutes: L.LayerGroup;
  markers: Map<string, MarkerEntry>;
  markerWork: MarkerWork | null;
  vehicle: L.Marker | null;
  trail: TrailState | null;
  follow: CameraFollow | null;
  pendingCamera: CameraTarget | null;
  playing: boolean;
  openCard: (card: MapCard) => void;
  closeCard: (popup: L.Popup) => void;
}

interface CameraState {
  scene: MapScene;
  season: Season;
  selectedDay: number;
  selectedPoiId: string | null;
  filters: MapFilterState;
  request: { region: RegionSelection } | null;
}

interface ClockInput {
  season: Season;
  selectedDay: number;
  currentDay: number;
}

interface RoutePaths {
  train: L.LatLngTuple[][];
  ferry: L.LatLngTuple[][];
}

interface JourneyClockDriverProps {
  journey: JourneyDay[];
  season: Season;
  selectedDay: number;
  setPlayback: SetPlayback;
  setSelectedDay: SetSelectedDay;
  render: FrameRenderer;
}

type RouteAppearance = 'base' | 'selected' | 'traveled';

const MAP_STYLES = `
.scm-board {
  --sm-paper: #fbfaf6;
  --sm-surface: #ffffff;
  --sm-ink: #233f48;
  --sm-muted: #59747e;
  --sm-line: #d8e4e2;
  --sm-accent: #176b61;
  --sm-accent-text: #ffffff;
  --sm-soft: #e5f2ed;
  --sm-warning: #91492e;
  --sm-warning-bg: #fff3e3;
  --sm-warning-line: #ecd7bb;
  --sm-rail: #c55d38;
  --sm-ferry: #0785bf;
  --sm-map-bg: #dce9e9;
  --sm-glass: rgb(255 253 248 / 94%);
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
  max-width: 100%;
  min-height: 0;
  box-sizing: border-box;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--sm-line);
  border-radius: 17px;
  background: var(--sm-paper);
  color: var(--sm-ink);
  box-shadow: 0 5px 22px rgb(29 58 66 / 7%);
  font-family: inherit;
}
.scm-board[data-dark="true"] {
  --sm-paper: #12232f;
  --sm-surface: #192f3f;
  --sm-ink: #e9f3f7;
  --sm-muted: #acc3ce;
  --sm-line: #354f60;
  --sm-accent: #8ad7c7;
  --sm-accent-text: #102e32;
  --sm-soft: #214947;
  --sm-warning: #ffd2a2;
  --sm-warning-bg: #3d3025;
  --sm-warning-line: #624b37;
  --sm-rail: #ffaf77;
  --sm-ferry: #5ecfff;
  --sm-map-bg: #13212d;
  --sm-glass: rgb(21 42 56 / 94%);
  box-shadow: 0 8px 24px rgb(0 0 0 / 19%);
}
.scm-board[data-compact="true"] {
  border-radius: 13px;
}
.scm-board > .scm-filters,
.scm-board > .scm-player {
  flex: 0 0 auto;
  min-width: 0;
  max-width: 100%;
}
.scm-board .scm-stage {
  position: relative;
  box-sizing: border-box;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 200px;
  overflow: hidden;
  isolation: isolate;
  background: var(--sm-map-bg);
}
.scm-board .scm-surface {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-width: 0;
  background: var(--sm-map-bg);
  font-family: inherit;
  color: var(--sm-ink);
  outline-offset: -3px;
  --scm-card-width: 284px;
  --scm-card-height: 310px;
}
.scm-board .scm-surface:focus-visible {
  outline: 3px solid var(--sm-accent);
}
.scm-board .scm-surface .leaflet-tile {
  max-width: none !important;
  max-height: none !important;
}
.scm-board[data-dark="true"] .scm-streets {
  filter: invert(94%) hue-rotate(178deg) brightness(1.08) saturate(.75) contrast(.89);
}
/* OLED rules assume a native dark tileset. Convert the street layer first. */
html[data-oled="true"] .scm-board[data-dark="true"] .scm-surface .leaflet-tile-pane .scm-streets {
  filter: invert(94%) hue-rotate(178deg) brightness(.89) saturate(.75) contrast(1.06);
}
html[data-oled="true"] .scm-board[data-dark="true"] .scm-surface .scm-streets .leaflet-tile {
  filter: none;
}
.scm-board .scm-coastline {
  fill: #f5f3e7;
  stroke: #82a8a3;
}
.scm-board[data-dark="true"] .scm-coastline {
  fill: #263d49;
  stroke: #699292;
}
.scm-board .scm-surface {
  background-image: linear-gradient(90deg, #69929219 1px, transparent 1px),
    linear-gradient(#69929219 1px, transparent 1px);
  background-size: 32px 32px;
}
.scm-board:is([data-streets="offline"],[data-streets="partial"]) .scm-surface {
  background: #bddde6 !important;
}
.scm-board[data-dark="true"]:is([data-streets="offline"],[data-streets="partial"]) .scm-surface {
  background: #102431 !important;
}
.scm-board .scm-local-layer, .scm-board .scm-local-lines, .scm-board .scm-local-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.scm-board .scm-local-label {
  position: absolute;
  display: grid;
  place-items: center;
  white-space: nowrap;
  overflow: hidden;
  color: #53656b;
  paint-order: stroke fill;
  -webkit-text-stroke: 2.5px #fffef9;
  font-weight: 600;
  font-family: var(--font-sans, sans-serif);
  line-height: 1.15;
  letter-spacing: normal;
  text-shadow: 0 0 2px #fff, 0 0 4px #fff, 0 0 6px #fff, 0 0 7px #fff;
}
.scm-board .scm-local-city { color: #253a49; font-weight: 700; }
.scm-board .scm-local-stop {
  border-radius: 5px;
  color: #8c361c;
  background: rgb(255 252 244 / 94%);
  box-shadow: 0 1px 3px rgb(80 41 21 / 18%);
  font-weight: 750;
}
.scm-board .scm-local-rail { color: #336b75; }
.scm-board .scm-local-sea { color: #196080; }
.scm-board .scm-local-road { color: #8b5b20; }
.scm-board[data-dark="true"] .scm-local-label {
  color: #cddee7;
  -webkit-text-stroke-color: #102634;
  text-shadow: 0 0 2px #0e2232, 0 0 4px #0e2232, 0 0 6px #0e2232;
}
.scm-board[data-dark="true"] .scm-local-stop {
  color: #ffcf97;
  background: rgb(27 43 54 / 92%);
}
.scm-board .scm-map-marker[data-stop]::after {
  content: attr(data-stop);
  position: absolute;
  display: grid;
  place-items: center;
  top: -4px;
  right: -4px;
  min-width: 17px;
  height: 17px;
  padding: 0 2px;
  border: 1px solid #fff;
  border-radius: 12px;
  background: #a34628;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  pointer-events: none;
}
.scm-board .scm-map-status {
  position: absolute;
  z-index: 490;
  top: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100% - 20px);
  padding-left: 10px;
  border: 1px solid var(--sm-line);
  border-radius: 10px;
  color: var(--sm-ink);
  background: var(--sm-glass);
  font-size: 12px;
  box-shadow: 0 2px 9px rgb(14 38 46 / 10%);
}
.scm-board .scm-map-status button {
  min-height: 38px;
  border: 0;
  padding: 5px 10px;
  color: var(--sm-accent);
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  touch-action: manipulation;
}
.scm-board .scm-surface .scm-group {
  display: grid;
  place-items: center;
  color: var(--sm-accent-text);
  border-radius: 50%;
  background: transparent;
  border: none;
}
.scm-board .scm-group > span {
  display: grid;
  place-items: center;
  min-width: 32px;
  min-height: 32px;
  box-sizing: border-box;
  padding: 0 5px;
  border: 2px solid var(--sm-paper);
  border-radius: 18px;
  background: var(--sm-accent);
  box-shadow: 0 2px 6px #12384850, 0 0 0 4px #217b7640;
  font-size: 12px;
  line-height: 1;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.scm-board .scm-group-day > span {
  color: white;
  background: #a34628;
  box-shadow: 0 2px 6px #12384850, 0 0 0 4px #dc8a4480;
}
.scm-board .scm-group:focus-visible,
.scm-board .scm-group:hover {
  outline: 2px solid var(--sm-accent);
}
.scm-board .scm-surface .leaflet-marker-icon,
.scm-board .scm-surface .leaflet-marker-shadow {
  max-width: none !important;
}
.scm-board .scm-map-marker,
.scm-board .scm-vehicle {
  background: transparent;
  border: 0;
  overflow: visible;
}
.scm-board .scm-map-marker {
  border-radius: 50%;
  transition: filter .18s;
}
.scm-board .scm-map-marker > svg {
  transform-origin: 50% 90%;
  transition: transform .18s ease;
}
.scm-board .scm-map-marker-egg > svg {
  transform-origin: 50% 45%;
}
.scm-board .scm-map-marker:hover > svg,
.scm-board .scm-map-marker:focus-visible > svg {
  transform: scale(1.13);
}
.scm-board .scm-map-marker:focus-visible {
  outline: 2px solid var(--sm-accent);
  outline-offset: 3px;
}
.scm-board .scm-vehicle {
  pointer-events: none !important;
}
.scm-board .scm-legend {
  pointer-events: none;
  position: absolute;
  z-index: 490;
  top: 12px;
  right: 12px;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 11px;
  max-width: calc(100% - 76px);
  box-sizing: border-box;
  padding: 7px 11px;
  color: var(--sm-ink);
  border: 1px solid var(--sm-line);
  border-radius: 10px;
  background: var(--sm-glass);
  box-shadow: 0 2px 9px rgb(14 38 46 / 10%);
  backdrop-filter: blur(8px);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
}
.scm-board .scm-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.scm-board .scm-legend i {
  display: inline-block;
  width: 22px;
  height: 0;
  border-top: 3px solid var(--sm-rail);
  border-radius: 3px;
}
.scm-board .scm-legend .scm-sea-line {
  border-top-color: var(--sm-ferry);
  border-top-style: dashed;
}
.scm-board .scm-empty {
  position: absolute;
  z-index: 490;
  left: 50%;
  bottom: 35px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  max-width: calc(100% - 28px);
  width: max-content;
  padding: 9px 12px;
  background: var(--sm-glass);
  border: 1px solid var(--sm-line);
  border-radius: 11px;
  color: var(--sm-ink);
  font-size: 12px;
  line-height: 1.5;
  box-sizing: border-box;
  box-shadow: 0 3px 15px rgb(18 38 47 / 13%);
}
.scm-board .scm-empty > span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.scm-board .scm-empty button {
  border: 0;
  padding: 4px;
  background: transparent;
  color: var(--sm-accent);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
}
.scm-board .scm-surface .leaflet-control-zoom {
  border: 1px solid var(--sm-line);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgb(10 32 47 / 14%);
}
.scm-board[data-card-open="true"] .leaflet-control-zoom {
  visibility: hidden;
}
.scm-board .scm-surface .leaflet-control-zoom a {
  color: var(--sm-ink);
  background: var(--sm-glass);
  border-color: var(--sm-line);
  font-family: Arial, sans-serif;
  font-size: 20px;
  font-weight: 500;
  touch-action: manipulation;
}
.scm-board .scm-surface .leaflet-control-zoom a:hover {
  background: var(--sm-soft);
  color: var(--sm-accent);
}
.scm-board .scm-surface .leaflet-control-zoom a.leaflet-disabled {
  color: var(--sm-muted);
  opacity: .65;
}
.scm-board .scm-surface .leaflet-control-attribution {
  padding: 3px 6px;
  color: var(--sm-muted);
  background: var(--sm-glass);
  font-size: 11px;
  line-height: 1.35;
  border-top-left-radius: 6px;
  max-width: 100%;
  white-space: normal;
  text-align: right;
}
.scm-board:is([data-streets="offline"],[data-streets="partial"]) .leaflet-bottom.leaflet-right {
  max-width: 100%;
}
.scm-board:is([data-streets="offline"],[data-streets="partial"]) .leaflet-control-attribution {
  font-size: 10px;
  line-height: 1.25;
}
.scm-board:is([data-streets="offline"],[data-streets="partial"]) .leaflet-control-scale {
  margin-bottom: 25px;
}
.scm-board[data-streets="partial"] .leaflet-control-scale {
  margin-bottom: 42px;
}
.scm-board .scm-surface .leaflet-control-attribution a {
  color: var(--sm-accent);
}
.scm-board .scm-surface .leaflet-control-scale-line {
  color: var(--sm-ink);
  border-color: var(--sm-muted);
  text-shadow: none;
  background: var(--sm-glass);
  font-size: 10px;
}
.scm-board .scm-surface .scm-popup .leaflet-popup-content-wrapper {
  overflow: hidden;
  color: var(--sm-ink);
  background: var(--sm-paper);
  border: 1px solid var(--sm-line);
  border-radius: 16px;
  box-shadow: 0 10px 30px rgb(11 32 48 / 23%);
}
.scm-board .scm-surface .scm-popup .leaflet-popup-tip {
  background: var(--sm-paper);
}
.scm-board .scm-surface .scm-popup .leaflet-popup-content {
  margin: 14px;
  width: var(--scm-card-width) !important;
  max-width: var(--scm-card-width);
  line-height: 1.5;
  color: var(--sm-ink);
  font: inherit;
}
.scm-board .scm-surface .scm-popup a.leaflet-popup-close-button {
  top: 7px;
  right: 7px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 50%;
  color: var(--sm-muted);
  background: var(--sm-surface);
  font-size: 20px;
  line-height: 1;
  z-index: 2;
  touch-action: manipulation;
}
.scm-board .scm-surface .scm-popup a.leaflet-popup-close-button:hover {
  color: var(--sm-ink);
  background: var(--sm-soft);
}
.scm-board .scm-surface .scm-popup a.leaflet-popup-close-button:focus-visible {
  outline: 2px solid var(--sm-accent);
  outline-offset: -2px;
}
.scm-board .scm-card,
.scm-board .scm-card * {
  box-sizing: border-box;
}
.scm-board .scm-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: var(--scm-card-height);
  min-width: 0;
  width: 100%;
  overflow: hidden;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.scm-board .scm-card-scroll {
  min-height: 0;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: var(--sm-line) transparent;
  padding-right: 3px;
}
.scm-board .scm-card h3 {
  font-family: inherit;
  font-size: 17px;
  line-height: 1.35;
  font-weight: 750;
  margin: 2px 25px 2px 0;
  color: var(--sm-ink);
}
.scm-board .scm-card p {
  padding: 0;
  margin: 0;
}
.scm-board .scm-card .scm-japanese {
  font-size: 11px;
  color: var(--sm-muted);
  margin-bottom: 8px;
}
.scm-board .scm-card .scm-location {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
  padding-right: 22px;
  font-size: 11px;
  color: var(--sm-muted);
}
.scm-board .scm-card .scm-location > span {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.scm-board .scm-card .scm-category {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 650;
}
.scm-board .scm-card .scm-work-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 0 0 9px;
}
.scm-board .scm-card .scm-work-tag {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  gap: 4px;
  padding: 3px 7px;
  border: 1px solid var(--sm-line);
  border-radius: 6px;
  background: var(--sm-surface);
  color: var(--sm-ink);
  font-size: 11px;
  overflow-wrap: anywhere;
}
.scm-board .scm-card .scm-work-tag b {
  color: var(--sm-accent);
  font-weight: 750;
  white-space: nowrap;
}
.scm-board .scm-card .scm-shot {
  margin: 0 0 8px;
  color: var(--sm-ink);
}
.scm-board .scm-card .scm-shot b {
  margin-right: 6px;
  font-weight: 700;
  color: var(--sm-accent);
}
.scm-board .scm-card .scm-time {
  color: var(--sm-muted);
  margin-bottom: 9px;
}
.scm-board .scm-card .scm-warning {
  display: grid;
  min-width: 0;
  gap: 3px;
  color: var(--sm-warning);
  background: var(--sm-warning-bg);
  border: 1px solid var(--sm-warning-line);
  border-radius: 9px;
  padding: 8px 9px;
  font-size: 11px;
}
.scm-board .scm-card .scm-warning strong {
  display: inline-block;
  margin-right: 6px;
  font-weight: 750;
}
.scm-board .scm-card .scm-siblings {
  margin-top: 8px;
  padding-top: 6px;
  min-width: 0;
  border-top: 1px dashed rgba(148,163,184,.35);
}
.scm-board .scm-card .scm-siblings > strong {
  display: block;
  margin-bottom: 4px;
  font-size: 11px;
}
.scm-board .scm-card .scm-sibling-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.scm-board .scm-card .scm-sibling {
  min-width: 0;
  max-width: 100%;
  font-size: 11px;
  padding: 3px 7px;
  border-radius: 6px;
  border: 1px solid rgba(148,163,184,.45);
  background: transparent;
  color: inherit;
  cursor: pointer;
  touch-action: manipulation;
  white-space: normal;
  overflow-wrap: anywhere;
}
.scm-board .scm-card .scm-card-actions {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  flex: 0 0 auto;
  gap: 6px;
}
.scm-board .scm-card .scm-card-actions button,
.scm-board .scm-card .scm-card-actions a {
  grid-column: span 3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 4px;
  min-width: 0;
  min-height: 33px;
  margin: 0;
  padding: 6px 4px;
  border: 1px solid var(--sm-line);
  border-radius: 9px;
  font: inherit;
  font-size: 11px;
  line-height: 1.3;
  font-weight: 650;
  text-decoration: none;
  cursor: pointer;
  background: var(--sm-surface);
  color: var(--sm-ink);
  touch-action: manipulation;
  overflow-wrap: anywhere;
}
.scm-board .scm-card .scm-card-actions[data-outframe="true"] > :nth-child(n+3) {
  grid-column: span 2;
}
.scm-board .scm-surface[data-scm-narrow="true"] .scm-card-actions svg {
  display: none;
}
.scm-board .scm-card .scm-card-actions svg {
  flex: 0 0 auto;
}
.scm-board .scm-card .scm-card-actions .scm-detail {
  background: var(--sm-accent);
  color: var(--sm-accent-text);
  border-color: var(--sm-accent);
}
.scm-board .scm-card .scm-card-actions .scm-stamp {
  background: #ffefeb;
  color: #a82e35;
  border-color: #ecc8c2;
}
.scm-board[data-dark="true"] .scm-card .scm-card-actions .scm-stamp {
  background: #48282f;
  color: #ffb7b3;
  border-color: #704047;
}
.scm-board .scm-card .scm-card-actions .scm-outframe {
  background: #eef4ff;
  color: #214e8a;
  border-color: #bfd4f2;
  font-weight: 600;
}
.scm-board[data-dark="true"] .scm-card .scm-card-actions .scm-outframe {
  background: #1d3654;
  color: #b7d9ff;
  border-color: #3d6390;
}
.scm-board .scm-card .scm-card-actions button:hover:not(:disabled),
.scm-board .scm-card .scm-card-actions a:hover {
  border-color: var(--sm-accent);
}
.scm-board .scm-card .scm-card-actions button:disabled {
  cursor: default;
  opacity: .7;
}
.scm-board .scm-card button:focus-visible,
.scm-board .scm-card a:focus-visible,
.scm-board .scm-empty button:focus-visible {
  outline: 2px solid var(--sm-accent);
  outline-offset: -2px;
}
.scm-board .scm-path-glow {
  pointer-events: none;
}
.scm-board[data-dark="true"] .scm-path-traveled {
  filter: drop-shadow(0 0 2px rgb(255 204 126 / 45%));
}
.scm-board[data-dark="true"] .scm-path-traveled.scm-path-ferry {
  filter: drop-shadow(0 0 2px rgb(83 206 255 / 50%));
}
.scm-board[data-reduced="true"] .scm-marker-pulse {
  display: none;
}
.scm-board[data-reduced="true"] .scm-map-marker,
.scm-board[data-reduced="true"] .scm-map-marker > svg {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .scm-board .scm-marker-pulse {
    display: none;
  }
  .scm-board .scm-map-marker,
  .scm-board .scm-map-marker > svg {
    transition: none;
  }
}
@media (any-pointer: coarse), (max-width: 767px) {
  .scm-board .scm-surface .scm-popup a.leaflet-popup-close-button,
  .scm-board .scm-surface .scm-popup a.leaflet-popup-close-button:hover {
    box-sizing: border-box;
    top: 0;
    right: 0;
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    padding: 9px;
    background-clip: content-box;
  }
  .scm-board .scm-surface .leaflet-control-zoom a {
    box-sizing: border-box;
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    line-height: 44px;
  }
  .scm-board .scm-surface .scm-card .scm-location {
    padding-right: 30px;
  }
  .scm-board .scm-surface .scm-card h3 {
    margin-right: 30px;
  }
  .scm-board .scm-surface .scm-card .scm-card-actions button,
  .scm-board .scm-surface .scm-card .scm-card-actions a,
  .scm-board .scm-surface .scm-card .scm-sibling,
  .scm-board .scm-empty button {
    min-width: 44px;
    min-height: 44px;
    box-sizing: border-box;
  }
  .scm-board .scm-surface .scm-card .scm-card-actions button,
  .scm-board .scm-surface .scm-card .scm-card-actions a {
    white-space: normal;
  }
  .scm-board .scm-surface .scm-popup .scm-card {
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }
  .scm-board .scm-surface .scm-popup .scm-card-scroll {
    min-height: 44px;
    overscroll-behavior-y: auto;
    scroll-padding-top: 32px;
  }
  .scm-board .scm-surface[data-scm-tight="true"] .scm-popup .scm-card-scroll {
    flex: 0 0 auto;
    overflow: visible;
  }
}
@media (max-width: 480px) {
  .scm-board {
    border-radius: 13px;
  }
  .scm-board .scm-legend {
    top: 9px;
    right: 9px;
    padding: 6px 8px;
    gap: 9px;
    font-size: 10px;
  }
  .scm-board .scm-legend i {
    width: 18px;
  }
  .scm-board .scm-map-status button { min-height: 44px; }
  .scm-board .scm-surface .leaflet-control-scale {
    margin-bottom: 22px;
  }
}
@media (max-width: 360px) {
  .scm-board .scm-empty {
    gap: 6px;
    padding-inline: 8px;
  }
  .scm-board .scm-surface .scm-card .scm-card-actions {
    column-gap: 4px;
  }
  .scm-board .scm-surface .scm-card .scm-card-actions button,
  .scm-board .scm-surface .scm-card .scm-card-actions a {
    padding-inline: 3px;
    gap: 3px;
  }
}
`;

/**
 * 只有筛选字段实际改变时才向地图提交新的筛选对象。
 * 每个地图拥有独立缓存，避免不同实例之间共享可变选择结果。
 */
function createMapFilterSelector() {
  let cached: MapFilterState | undefined;

  return (state: TravelStoreState): MapFilterState => {
    const next = state.mapFilters;
    const previous = cached;

    if (previous === next) return next;

    if (previous) {
      const keys = Object.keys(next) as Array<keyof MapFilterState>;

      if (
        keys.length === Object.keys(previous).length &&
        keys.every(
          (key) =>
            Object.prototype.hasOwnProperty.call(previous, key) &&
            Object.is(previous[key], next[key]),
        )
      ) {
        return previous;
      }
    }

    cached = next;
    return next;
  };
}

/**
 * 地图只关心已收集地点集合。
 * 朱印笔记和其他附属信息变化时复用相同的集合引用。
 */
function createStampedIdsSelector() {
  let source: TravelStoreState['collectedStamps'] | undefined;
  let cached: ReadonlySet<string> = new Set<string>();

  return (state: TravelStoreState): ReadonlySet<string> => {
    const current = state.collectedStamps;

    if (current === source) return cached;

    source = current;

    const next = new Set<string>();

    for (const stamp of Object.values(current)) {
      const id = resolveCanonicalPoiId(stamp.poiId);

      if (id) next.add(id);
    }

    if (next.size === cached.size) {
      let equal = true;

      for (const id of next) {
        if (!cached.has(id)) {
          equal = false;
          break;
        }
      }

      if (equal) return cached;
    }

    cached = next;
    return cached;
  };
}

/**
 * 同一份旅行状态只运行一个时钟。
 * 所有地图共享逐帧位置，store 接收节流后的进度。
 */
function createJourneyClock(write: SetPlayback) {
  const views = new Set<FrameRenderer>();

  let order: number[] = [];
  let day = 0;
  let progress = 0;
  let speed: PlaybackState['speed'] = 1;
  let playing = false;
  let reportedDay = 0;
  let reportedProgress = 0;
  let frameId: number | null = null;
  let previousTime: number | null = null;
  let lastReport = -Infinity;

  function renderAll(): void {
    views.forEach((render) => render(day, progress, playing));
  }

  function report(): void {
    reportedDay = day;
    reportedProgress = progress;

    write({
      currentDay: day,
      progress,
      isPlaying: playing,
    });
  }

  function schedule(): void {
    if (
      playing &&
      views.size > 0 &&
      frameId === null &&
      !document.hidden
    ) {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  function stopFrame(): void {
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }

    previousTime = null;
  }

  function visibilityChanged(): void {
    stopFrame();

    if (!document.hidden) {
      schedule();
    }
  }

  function tick(now: number): void {
    frameId = null;

    if (!playing || views.size === 0 || document.hidden) {
      previousTime = null;
      return;
    }

    const elapsed =
      previousTime === null
        ? 0
        : Math.max(0, Math.min(250, now - previousTime));

    previousTime = now;

    progress += (elapsed * speed) / DAY_DURATION_MS;

    let crossedDay = false;

    while (progress >= 1 && playing) {
      const currentIndex = order.indexOf(day);
      const next =
        currentIndex >= 0 ? order[currentIndex + 1] : undefined;

      if (next === undefined) {
        progress = 1;
        playing = false;
        previousTime = null;
      } else {
        day = next;
        progress -= 1;
        crossedDay = true;
      }
    }

    renderAll();

    if (
      crossedDay ||
      !playing ||
      now - lastReport >= STORE_INTERVAL_MS
    ) {
      lastReport = now;
      report();
    }

    schedule();
  }

  return {
    subscribe(render: FrameRenderer) {
      if (views.size === 0) {
        document.addEventListener(
          'visibilitychange',
          visibilityChanged,
        );
      }

      views.add(render);
      schedule();

      return () => {
        views.delete(render);

        if (views.size === 0) {
          stopFrame();

          document.removeEventListener(
            'visibilitychange',
            visibilityChanged,
          );
        }
      };
    },

    isEmpty() {
      return views.size === 0;
    },

    renderOne(render: FrameRenderer) {
      render(day, progress, playing);
    },

    sync(sequence: number[], input: PlaybackState) {
      order = sequence;

      const requestedProgress = clampJourneyProgress(input.progress);

      const seek =
        input.currentDay !== reportedDay ||
        requestedProgress !== reportedProgress;

      const nextPlaying = input.isPlaying && order.length > 0;
      const playChanged = playing !== nextPlaying;

      const flushPause =
        playing &&
        !nextPlaying &&
        !seek &&
        progress !== reportedProgress;

      if (seek) {
        day = input.currentDay;
        progress = requestedProgress;
        reportedDay = day;
        reportedProgress = progress;
        lastReport = -Infinity;
      }

      if (seek || playChanged || input.speed !== speed) {
        previousTime = null;
      }

      speed = input.speed;
      playing = nextPlaying;

      if (!playing) stopFrame();
      if (seek || playChanged) renderAll();
      if (flushPause) report();

      schedule();
    },
  };
}

type JourneyClock = ReturnType<typeof createJourneyClock>;

const SHARED_CLOCKS = new WeakMap<SetPlayback, JourneyClock>();

function useJourneyClock(
  journey: JourneyDay[],
  season: Season,
  selectedDay: number,
  playback: PlaybackState,
  setPlayback: SetPlayback,
  setSelectedDay: SetSelectedDay,
  render: FrameRenderer,
): void {
  const clockRef = React.useRef<JourneyClock | null>(null);
  const renderRef = React.useRef<FrameRenderer>(render);
  const previousInput = React.useRef<ClockInput | null>(null);

  const sequence = React.useMemo(
    () => journey.map((stage) => stage.plan.day),
    [journey],
  );

  const validDays = React.useMemo(
    () => new Set(sequence),
    [sequence],
  );

  const hasStops = React.useMemo(
    () => journey.some((stage) => stage.stops.length > 0),
    [journey],
  );

  React.useLayoutEffect(() => {
    renderRef.current = render;
  }, [render]);

  React.useLayoutEffect(() => {
    let clock = SHARED_CLOCKS.get(setPlayback);

    if (!clock) {
      clock = createJourneyClock(setPlayback);
      SHARED_CLOCKS.set(setPlayback, clock);
    }

    const activeClock = clock;
    clockRef.current = activeClock;

    const unsubscribe = activeClock.subscribe(
      (day, progress, playing) => {
        renderRef.current(day, progress, playing);
      },
    );

    return () => {
      unsubscribe();

      if (
        activeClock.isEmpty() &&
        SHARED_CLOCKS.get(setPlayback) === activeClock
      ) {
        SHARED_CLOCKS.delete(setPlayback);
      }

      clockRef.current = null;
      previousInput.current = null;
    };
  }, [setPlayback]);

  React.useLayoutEffect(() => {
    const clock = clockRef.current;
    if (!clock) return;

    const previous = previousInput.current;

    previousInput.current = {
      season,
      selectedDay,
      currentDay: playback.currentDay,
    };

    const firstDay = sequence[0];

    if (firstDay === undefined) {
      clock.sync([], {
        ...playback,
        isPlaying: false,
        progress: 0,
      });

      if (playback.isPlaying || playback.progress !== 0) {
        setPlayback({
          isPlaying: false,
          progress: 0,
        });
      }

      return;
    }

    const seasonChanged =
      previous !== null && previous.season !== season;

    const selectedChanged =
      previous !== null && previous.selectedDay !== selectedDay;

    const playbackDayChanged =
      previous !== null &&
      previous.currentDay !== playback.currentDay;

    const selectionIsValid = validDays.has(selectedDay);
    const playbackIsValid = validDays.has(playback.currentDay);

    let targetDay = playbackIsValid
      ? playback.currentDay
      : firstDay;

    if (
      selectionIsValid &&
      (seasonChanged ||
        !playbackIsValid ||
        (previous === null && !playback.isPlaying) ||
        (selectedChanged && !playbackDayChanged))
    ) {
      targetDay = selectedDay;
    }

    const resetPosition =
      seasonChanged || targetDay !== playback.currentDay;

    const normalized: PlaybackState = {
      currentDay: targetDay,
      progress: resetPosition
        ? 0
        : clampJourneyProgress(playback.progress),
      isPlaying:
        !seasonChanged && playback.isPlaying && hasStops,
      speed: playback.speed,
    };

    clock.sync(sequence, normalized);

    if (
      normalized.currentDay !== playback.currentDay ||
      normalized.progress !== playback.progress ||
      normalized.isPlaying !== playback.isPlaying
    ) {
      setPlayback(normalized);
    }

    if (targetDay !== selectedDay) {
      setSelectedDay(targetDay);
    }
  }, [
    sequence,
    validDays,
    hasStops,
    season,
    selectedDay,
    playback,
    setPlayback,
    setSelectedDay,
  ]);
}

/**
 * 高频播放进度局限在无 DOM 的驱动组件中。
 * 地图外层仅订阅播放开关，避免每次进度上报都重新构建 JSX。
 */
const JourneyClockDriver = React.memo(function JourneyClockDriver({
  journey,
  season,
  selectedDay,
  setPlayback,
  setSelectedDay,
  render,
}: JourneyClockDriverProps) {
  const currentDay = useTravelStore(
    (state) => state.playback.currentDay,
  );

  const progress = useTravelStore(
    (state) => state.playback.progress,
  );

  const speed = useTravelStore(
    (state) => state.playback.speed,
  );

  const isPlaying = useTravelStore(
    (state) => state.playback.isPlaying,
  );

  const playback = React.useMemo<PlaybackState>(
    () => ({
      currentDay,
      progress,
      speed,
      isPlaying,
    }),
    [currentDay, progress, speed, isPlaying],
  );

  useJourneyClock(
    journey,
    season,
    selectedDay,
    playback,
    setPlayback,
    setSelectedDay,
    render,
  );

  return null;
});

function createPaths(): RoutePaths {
  return {
    train: [],
    ferry: [],
  };
}

function appendSegment(
  paths: RoutePaths,
  segment: JourneySegment,
): void {
  // The Soya bus path is computed once by getSoyaBusGeometry in buildJourney.
  paths[segment.mode].push(segment.busPath?.points ?? [
    spotCoordinates(segment.from),
    spotCoordinates(segment.to),
  ]);
}

function paintLinePair(
  group: L.LayerGroup,
  geometry: L.LatLngTuple[][],
  mode: JourneyMode,
  appearance: RouteAppearance,
  dark: boolean,
): L.Polyline[] {
  if (geometry.length === 0) return [];

  const sea = mode === 'ferry';
  const traveled = appearance === 'traveled';
  const selected = appearance === 'selected';

  let color: string;

  if (sea) {
    color = dark
      ? traveled
        ? '#8ee6ff'
        : selected
          ? '#57d0ff'
          : '#438fb7'
      : traveled
        ? '#007db8'
        : selected
          ? '#078bc4'
          : '#388cb0';
  } else {
    color = dark
      ? traveled
        ? '#ffda88'
        : selected
          ? '#ffae78'
          : '#bd977d'
      : traveled
        ? '#d84b2e'
        : selected
          ? '#c25b37'
          : '#9e725e';
  }

  const weight = traveled ? 4.3 : selected ? 4.6 : 2.3;
  const pane = traveled ? TRAIL_PANE : BASE_PANE;

  const common: L.PolylineOptions = {
    pane,
    interactive: false,
    lineCap: 'round',
    lineJoin: 'round',
    smoothFactor: 0,
  };

  const haloOptions: L.PolylineOptions = {
    ...common,
    className: 'scm-path-glow',
    color: dark
      ? sea
        ? '#24b9ff'
        : '#ffb259'
      : sea
        ? '#6ecbec'
        : '#ffbd82',
    weight: weight + (traveled || selected ? 6.5 : 4),
    opacity: traveled ? 0.29 : selected ? 0.25 : 0.12,
  };

  const lineOptions: L.PolylineOptions = {
    ...common,
    className: `scm-path-${appearance} scm-path-${mode}`,
    color,
    weight,
    opacity: traveled ? 1 : selected ? 0.97 : dark ? 0.58 : 0.64,
  };

  if (sea) {
    lineOptions.dashArray = traveled || selected ? '9 7' : '6 6';
    haloOptions.dashArray = lineOptions.dashArray;
  } else if (appearance === 'base') {
    lineOptions.dashArray = '11 4';
  }

  const halo = L.polyline(geometry, haloOptions).addTo(group);
  const line = L.polyline(geometry, lineOptions).addTo(group);

  return [halo, line];
}

function paintPaths(
  group: L.LayerGroup,
  paths: RoutePaths,
  appearance: RouteAppearance,
  dark: boolean,
): void {
  paintLinePair(group, paths.train, 'train', appearance, dark);
  paintLinePair(group, paths.ferry, 'ferry', appearance, dark);
}

function renderBaseRoutes(
  scene: MapScene,
  journey: JourneyDay[],
  selectedDay: number,
  onlyActiveDay: boolean,
  dark: boolean,
): void {
  const base = createPaths();
  const selected = createPaths();

  for (const stage of journey) {
    const active = stage.plan.day === selectedDay;

    if (!active && onlyActiveDay) continue;

    for (const segment of stage.segments) {
      appendSegment(active ? selected : base, segment);
    }
  }

  scene.baseRoutes.clearLayers();

  paintPaths(scene.baseRoutes, base, 'base', dark);
  paintPaths(scene.baseRoutes, selected, 'selected', dark);
}

function clearTravel(scene: MapScene): void {
  scene.traveledRoutes.clearLayers();
  scene.trail = null;
  scene.follow = null;

  if (scene.vehicle) {
    scene.vehicle.remove();
    scene.vehicle = null;
  }
}

function rebuildTraveledRoutes(
  scene: MapScene,
  journey: JourneyDay[],
  stageIndex: number,
  stage: JourneyDay,
  sample: JourneySample,
  dark: boolean,
  onlyActiveDay: boolean,
): void {
  scene.traveledRoutes.clearLayers();

  const completed = createPaths();
  const startIndex = onlyActiveDay ? stageIndex : 0;

  for (
    let index = startIndex;
    index <= stageIndex;
    index += 1
  ) {
    const day = journey[index];

    if (!day) continue;

    for (const segment of day.segments) {
      if (day === stage && segment === sample.segment) break;

      appendSegment(completed, segment);
    }
  }

  paintPaths(
    scene.traveledRoutes,
    completed,
    'traveled',
    dark,
  );

  const movingLines =
    sample.segment && sample.position
      ? paintLinePair(
          scene.traveledRoutes,
          [sample.traveledPath ?? [spotCoordinates(sample.segment.from), sample.position]],
          sample.mode,
          'traveled',
          dark,
        )
      : [];

  scene.trail = {
    journey,
    stage,
    segment: sample.segment,
    mode: sample.mode,
    dark,
    onlyActiveDay,
    movingLines,
  };

  if (!sample.position) return;

  const icon = createVehicleDivIcon(
    sample.mode,
    sample.bearingDeg,
    dark,
  );

  if (scene.vehicle) {
    scene.vehicle.setIcon(icon);
    scene.vehicle.setLatLng(sample.position);
  } else {
    scene.vehicle = L.marker(sample.position, {
      icon,
      pane: VEHICLE_PANE,
      keyboard: false,
      interactive: false,
      zIndexOffset: 3000,
      title: sample.segment?.busPath ? '宗谷巴士' : sample.mode === 'ferry' ? '跨海渡轮' : '铁道列车',
    }).addTo(scene.map);
  }
}

function sceneHasSize(scene: MapScene): boolean {
  const container = scene.map.getContainer();

  return container.clientWidth > 0 && container.clientHeight > 0;
}

function placeCamera(
  scene: MapScene,
  target: CameraTarget,
  animate: boolean,
): void {
  if (!sceneHasSize(scene)) {
    scene.pendingCamera = target;
    return;
  }

  scene.pendingCamera = null;

  const map = scene.map;

  map.stop();

  if ('center' in target) {
    if (animate) {
      map.flyTo(target.center, target.zoom, {
        duration: 0.72,
        easeLinearity: 0.28,
      });
    } else {
      map.setView(target.center, target.zoom, {
        animate: false,
      });
    }

    return;
  }

  const size = map.getSize();

  const horizontal = Math.min(55, Math.max(30, Math.round(size.x * 0.1)));

  const options: L.FitBoundsOptions = {
    // Reserve room above the pin tip for the icon and floating controls.
    paddingTopLeft: [78, Math.min(108, Math.round(size.y * 0.42))],
    paddingBottomRight: [horizontal, Math.min(66, Math.round(size.y * 0.26))],
    maxZoom: target.maxZoom,
    animate,
    duration: 0.72,
  };

  if (animate) {
    map.flyToBounds(target.bounds, options);
  } else {
    map.fitBounds(target.bounds, options);
  }
}

function pointsCamera(
  spots: readonly Spot[],
  maxZoom = 14,
): CameraTarget {
  const positions = spots
    .filter(hasValidCoordinates)
    .map((spot) => spotCoordinates(spot));

  if (positions.length === 0) {
    return {
      bounds: L.latLngBounds(JAPAN_BOUNDS),
      maxZoom: 6,
    };
  }

  const bounds = L.latLngBounds(positions);

  if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
    const center = bounds.getCenter();

    return {
      center: [center.lat, center.lng],
      zoom: maxZoom,
    };
  }

  return { bounds, maxZoom };
}

function regionCamera(
  region: RegionSelection,
  visibleSpots: readonly Spot[],
): CameraTarget {
  if (region === 'all') {
    return pointsCamera(visibleSpots, 13);
  }

  const meta = REGION_META[region];

  return {
    center: [meta.center[0], meta.center[1]],
    zoom: meta.zoom,
  };
}

function followVehicle(
  scene: MapScene,
  stage: JourneyDay,
  sample: JourneySample,
  progress: number,
  reducedMotion: boolean,
): void {
  if (!sample.position || !sceneHasSize(scene)) return;

  const map = scene.map;
  const position = L.latLng(sample.position);
  const now = window.performance.now();
  const before = scene.follow;

  const changed =
    !before ||
    before.stage !== stage ||
    before.segment !== sample.segment ||
    before.reduced !== reducedMotion;

  if (changed) {
    const size = map.getSize();

    const bounds = sample.segment
      ? L.latLngBounds(sample.segment.busPath?.points ?? [
          spotCoordinates(sample.segment.from),
          spotCoordinates(sample.segment.to),
        ])
      : L.latLngBounds([sample.position]);

    const padding = L.point(
      Math.min(105, Math.max(20, size.x * 0.24)),
      Math.min(120, Math.max(20, size.y * 0.26)),
    );

    const fittedZoom = map.getBoundsZoom(bounds, false, padding);

    const desiredZoom = Math.max(
      4,
      Math.min(14, fittedZoom + (reducedMotion ? 0 : 1)),
    );

    scene.follow = {
      stage,
      segment: sample.segment,
      nextPanAt: now,
      reduced: reducedMotion,
    };

    if (reducedMotion) {
      map.stop();

      map.setView(bounds.getCenter(), desiredZoom, {
        animate: false,
      });

      return;
    }

    const outside = !map.getBounds().contains(position);
    const zoomDistance = Math.abs(map.getZoom() - desiredZoom);

    if (!before || outside || zoomDistance >= 2) {
      const lookAhead = sampleJourney(
        stage,
        Math.min(
          sample.segment?.end ?? 1,
          progress + 0.035,
        ),
      );

      map.stop();

      map.flyTo(lookAhead.position ?? sample.position, desiredZoom, {
        duration: 0.48,
        easeLinearity: 0.3,
      });

      scene.follow.nextPanAt = now + 485;

      return;
    }
  }

  const follow = scene.follow;

  if (!follow || reducedMotion || now < follow.nextPanAt) {
    return;
  }

  const size = map.getSize();
  const pixel = map.latLngToContainerPoint(position);
  const dx = Math.abs(pixel.x - size.x / 2);
  const dy = Math.abs(pixel.y - size.y / 2);

  if (dx < size.x * 0.13 && dy < size.y * 0.13) return;

  const lookAhead = sampleJourney(
    stage,
    Math.min(
      sample.segment?.end ?? 1,
      progress + 0.025,
    ),
  );

  map.panTo(lookAhead.position ?? sample.position, {
    animate: true,
    duration: 0.18,
    easeLinearity: 0.45,
    noMoveStart: true,
  });

  follow.nextPanAt = now + 185;
}

function renderTravelFrame(
  scene: MapScene,
  journey: JourneyDay[],
  stageIndices: ReadonlyMap<number, number>,
  day: number,
  progress: number,
  playing: boolean,
  dark: boolean,
  reducedMotion: boolean,
  onlyActiveDay: boolean,
): void {
  const wasPlaying = scene.playing;

  scene.playing = playing;

  if (playing && !wasPlaying) {
    scene.map.closePopup();
    scene.map.stop();
    scene.pendingCamera = null;
    scene.follow = null;
  }

  if (!playing && wasPlaying) {
    scene.map.stop();
    scene.follow = null;
  }

  const stageIndex = stageIndices.get(day);
  const stage =
    stageIndex === undefined ? undefined : journey[stageIndex];

  if (
    stageIndex === undefined ||
    !stage ||
    (!playing && progress === 0)
  ) {
    if (scene.vehicle || scene.trail) {
      clearTravel(scene);
    }

    return;
  }

  const sample = sampleJourney(stage, progress);

  if (!sample.position) {
    clearTravel(scene);
    return;
  }

  const cached = scene.trail;

  if (
    !cached ||
    cached.journey !== journey ||
    cached.stage !== stage ||
    cached.segment !== sample.segment ||
    cached.mode !== sample.mode ||
    cached.dark !== dark ||
    cached.onlyActiveDay !== onlyActiveDay
  ) {
    rebuildTraveledRoutes(
      scene,
      journey,
      stageIndex,
      stage,
      sample,
      dark,
      onlyActiveDay,
    );
  }

  if (sample.segment && scene.trail) {
    const current: L.LatLngTuple[] = sample.traveledPath ?? [
      spotCoordinates(sample.segment.from),
      sample.position,
    ];

    for (const line of scene.trail.movingLines) {
      line.setLatLngs(current);
    }
  }

  scene.vehicle?.setLatLng(sample.position);

  if (playing) {
    followVehicle(
      scene,
      stage,
      sample,
      progress,
      reducedMotion,
    );
  }
}

function googleMapsHref(spot: Spot): string {
  const coordinateNavigation =
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${spot.lat},${spot.lng}`,
    )}`;

  try {
    const url = new URL(spot.googleMapsUrl);
    const host = url.hostname.toLowerCase();

    const supported =
      /(^|\.)google\.(com|co\.jp|com\.hk|com\.tw)$/.test(host) ||
      host === 'maps.app.goo.gl' ||
      (host === 'goo.gl' && url.pathname.startsWith('/maps'));

    if (
      supported &&
      url.protocol === 'https:' &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }
  } catch {
    return coordinateNavigation;
  }

  return coordinateNavigation;
}

interface SpotCardProps {
  card: MapCard;
  activePlan: DayPlan | undefined;
  selectedDay: number;
  season: Season;
  stamped: boolean;
  coLocatedSiblings: Spot[];
  onSwitchSibling: (spotId: string) => void;
  onOpenStampModal: SeichiMapProps['onOpenStampModal'];
  onOpenOutFrameModal: SeichiMapProps['onOpenOutFrameModal'];
  onOpenDetails: SeichiMapProps['onOpenDetails'];
}

function SpotCard({
  card,
  activePlan,
  selectedDay,
  season,
  stamped,
  coLocatedSiblings,
  onSwitchSibling,
  onOpenStampModal,
  onOpenOutFrameModal,
  onOpenDetails,
}: SpotCardProps) {
  const setSelectedPoiId = useTravelStore(
    (state) => state.setSelectedPoiId,
  );

  const addSpotToDay = useTravelStore(
    (state) => state.addSpotToDay,
  );

  const collectStamp = useTravelStore(
    (state) => state.collectStamp,
  );

  const spot = card.spot;
  const style = CATEGORY_STYLE_MAP[spot.category];
  const dayLabel = String(selectedDay).padStart(2, '0');

  const alreadyAdded =
    activePlan?.spots.some(
      (item) => resolveCanonicalPoiId(item.poiId) === spot.id,
    ) ?? false;

  const works = React.useMemo(
    () => [...spot.works].sort((a, b) => a.tier - b.tier),
    [spot],
  );

  function openDetails(): void {
    card.popup.remove();
    if (onOpenDetails) onOpenDetails(spot);
    else setSelectedPoiId(spot.id);
  }

  function addToPlan(): void {
    if (!activePlan || alreadyAdded) return;

    addSpotToDay(season, selectedDay, spot.id);
  }

  function openStamp(): void {
    if (onOpenStampModal) {
      card.popup.remove();
      onOpenStampModal(spot);
      return;
    }

    if (!stamped) {
      collectStamp({
        poiId: spot.id,
        stampDesignId: spot.stampDesignId,
        collectedAt: new Date().toISOString(),
        season,
        diaryNote: '',
      });
    }
  }

  function openOutFrame(): void {
    if (!onOpenOutFrameModal) return;
    card.popup.remove();
    onOpenOutFrameModal(spot);
  }

  return (
    <article
      className="scm-card"
      aria-label={`${spot.nameZh} 地点信息`}
    >
      <div className="scm-card-scroll">
        <div className="scm-location">
          <span
            className="scm-category"
            style={{
              color: style.color,
              backgroundColor: style.bg,
            }}
          >
            <span aria-hidden="true">{style.emoji}</span>
            {style.labelZh}
          </span>

          <span>
            {spot.prefecture} · {spot.city}
          </span>

          {spot.isEasterEgg && <span>✧ 彩蛋</span>}
        </div>

        <h3>{spot.nameZh}</h3>

        <p className="scm-japanese" lang="ja">
          {spot.nameJa}
        </p>

        {works.length > 0 && (
          <div
            className="scm-work-tags"
            aria-label="关联原作与档位"
          >
            {works.map((work, index) => (
              <span
                key={`${work.workId}-${index}`}
                className="scm-work-tag"
                title={work.titleJa ?? work.titleZh}
              >
                <b>Tier {work.tier}</b>
                {work.titleZh}
              </span>
            ))}
          </div>
        )}

        {spot.animeScene && (
          <p className="scm-shot">
            <b>拍摄机位</b>
            {spot.animeScene}
          </p>
        )}

        {spot.bestTime && (
          <p className="scm-time">
            推荐时段 · {spot.bestTime}
          </p>
        )}

        <div
          className="scm-warning"
          aria-label="营业时间与出行提醒"
        >
          <p>
            <strong>营业时间</strong>
            {spot.openingHours}
          </p>

          <p>
            <strong>定休日</strong>
            {spot.closedDays}
          </p>

          {spot.nightViewMeta?.windWarning && (
            <p>
              <strong>风况</strong>
              {spot.nightViewMeta.windWarning}
            </p>
          )}

          {spot.sweetsMeta?.queueWarning && (
            <p>
              <strong>排队</strong>
              {spot.sweetsMeta.queueWarning}
            </p>
          )}

          {spot.onsenMeta?.bookingNotes && (
            <p>
              <strong>预约</strong>
              {spot.onsenMeta.bookingNotes}
            </p>
          )}

          {coLocatedSiblings.length > 0 && (
            <div className="scm-siblings">
              <strong>同址邻近取景（点击切换）</strong>

              <div className="scm-sibling-list">
                {coLocatedSiblings.map((sibling) => (
                  <button
                    key={sibling.id}
                    type="button"
                    className="scm-sibling"
                    onClick={() => onSwitchSibling(sibling.id)}
                  >
                    ↗ {sibling.nameZh}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="scm-card-actions" data-outframe={!!onOpenOutFrameModal}>
        <button
          type="button"
          className="scm-detail"
          onClick={openDetails}
        >
          查看完整详情
        </button>

        <a
          href={googleMapsHref(spot)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`使用 Google Maps 导航至${spot.nameZh}，在新标签页打开`}
        >
          Google Maps 导航
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 4h6v6M20 4 10 14M11 5H5v14h14v-6" />
          </svg>
        </a>

        <button
          type="button"
          onClick={addToPlan}
          disabled={!activePlan || alreadyAdded}
        >
          {alreadyAdded ? '已加入' : '加入'} D{dayLabel}
        </button>

        <button
          type="button"
          className="scm-stamp"
          onClick={openStamp}
          disabled={stamped && !onOpenStampModal}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 12V9a4.3 4.3 0 1 1 6 0v3l4 2v3H5v-3Z" />
            <path d="M4 20h16M8 17h8" />
          </svg>

          {stamped
            ? onOpenStampModal
              ? '查看朱印'
              : '已盖章'
            : '打卡盖章'}
        </button>

        {onOpenOutFrameModal && (
          <button
            type="button"
            className="scm-outframe"
            data-action="open-outframe-from-map"
            aria-label={`打开${spot.nameZh}的圣地巡礼贴图出框画，置顶该地点关联番剧`}
            onClick={openOutFrame}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="1.8" />
              <path d="m21 15-4.5-4.5L9 18" />
            </svg>
            贴图出框画
          </button>
        )}
      </div>
    </article>
  );
}

/**
 * Popup 宿主在首次打开时创建。
 * Marker 的事件只引用所属场景，避免保留历史筛选批次。
 */
function makeMarker(
  scene: MapScene,
  point: MarkerPoint,
  icon: L.DivIcon,
  visualKey: number,
  expanded: boolean,
): MarkerEntry {
  const { spot, displayCoords } = point;

  const marker = L.marker(displayCoords, {
    icon,
    title: `${spot.nameZh} · ${spot.nameJa}`,
    alt: spot.nameZh,
    keyboard: true,
    riseOnHover: true,
    riseOffset: 1400,
  });

  let host: HTMLDivElement | null = null;

  function getHost(): HTMLDivElement {
    if (!host) {
      host = document.createElement('div');
    }

    return host;
  }

  const popup = L.popup({
    className: 'scm-popup',
    minWidth: 100,
    maxWidth: 320,
    closeButton: true,
    autoClose: true,
    closeOnClick: true,
    closeOnEscapeKey: true,
    autoPan: true,
    autoPanPaddingTopLeft: L.point(12, 10),
    autoPanPaddingBottomRight: L.point(12, 24),
    offset: [0, 1],
  }).setContent(getHost);

  marker.bindPopup(popup);

  marker.on('popupopen', () => {
    scene.openCard({
      spot,
      popup,
      host: getHost(),
    });
  });

  marker.on('popupclose', () => {
    scene.closeCard(popup);
  });

  marker.addTo(scene.map);

  return {
    spot,
    marker,
    visualKey,
    expanded,
  };
}

function removeMarker(entry: MarkerEntry): void {
  entry.marker.closePopup();
  entry.marker.unbindPopup();
  entry.marker.remove();
  entry.marker.off();
}

function markerPositionMatches(
  entry: MarkerEntry,
  point: MarkerPoint,
): boolean {
  const current = entry.marker.getLatLng();

  return (
    current.lat === point.displayCoords[0] &&
    current.lng === point.displayCoords[1]
  );
}

function applyMarkerTask(
  scene: MapScene,
  task: MarkerTask,
): MarkerEntry {
  const { point, visualKey, expanded } = task;
  const { spot, displayCoords } = point;

  const selected = (visualKey & MARKER_SELECTED) !== 0;
  const isDaySpot = (visualKey & MARKER_ACTIVE_DAY) !== 0;
  const isStamped = (visualKey & MARKER_STAMPED) !== 0;
  const isDark = (visualKey & MARKER_DARK) !== 0;

  const current = scene.markers.get(spot.id);
  let entry: MarkerEntry;

  if (current && current.visualKey === visualKey) {
    entry = current;
  } else {
    const icon = createSpotDivIcon(spot, {
      selected,
      isDaySpot,
      isStamped,
      isDark,
    });

    if (current) {
      current.marker.setIcon(icon);
      current.visualKey = visualKey;
      entry = current;
    } else {
      entry = makeMarker(
        scene,
        point,
        icon,
        visualKey,
        expanded,
      );

      scene.markers.set(spot.id, entry);
    }

    entry.marker.setZIndexOffset(
      selected
        ? 2400
        : isDaySpot
          ? 1200
          : isStamped
            ? 500
            : spot.isEasterEgg
              ? -100
              : 0,
    );
  }

  if (current && !markerPositionMatches(entry, point)) {
    entry.marker.setLatLng(displayCoords);
  }

  entry.expanded = expanded;

  const element = entry.marker.getElement();

  if (element) {
    element.dataset.place = spot.nameZh;
    element.dataset.area = spot.prefecture;
    const accessibleName = [
      spot.nameZh,
      CATEGORY_STYLE_MAP[spot.category].labelZh,
      isDaySpot ? '当日行程' : '',
      isStamped ? '已盖章' : '',
    ]
      .filter(Boolean)
      .join('，');

    element.setAttribute('aria-label', accessibleName);
    element.setAttribute('role', 'button');
    element.setAttribute(
      'aria-expanded',
      expanded ? 'true' : 'false',
    );
  }

  return entry;
}

/**
 * 每个场景最多持有一个渐进建点任务。
 * 用户平移或缩放后，仅重新排序尚未提交的地点。
 */
function startMarkerWork(
  scene: MapScene,
  pending: Map<string, MarkerTask>,
): () => void {
  let frame: number | null = null;
  let cancelled = false;
  let viewportDirty = false;
  let queue: MarkerTask[] = [];
  let cursor = 0;

  function isCurrent(): boolean {
    return !cancelled && scene.markerWork === work;
  }

  function viewportChanged(): void {
    viewportDirty = true;
  }

  function orderPending(): number {
    const bounds = sceneHasSize(scene)
      ? scene.map.getBounds()
      : null;

    const inside: MarkerTask[] = [];
    const outside: MarkerTask[] = [];

    for (const task of pending.values()) {
      if (bounds?.contains(task.point.displayCoords)) {
        inside.push(task);
      } else {
        outside.push(task);
      }
    }

    const visibleCount = inside.length;

    queue = inside.concat(outside);
    cursor = 0;
    viewportDirty = false;

    return visibleCount;
  }

  function dispose(): void {
    if (cancelled) return;

    cancelled = true;

    if (frame !== null) {
      window.cancelAnimationFrame(frame);
      frame = null;
    }

    scene.map.off('moveend zoomend', viewportChanged);

    pending.clear();
    queue.length = 0;
    cursor = 0;

    if (scene.markerWork === work) {
      scene.markerWork = null;
    }
  }

  function ensure(id: string): MarkerEntry | undefined {
    if (!isCurrent()) {
      return scene.markers.get(id);
    }

    const task = pending.get(id);

    if (!task) {
      return scene.markers.get(id);
    }

    pending.delete(id);

    const entry = applyMarkerTask(scene, task);

    if (pending.size === 0) {
      dispose();
    }

    return entry;
  }

  /**
   * 数量和时间双重预算。
   * 单次 Leaflet 创建操作完成后检查剩余帧时间。
   */
  function consume(end: number): void {
    const started = window.performance.now();
    let count = 0;

    while (
      isCurrent() &&
      cursor < end &&
      count < MARKER_BATCH_SIZE
    ) {
      const task = queue[cursor];

      cursor += 1;

      if (!task) continue;

      const id = task.point.spot.id;

      if (!pending.delete(id)) continue;

      applyMarkerTask(scene, task);
      count += 1;

      if (
        window.performance.now() - started >=
        MARKER_BATCH_BUDGET_MS
      ) {
        break;
      }
    }
  }

  function schedule(): void {
    if (!isCurrent()) return;

    if (pending.size === 0) {
      dispose();
      return;
    }

    if (frame === null) {
      frame = window.requestAnimationFrame(runFrame);
    }
  }

  function runFrame(): void {
    frame = null;

    if (!isCurrent()) return;

    if (viewportDirty || cursor >= queue.length) {
      orderPending();
    }

    consume(queue.length);
    schedule();
  }

  const work: MarkerWork = {
    ensure,
    dispose,
  };

  scene.markerWork = work;

  scene.map.on('moveend zoomend', viewportChanged);

  // 首次提交只处理当前视口，屏外地点从下一帧开始。
  // 全国视图同时包含大量地点时，保留帧预算并继续优先处理视口内地点。
  const visibleCount = orderPending();

  if (visibleCount > 0) {
    consume(visibleCount);
  }

  schedule();

  return dispose;
}

function synchronizeMarkers(
  scene: MapScene,
  points: ReadonlyMap<string, MarkerPoint>,
  activeIds: ReadonlySet<string>,
  stampedIds: ReadonlySet<string>,
  selectedPoiId: string | null,
  openPoiId: string | null,
  dark: boolean,
): (() => void) | undefined {
  scene.markerWork?.dispose();

  scene.markers.forEach((entry, id) => {
    const point = points.get(id);

    if (!point || point.spot !== entry.spot) {
      removeMarker(entry);
      scene.markers.delete(id);
    }
  });

  const focusedId = openPoiId ?? selectedPoiId;

  const selectedTasks: MarkerTask[] = [];
  const activeTasks: MarkerTask[] = [];
  const pending = new Map<string, MarkerTask>();

  for (const [id, point] of points) {
    const selected = id === focusedId;
    const isDaySpot = activeIds.has(id);
    const isStamped = stampedIds.has(id);
    const expanded = id === openPoiId;

    const visualKey =
      (selected ? MARKER_SELECTED : 0) |
      (isDaySpot ? MARKER_ACTIVE_DAY : 0) |
      (isStamped ? MARKER_STAMPED : 0) |
      (dark ? MARKER_DARK : 0);

    const existing = scene.markers.get(id);

    if (
      existing &&
      existing.visualKey === visualKey &&
      existing.expanded === expanded &&
      markerPositionMatches(existing, point)
    ) {
      continue;
    }

    const task: MarkerTask = {
      point,
      visualKey,
      expanded,
    };

    if (
      selected ||
      expanded ||
      id === selectedPoiId ||
      existing?.expanded
    ) {
      selectedTasks.push(task);
    } else if (isDaySpot) {
      activeTasks.push(task);
    } else {
      pending.set(id, task);
    }
  }

  const total =
    selectedTasks.length + activeTasks.length + pending.size;

  for (const task of selectedTasks) {
    applyMarkerTask(scene, task);
  }

  for (const task of activeTasks) {
    applyMarkerTask(scene, task);
  }

  if (pending.size === 0) {
    return undefined;
  }

  if (total <= MARKER_SYNC_LIMIT) {
    for (const task of pending.values()) {
      applyMarkerTask(scene, task);
    }

    return undefined;
  }

  return startMarkerWork(scene, pending);
}

function updatePopupMeasurements(
  container: HTMLDivElement,
  width = container.clientWidth,
  height = container.clientHeight,
): void {
  if (width <= 0 || height <= 0) return;

  const cardWidth = Math.max(
    116,
    Math.min(296, width - 62),
  );

  const cardHeight = Math.max(
    104,
    Math.min(335, height - 88),
  );

  container.style.setProperty(
    '--scm-card-width',
    `${cardWidth}px`,
  );

  container.style.setProperty(
    '--scm-card-height',
    `${cardHeight}px`,
  );

  container.dataset.scmTight =
    cardHeight < 156 || cardWidth < 198 ? 'true' : 'false';
  container.dataset.scmNarrow = cardWidth < 270 ? 'true' : 'false';
}

const SeichiMapContents = React.memo(function SeichiMapContents({
  className = '',
  heightClass = '',
  onOpenStampModal,
  onOpenOutFrameModal,
  onOpenDetails,
  homeScope,
  homeRequest,
  compact = false,
}: SeichiMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<MapScene | null>(null);
  const cameraRef = React.useRef<CameraState | null>(null);

  const [card, setCard] = React.useState<MapCard | null>(null);
  const [zoom, setZoom] = React.useState(5);
  const [streetStatus, setStreetStatus] = React.useState<StreetStatus>('loading');
  const streetsRef = React.useRef<ReturnType<typeof mountStreetMap> | null>(null);
  const homeCamera = React.useRef<{
    scene: MapScene;
    scope: HomeMapScope;
    day: number;
    season: Season;
    request: SeichiMapProps['homeRequest'];
  } | null>(null);

  const [cameraRequest, setCameraRequest] = React.useState<{
    region: RegionSelection;
  } | null>(null);

  const selectStampedIds = React.useMemo(
    createStampedIdsSelector,
    [],
  );

  const selectFilters = React.useMemo(
    createMapFilterSelector,
    [],
  );

  const season = useTravelStore((state) => state.season);

  const dark = useTravelStore(
    (state) => state.timeOfDay === 'night',
  );

  const reducedMotion = useTravelStore(
    (state) => state.reducedMotion,
  );

  const days = useTravelStore(
    (state) => state.itineraries[state.season],
  );

  const selectedDay = useTravelStore(
    (state) => state.selectedDay,
  );

  const selectedPoiId = useTravelStore(
    (state) => homeScope ? null : state.selectedPoiId,
  );

  const stampedIds = useTravelStore(selectStampedIds);
  const filters = useTravelStore(
    (state) => homeScope ? homeFilters[homeScope] : selectFilters(state),
  );

  const isPlaying = useTravelStore(
    (state) => !homeScope && state.playback.isPlaying,
  );

  const setPlayback = useTravelStore(
    (state) => state.setPlayback,
  );

  const setSelectedDay = useTravelStore(
    (state) => state.setSelectedDay,
  );

  const resetMapFilters = useTravelStore(
    (state) => state.resetMapFilters,
  );

  const playbackActionRef = React.useRef<SetPlayback>(setPlayback);

  React.useLayoutEffect(() => {
    playbackActionRef.current = setPlayback;
  }, [setPlayback]);

  const canonicalSelectedPoiId = React.useMemo(
    () =>
      selectedPoiId
        ? resolveCanonicalPoiId(selectedPoiId) ?? selectedPoiId
        : null,
    [selectedPoiId],
  );

  const singleDay = homeScope === 'day' ? selectedDay : null;
  const journey = React.useMemo(
    () => buildJourney(
      singleDay === null ? days : days.filter(plan => plan.day === singleDay),
      POI_MAP,
    ),
    [days, singleDay],
  );

  const stageIndices = React.useMemo(() => {
    const result = new Map<number, number>();

    journey.forEach((stage, index) => {
      if (!result.has(stage.plan.day)) {
        result.set(stage.plan.day, index);
      }
    });

    return result;
  }, [journey]);

  const activePlan = React.useMemo(
    () => days.find((plan) => plan.day === selectedDay),
    [days, selectedDay],
  );

  const activeIds = React.useMemo(() => {
    const ids = new Set<string>();

    for (const item of activePlan?.spots ?? []) {
      const id = resolveCanonicalPoiId(item.poiId);

      if (id) ids.add(id);
    }

    return ids;
  }, [activePlan]);

  const stopNumbers = React.useMemo(() => {
    const order = new Map<string, number>();
    activePlan?.spots.forEach((item, index) => {
      const id = resolveCanonicalPoiId(item.poiId);
      if (id && !order.has(id)) order.set(id, index + 1);
    });
    return order;
  }, [activePlan]);

  const visibleSpots = React.useMemo(
    () =>
      homeScope === 'all'
        ? PRIMARY_ENTITY_POIS.filter(hasValidCoordinates)
        : filterMapSpots(
            PRIMARY_ENTITY_POIS,
            days,
            season,
            selectedDay,
            filters,
          ),
    [days, season, selectedDay, filters, homeScope],
  );

  const coLocatedLayout = React.useMemo(
    () => buildCoLocatedMapLayout(visibleSpots, 35),
    [visibleSpots],
  );

  /**
   * 先对完整筛选结果计算同址偏移，再调度图层创建。
   * 同址关系、筛选数量和相机定位不依赖已完成的 Marker 数量。
   */
  const markerPoints = React.useMemo(() => {
    const points = new Map<string, MarkerPoint>();

    for (const spot of visibleSpots) {
      const layoutInfo = coLocatedLayout.get(spot.id);

      const displayCoords: L.LatLngTuple = layoutInfo
        ? [layoutInfo.displayLat, layoutInfo.displayLng]
        : spotCoordinates(spot);

      points.set(spot.id, {
        spot,
        displayCoords,
      });
    }

    return points;
  }, [visibleSpots, coLocatedLayout]);

  const openPoiId = card?.spot.id ?? null;

  // At national scale hundreds of full-size pins obscured the map. Group
  // nearby screen positions at each zoom, leaving a selected pin reachable.
  const layout = React.useMemo(() => {
    const projected = Array.from(markerPoints.values(), point => {
      const { x, y } = L.CRS.EPSG3857.latLngToPoint(L.latLng(point.displayCoords), zoom);
      const id = point.spot.id;
      const priority = id === openPoiId ? 0 : id === canonicalSelectedPoiId ? 1
        : activeIds.has(id) ? 2 : stampedIds.has(id) ? 3 : 4;
      return { x, y, value: point, priority };
    });
    projected.sort((a, b) => a.priority - b.priority);
    const singles = new Map<string, MarkerPoint>();
    const clusters: MarkerPoint[][] = [];
    let closeNeighbors: Spot[] = [];
    for (const { members } of groupMapPoints(projected)) {
      const first = members[0];
      if (members.length === 1 || first.spot.id === openPoiId) {
        singles.set(first.spot.id, first);
        if (first.spot.id === openPoiId && zoom >= 17) {
          closeNeighbors = members.slice(1).map(point => point.spot);
        }
      } else {
        clusters.push(members);
      }
    }
    const nearby = openPoiId ? coLocatedLayout.get(openPoiId)?.siblings ?? [] : [];
    const siblings = Array.from(new Map(
      [...nearby, ...closeNeighbors].map(spot => [spot.id, spot]),
    ).values());
    return { singles, clusters, siblings };
  }, [markerPoints, zoom, openPoiId, canonicalSelectedPoiId, activeIds, stampedIds, coLocatedLayout]);

  const cardStamped =
    openPoiId !== null && stampedIds.has(openPoiId);

  React.useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const map = L.map(container, {
      center: [37.4, 137.5],
      zoom: 5,
      minZoom: 3,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: false,
      keyboard: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      scrollWheelZoom: !homeScope,
      boxZoom: true,
      inertia: true,
      trackResize: false,
      fadeAnimation: true,
      markerZoomAnimation: true,
      zoomAnimation: true,
    });

    L.control
      .zoom({
        position: 'topleft',
        zoomInTitle: '放大地图',
        zoomOutTitle: '缩小地图',
      })
      .addTo(map);

    L.control
      .scale({
        position: 'bottomleft',
        metric: true,
        imperial: false,
        maxWidth: 72,
      })
      .addTo(map);

    const basePane = map.createPane(BASE_PANE);

    basePane.style.zIndex = '405';
    basePane.style.pointerEvents = 'none';

    const trailPane = map.createPane(TRAIL_PANE);

    trailPane.style.zIndex = '425';
    trailPane.style.pointerEvents = 'none';

    const vehiclePane = map.createPane(VEHICLE_PANE);

    vehiclePane.style.zIndex = '625';
    vehiclePane.style.pointerEvents = 'none';

    let disposed = false;

    const scene: MapScene = {
      map,
      baseRoutes: L.layerGroup().addTo(map),
      traveledRoutes: L.layerGroup().addTo(map),
      markers: new Map<string, MarkerEntry>(),
      markerWork: null,
      vehicle: null,
      trail: null,
      follow: null,
      pendingCamera: null,
      playing: false,

      openCard(next) {
        if (disposed || sceneRef.current !== scene) return;

        if (scene.playing) {
          playbackActionRef.current({
            isPlaying: false,
          });
        }

        setCard(next);
      },

      closeCard(popup) {
        if (disposed || sceneRef.current !== scene) return;

        setCard((current) =>
          current?.popup === popup ? null : current,
        );
      },
    };

    sceneRef.current = scene;
    const onZoom = () => setZoom(map.getZoom());
    map.on('zoomend', onZoom);
    const streets = mountStreetMap(map, setStreetStatus);
    streetsRef.current = streets;

    let resizeFrame: number | null = null;
    let previousWidth = -1;
    let previousHeight = -1;

    updatePopupMeasurements(container);

    const measure = (): void => {
      resizeFrame = null;

      if (disposed || sceneRef.current !== scene) return;

      const width = container.clientWidth;
      const height = container.clientHeight;

      const becameVisible =
        previousWidth === 0 || previousHeight === 0;

      const sizeChanged =
        width !== previousWidth ||
        height !== previousHeight;

      previousWidth = width;
      previousHeight = height;

      if (width <= 0 || height <= 0) return;

      if (sizeChanged) {
        updatePopupMeasurements(
          container,
          width,
          height,
        );

        map.invalidateSize({
          animate: false,
          pan: true,
          debounceMoveend: true,
        });
      }

      if (scene.pendingCamera && !scene.playing) {
        placeCamera(scene, scene.pendingCamera, false);
      }

      if (becameVisible && scene.playing) {
        scene.follow = null;
      }
    };

    const scheduleMeasure = (): void => {
      if (disposed || resizeFrame !== null) return;

      resizeFrame = window.requestAnimationFrame(measure);
    };

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;

    observer?.observe(container);

    window.addEventListener('resize', scheduleMeasure, {
      passive: true,
    });

    scheduleMeasure();

    const interruptPlayback = (): void => {
      if (scene.playing) {
        playbackActionRef.current({
          isPlaying: false,
        });
      }
    };

    const onWheel = (event: WheelEvent): void => {
      const target = event.target;

      if (
        target instanceof Element &&
        target.closest('.scm-popup')
      ) {
        return;
      }

      interruptPlayback();
    };

    map.on('dragstart', interruptPlayback);

    container.addEventListener('wheel', onWheel, {
      passive: true,
    });

    return () => {
      disposed = true;

      sceneRef.current = null;
      cameraRef.current = null;
      homeCamera.current = null;
      map.off('zoomend', onZoom);
      streets.dispose();
      streetsRef.current = null;

      scene.markerWork?.dispose();
      scene.markerWork = null;

      observer?.disconnect();

      window.removeEventListener('resize', scheduleMeasure);
      container.removeEventListener('wheel', onWheel);
      map.off('dragstart', interruptPlayback);

      if (resizeFrame !== null) {
        window.cancelAnimationFrame(resizeFrame);
        resizeFrame = null;
      }

      map.stop();
      map.closePopup();

      scene.markers.forEach(removeMarker);
      scene.markers.clear();

      clearTravel(scene);
      scene.baseRoutes.clearLayers();

      map.remove();

      scene.pendingCamera = null;
    };
  }, []);

  React.useLayoutEffect(() => {
    const map = sceneRef.current?.map;
    if (!map) return;
    if (homeScope) map.scrollWheelZoom.disable();
    else map.scrollWheelZoom.enable();
  }, [homeScope]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;

    if (!scene) return;

    renderBaseRoutes(
      scene,
      journey,
      selectedDay,
      filters.onlyActiveDay,
      dark,
    );
  }, [journey, selectedDay, filters.onlyActiveDay, dark]);

  const renderFrame = React.useCallback<FrameRenderer>(
    (day, progress, playing) => {
      const scene = sceneRef.current;

      if (!scene) return;

      renderTravelFrame(
        scene,
        journey,
        stageIndices,
        day,
        progress,
        playing,
        dark,
        reducedMotion,
        filters.onlyActiveDay,
      );
    },
    [
      journey,
      stageIndices,
      dark,
      reducedMotion,
      filters.onlyActiveDay,
    ],
  );

  /**
   * 子组件在布局阶段同步共享时钟。
   * 地图创建完成后在父组件补绘当前位置，支持播放中的地图重新挂载。
   */
  React.useLayoutEffect(() => {
    if (!sceneRef.current) return;
    if (homeScope) {
      sceneRef.current.playing = false;
      clearTravel(sceneRef.current);
      return;
    }

    SHARED_CLOCKS.get(setPlayback)?.renderOne(renderFrame);
  }, [renderFrame, setPlayback, homeScope]);

  const flyToRegion = React.useCallback(
    (region: RegionSelection) => {
      if (sceneRef.current?.playing) {
        setPlayback({
          isPlaying: false,
        });
      }

      setCameraRequest({ region });
    },
    [setPlayback],
  );

  const jumpToDay = React.useCallback(
    (day: number) => {
      setSelectedDay(day);

      const scene = sceneRef.current;

      if (!scene || scene.playing) return;

      const index = stageIndices.get(day);
      const stage =
        index === undefined ? undefined : journey[index];

      if (!stage) return;

      scene.map.closePopup();

      if (stage.stops.length > 0) {
        placeCamera(
          scene,
          pointsCamera(stage.stops, 14),
          !reducedMotion,
        );
      } else {
        placeCamera(
          scene,
          regionCamera(stage.plan.region, []),
          !reducedMotion,
        );
      }
    },
    [journey, stageIndices, reducedMotion, setSelectedDay],
  );

  /**
   * 相机先确定目标区域，随后按实际视口安排 Marker 批次。
   * 尚未创建图标的选中地点也可以正常定位。
   */
  React.useLayoutEffect(() => {
    const scene = sceneRef.current;

    if (!scene) return;

    if (homeScope) {
      cameraRef.current = null;
      return;
    }
    const before = cameraRef.current;
    const initial = before === null || before.scene !== scene;

    const current: CameraState = {
      scene,
      season,
      selectedDay,
      selectedPoiId,
      filters,
      request: cameraRequest,
    };

    cameraRef.current = current;

    if (isPlaying || scene.playing) return;

    const animate = !initial && !reducedMotion;

    const requested =
      cameraRequest !== null &&
      cameraRequest !== before?.request;

    const regionChanged =
      before?.filters.region !== filters.region;

    const dayChanged =
      before?.selectedDay !== selectedDay;

    const seasonChanged =
      before?.season !== season;

    const filterChanged =
      before?.filters !== filters;

    const poiChanged =
      before?.selectedPoiId !== selectedPoiId;

    if (requested && cameraRequest) {
      scene.map.closePopup();

      placeCamera(
        scene,
        regionCamera(cameraRequest.region, visibleSpots),
        animate,
      );

      return;
    }

    if (canonicalSelectedPoiId && (initial || poiChanged)) {
      const point = markerPoints.get(canonicalSelectedPoiId);

      if (point && hasValidCoordinates(point.spot)) {
        placeCamera(
          scene,
          {
            center: spotCoordinates(point.spot),
            zoom: Math.min(
              17,
              Math.max(14, scene.map.getZoom()),
            ),
          },
          animate,
        );

        return;
      }
    }

    if (
      filters.onlyActiveDay &&
      (initial || dayChanged || seasonChanged || filterChanged)
    ) {
      if (visibleSpots.length > 0) {
        placeCamera(
          scene,
          pointsCamera(visibleSpots, 14),
          animate,
        );
      } else if (activePlan) {
        placeCamera(
          scene,
          regionCamera(
            filters.region === 'all'
              ? activePlan.region
              : filters.region,
            visibleSpots,
          ),
          animate,
        );
      }

      return;
    }

    if (initial || seasonChanged || regionChanged) {
      placeCamera(
        scene,
        regionCamera(filters.region, visibleSpots),
        animate,
      );

      return;
    }

    if (dayChanged) {
      const index = stageIndices.get(selectedDay);

      const activeStops =
        index === undefined
          ? []
          : journey[index]?.stops ?? [];

      if (activeStops.length > 0) {
        placeCamera(
          scene,
          pointsCamera(activeStops, 14),
          animate,
        );
      } else if (activePlan) {
        placeCamera(
          scene,
          regionCamera(activePlan.region, []),
          animate,
        );
      }

      return;
    }

    if (filterChanged && visibleSpots.length > 0) {
      placeCamera(
        scene,
        pointsCamera(visibleSpots, 13),
        animate,
      );
    }
  }, [
    season,
    selectedDay,
    selectedPoiId,
    canonicalSelectedPoiId,
    filters,
    cameraRequest,
    visibleSpots,
    markerPoints,
    activePlan,
    journey,
    stageIndices,
    reducedMotion,
    isPlaying,
    homeScope,
  ]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;

    if (!scene) return;

    return synchronizeMarkers(
      scene,
      layout.singles,
      activeIds,
      stampedIds,
      canonicalSelectedPoiId,
      openPoiId,
      dark,
    );
  }, [
    layout.singles,
    activeIds,
    stampedIds,
    canonicalSelectedPoiId,
    openPoiId,
    dark,
  ]);

  // A requested spot can be inside a cluster, outside the old scope, or still
  // awaiting its first render. Materialise it synchronously before opening.
  const openPoint = React.useCallback((point: MarkerPoint) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const id = point.spot.id;
    const entry = scene.markerWork?.ensure(id) ?? scene.markers.get(id) ?? applyMarkerTask(scene, {
      point,
      visualKey: MARKER_SELECTED |
        (activeIds.has(id) ? MARKER_ACTIVE_DAY : 0) |
        (stampedIds.has(id) ? MARKER_STAMPED : 0) |
        (dark ? MARKER_DARK : 0),
      expanded: true,
    });
    entry.marker.openPopup();
  }, [activeIds, stampedIds, dark]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const { map } = scene;
    const layer = L.layerGroup().addTo(map);
    for (const members of layout.clusters) {
      const first = members[0];
      const active = members.some(({ spot }) => activeIds.has(spot.id));
      const label = `${first.spot.nameZh}附近的 ${members.length} 个地点，${zoom >= 17 ? '查看地点' : '点击放大'}`;
      const marker = L.marker(first.displayCoords, {
        title: label,
        riseOnHover: true,
        icon: L.divIcon({
          className: 'scm-group' + (active ? ' scm-group-day' : ''),
          iconSize: [42, 42],
          iconAnchor: [21, 21],
          html: `<span>${members.length}</span>`,
        }),
      }).addTo(layer);
      const element = marker.getElement();
      if (element) {
        element.setAttribute('aria-label', label);
        element.dataset.place = first.spot.nameZh;
        element.dataset.area = first.spot.prefecture;
        if (active) element.dataset.stop = 'group';
      }
      marker.on('click', () => {
        map.closePopup();
        if (scene.playing) setPlayback({ isPlaying: false });
        if (map.getZoom() >= 17) {
          openPoint(first);
          return;
        }
        const bounds = L.latLngBounds(members.map(point => point.displayCoords));
        const targetZoom = Math.min(17, Math.max(
          map.getZoom() + 1, map.getBoundsZoom(bounds, false, L.point(96, 110)),
        ));
        placeCamera(scene, {
          center: [bounds.getCenter().lat, bounds.getCenter().lng],
          zoom: targetZoom,
        }, !reducedMotion);
      });
    }
    return () => {
      layer.clearLayers();
      layer.remove();
    };
  }, [layout.clusters, activeIds, openPoint, reducedMotion, setPlayback, zoom]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    for (const { marker, spot } of scene.markers.values()) {
      const el = marker.getElement();
      if (!el) continue;
      const number = stopNumbers.get(spot.id);
      if (number && filters.onlyActiveDay) el.dataset.stop = String(number);
      else delete el.dataset.stop;
    }
    streetsRef.current?.redraw();
  }, [layout, stopNumbers, filters.onlyActiveDay, dark, streetStatus, card]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !homeScope) {
      homeCamera.current = null;
      return;
    }
    const before = homeCamera.current;
    const scopeChanged = before?.scene !== scene || before.scope !== homeScope ||
      before.day !== selectedDay || before.season !== season;
    // Identity is intentional. A repeated click sends a fresh request for
    // the same id. An unchanged request must not reopen on season/day changes.
    const requested = homeRequest && homeRequest !== before?.request;
    homeCamera.current = { scene, scope: homeScope, day: selectedDay, season, request: homeRequest };
    if (!scopeChanged && !requested) return;
    scene.map.closePopup();
    const id = requested && homeRequest.poiId
      ? resolveCanonicalPoiId(homeRequest.poiId)
      : null;
    const point = id ? markerPoints.get(id) : undefined;
    if (point) {
      placeCamera(scene, { center: point.displayCoords, zoom: 16 }, false);
      openPoint(point);
    } else {
      placeCamera(scene, pointsCamera(visibleSpots, homeScope === 'day' ? 15 : 6), false);
    }
  }, [homeScope, homeRequest, selectedDay, season, markerPoints, visibleSpots, openPoint]);

  React.useLayoutEffect(() => {
    const scene = sceneRef.current;

    if (!scene || !card) return;

    const update = (): void => {
      if (
        sceneRef.current === scene &&
        scene.map.hasLayer(card.popup)
      ) {
        card.popup.update();
      }
    };

    update();

    scene.map.on('resize', update);

    return () => {
      scene.map.off('resize', update);
    };
  }, [
    card,
    activePlan,
    selectedDay,
    cardStamped,
    coLocatedLayout,
    dark,
  ]);

  const switchSibling = React.useCallback(
    (siblingId: string) => {
      const point = markerPoints.get(siblingId);
      if (point) openPoint(point);
    },
    [markerPoints, openPoint],
  );

  const openHomeDetails = React.useCallback((spot: Spot) => {
    const store = useTravelStore.getState();
    store.setSelectedPoiId(spot.id);
    store.setActiveView('itinerary-studio');
  }, []);

  function resetEmptyView(): void {
    resetMapFilters();
    flyToRegion('all');
  }

  const viewportStyle: React.CSSProperties | undefined = heightClass
    ? undefined
    : {
        height: compact
          ? 'clamp(260px, 43vh, 460px)'
          : 'clamp(340px, 58vh, 760px)',
      };

  return (
    <section
      className={`scm-board ${className}`.trim()}
      data-dark={dark}
      data-streets={streetStatus}
      data-home-scope={homeScope}
      data-card-open={!!card}
      data-compact={compact}
      data-reduced={reducedMotion}
      aria-label="日本圣地巡礼交互地图"
    >
      <style>{MAP_STYLES}</style>

      {!homeScope && <JourneyClockDriver
        journey={journey}
        season={season}
        selectedDay={selectedDay}
        setPlayback={setPlayback}
        setSelectedDay={setSelectedDay}
        render={renderFrame}
      />}

      {!homeScope && <FilterPanel
        compact={compact}
        visibleCount={visibleSpots.length}
        onFlyToRegion={flyToRegion}
      />}

      <div
        className={`scm-stage ${heightClass}`.trim()}
        style={viewportStyle}
      >
        <div
          ref={containerRef}
          className="scm-surface"
          role="region"
          aria-label={`${season === 'winter' ? '冬季' : '夏季'}${
            dark ? '夜间' : '日间'
          }地图，当前显示 ${visibleSpots.length} 个地点`}
        />

        {!card && streetStatus !== 'offline' && streetStatus !== 'partial' && (
          <div className="scm-legend" aria-label="轨迹图例">
            <span>
              <i aria-hidden="true" />
              {journey.some(day => day.segments.some(segment => !!segment.busPath)) ? '陆路' : '铁道'}
            </span>

            <span>
              <i className="scm-sea-line" aria-hidden="true" />
              跨海渡轮
            </span>
          </div>
        )}

        {(streetStatus === 'offline' || streetStatus === 'partial') && !card && (
          <div className="scm-map-status" role="status">
            <span>{streetStatus === 'offline' ? '↑ 北 · 线路简图' : '↑ 北 · 局部简图'}</span>
            <button type="button" onClick={() => streetsRef.current?.retry()}>
              重试街道图
            </button>
          </div>
        )}

        {visibleSpots.length === 0 && !card && (
          <div className="scm-empty" role="status">
            <span>{homeScope ? '当天还没安排行程' : '当前筛选条件下没有地点'}</span>

            {!homeScope && <button
              type="button"
              onClick={resetEmptyView}
            >
              重置筛选
            </button>}
          </div>
        )}
      </div>

      {!homeScope && <PlaybackPanel
        days={days}
        poiMap={POI_MAP}
        onJumpToDay={jumpToDay}
      />}

      {card &&
        createPortal(
          <SpotCard
            card={card}
            activePlan={activePlan}
            selectedDay={selectedDay}
            season={season}
            stamped={cardStamped}
            coLocatedSiblings={layout.siblings}
            onSwitchSibling={switchSibling}
            onOpenDetails={onOpenDetails ?? (homeScope ? openHomeDetails : undefined)}
            onOpenStampModal={onOpenStampModal}
            onOpenOutFrameModal={onOpenOutFrameModal}
          />,
          card.host,
        )}
    </section>
  );
});

export function SeichiMap(props: SeichiMapProps) {
  return <SeichiMapContents {...props} />;
}
