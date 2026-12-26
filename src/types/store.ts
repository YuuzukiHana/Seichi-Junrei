import type { CollectedStamp } from './stamps';
import type { TripStartDates } from '../utils/tripDates';
import type { TimeOfDay, TransitionKind } from './theme';
import type {
  CollectionTabId,
  DayPlan,
  HotelStay,
  RegionId,
  Season,
  SpecialThemeId,
  SpotCategory,
  ViewId,
} from './travel';

export interface MapFilterState {
  categories: SpotCategory[];
  specialThemes: SpecialThemeId[];
  showEasterEggs: boolean;
  workId: string | null;
  region: RegionId | 'all';
  onlyActiveDay: boolean;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentDay: number;
  progress: number;
  speed: 0.5 | 1 | 2;
}

export interface SharePayload {
  v: 1;
  season: Season;
  tripStartDates?: TripStartDates;
  itineraries: Record<
    Season,
    {
      day: number;
      poiIds: string[];
      hotelNameZh?: string;
      notes?: Record<string, string>;
    }[]
  >;
  stamps: CollectedStamp[];
}

export interface ShareImportBackup {
  savedAt: string;
  season: Season;
  tripStartDates?: TripStartDates;
  itineraries: Record<Season, DayPlan[]>;
  collectedStamps: Record<string, CollectedStamp>;
}

export interface PendingShareImport {
  payload: SharePayload;
  sourceUrl?: string;
  detectedAt: string;
  modifiedWinterDays: number;
  modifiedSummerDays: number;
  stampCount: number;
  noteCount: number;
  baselineMismatch?: boolean;
  baselineWarning?: string;
  encodedBaseline?: string | null;
}

export type ShareImportMeta = Pick<
  PendingShareImport,
  'baselineMismatch' | 'baselineWarning' | 'encodedBaseline'
>;

export interface TspOptimizationResult {
  originalOrder: string[];
  optimizedOrder: string[];
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savedDistanceKm: number;
  estimatedSavedMinutes: number;
}

export type SharePayloadImportStatus = 'imported' | 'pending' | 'failed';

export interface SharePayloadImportResult {
  status: SharePayloadImportStatus;
  error?: string;
}

export interface TravelStoreState {
  season: Season;
  tripStartDates: TripStartDates;
  setTripStartDate: (season: Season, startDate: string) => boolean;
  timeOfDay: TimeOfDay;
  activeView: ViewId;
  activeCollectionTab: CollectionTabId;
  activeRegionFilter: RegionId | 'all';
  selectedDay: number;
  selectedPoiId: string | null;
  reducedMotion: boolean;
  preloaderSeen: boolean;
  transitioning: TransitionKind | null;
  itineraries: Record<Season, DayPlan[]>;
  collectedStamps: Record<string, CollectedStamp>;
  past: Record<Season, DayPlan[]>[];
  future: Record<Season, DayPlan[]>[];
  mapFilters: MapFilterState;
  playback: PlaybackState;
  pendingShareImport: PendingShareImport | null;
  preImportBackup: ShareImportBackup | null;

  setSeason: (season: Season) => void;
  setTimeOfDay: (timeOfDay: TimeOfDay) => void;
  toggleTimeOfDay: () => void;
  setActiveView: (view: ViewId) => void;
  setActiveCollectionTab: (tab: CollectionTabId) => void;
  setActiveRegionFilter: (region: RegionId | 'all') => void;
  setSelectedDay: (day: number) => void;
  setSelectedPoiId: (poiId: string | null) => void;
  jumpToRegionItinerary: (region: RegionId) => void;
  toggleReducedMotion: () => void;
  markPreloaderSeen: () => void;
  clearTransition: () => void;

  reorderDaySpots: (
    season: Season,
    day: number,
    oldIndex: number,
    newIndex: number,
  ) => void;
  moveSpotAcrossDays: (
    season: Season,
    fromDay: number,
    toDay: number,
    spotIndex: number,
    targetIndex?: number,
  ) => void;
  addSpotToDay: (
    season: Season,
    day: number,
    poiId: string,
    timeSlot?: string,
  ) => void;
  removeSpotFromDay: (
    season: Season,
    day: number,
    spotIndex: number,
  ) => void;
  updateDayHotel: (
    season: Season,
    day: number,
    patch: Partial<HotelStay>,
  ) => void;
  updateSpotNote: (
    season: Season,
    day: number,
    spotIndex: number,
    customNote: string,
  ) => void;
  applyOptimizedDayOrder: (
    season: Season,
    day: number,
    orderedPoiIds: string[],
  ) => void;
  applyOptimizedMultiDayOrder: (
    season: Season,
    updates: { day: number; orderedPoiIds: string[] }[],
  ) => void;
  resetSeasonItinerary: (season: Season) => void;
  undo: () => void;
  redo: () => void;

  collectStamp: (entry: CollectedStamp) => void;
  updateStampDiary: (
    poiId: string,
    diaryNote: string,
    weatherTag?: string,
  ) => void;

  setMapFilters: (patch: Partial<MapFilterState>) => void;
  resetMapFilters: () => void;
  setPlayback: (patch: Partial<PlaybackState>) => void;

  exportStateJson: () => string;
  importStateJson: (json: string) => { ok: boolean; error?: string };
  importFromSharePayload: (payload: SharePayload) => SharePayloadImportResult;
  stageShareImport: {
    (
      code: string,
      sourceUrl?: string,
      meta?: ShareImportMeta,
    ): boolean;
    (
      payload: SharePayload,
      sourceUrl?: string,
      meta?: ShareImportMeta,
    ): boolean;
  };
  confirmPendingShareImport: () => boolean;
  dismissPendingShareImport: () => void;
  restorePreImportBackup: () => boolean;
  clearPreImportBackup: () => void;
}
