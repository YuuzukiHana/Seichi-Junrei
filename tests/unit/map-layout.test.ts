import { describe, expect, it, vi } from 'vitest';
import { decodeMapLine, groupMapPoints, homeFilters, placeMapLabel, retireLegacyTiles } from '@/components/map/mapLayout';
import japanOutline from '@/components/map/japan-outline.json';
import localRail from '@/components/map/local-rail.json';
import localRoads from '@/components/map/local-roads.json';

describe('Homepage and itinerary map', () => {
  it('keeps independent unfiltered homepage scopes', () => {
    expect(homeFilters.day).toEqual({ ...homeFilters.all, onlyActiveDay: true });
    expect(homeFilters.all).toMatchObject({
      workId: null, region: 'all', categories: [], specialThemes: [],
      onlyActiveDay: false, showEasterEggs: true,
    });
  });

  it('merges close pins across cell boundaries without losing or duplicating points', () => {
    const points = [
      { x: 45, y: 45, value: 'priority' },
      { x: 46, y: 46, value: 'next cell' },
      { x: 91, y: 45, value: 'separate' },
      { x: 90, y: 44, value: 'nearer to second' },
      { x: 92, y: 93, value: 'on its own' },
    ];
    const groups = groupMapPoints(points);
    expect(groups.map(group => group.members)).toEqual([
      ['priority', 'next cell'], ['separate', 'nearer to second'], ['on its own'],
    ]);
    expect(groups[0].anchor).toBe(points[0]);
    expect(groupMapPoints([])).toEqual([]);
  });

  it('separates a dense region as zoom increases', () => {
    const points = Array.from({ length: 500 }, (_, index) => ({
      x: index % 25, y: Math.floor(index / 25), value: index,
    }));
    expect(groupMapPoints(points)).toHaveLength(1);
    const zoomed = points.map(p => ({ ...p, x: p.x * 48, y: p.y * 48 }));
    expect(groupMapPoints(zoomed)).toHaveLength(points.length);
    expect(groupMapPoints(points)[0].members).toEqual(points.map(p => p.value));
  });

  it('bundles closed local coastline rings in Leaflet latitude, longitude order', () => {
    expect(japanOutline.length).toBeGreaterThan(4);
    for (const ring of japanOutline) {
      expect(ring[0]).toEqual(ring[ring.length - 1]);
      expect(ring.every(([lat, lng]) => lat > 19 && lat < 47 && lng > 120 && lng < 155)).toBe(true);
    }
  });

  it('decodes local rail and road paths and includes the Tokyo and Wakkanai stations', () => {
    const segments = [
      ...localRail.routes.map(route => String(route[2])),
      ...Object.values(localRoads).flat(),
    ];
    expect(segments.length).toBeGreaterThan(1000);
    expect(segments.every(segment => {
      const line = decodeMapLine(segment);
      return line.length >= 2 && line.every(([lat, lng]) =>
        lat > 19 && lat < 47 && lng > 120 && lng < 155,
      );
    })).toBe(true);
    expect(localRail.stations.map(station => station[1])).toEqual(
      expect.arrayContaining(['池袋', '下北沢', '渋谷', '稚内']),
    );
  });

  it('tries another side for each label, then omits labels with no free space', () => {
    const pin = { x: 80, y: 28, width: 40, height: 40 };
    const taken = [pin, { x: 125, y: 0, width: 100, height: 80 }];
    const first = placeMapLabel(taken, pin, 52, 20, 220, 80);
    expect(first).toEqual({ x: 24, y: 38, width: 52, height: 20 });
    expect(placeMapLabel(taken, pin, 52, 20, 220, 80)).toBeNull();
    expect(taken).toHaveLength(3);
  });
});

describe('Retiring obsolete map responses', () => {
  const legacy = [
    'https://a.basemaps.cartocdn.com/rastertiles/voyager/5/28/12.png',
    'https://d.basemaps.cartocdn.com/dark_all/10/890/412@2x.png',
  ];

  function stubStorage(urls: string[], exists = true) {
    const entries = urls.map(url => ({ url }));
    const cache = { keys: async () => entries, delete: vi.fn() };
    const storage = { has: async () => exists, open: vi.fn(async () => cache), delete: vi.fn() };
    return { cache, storage, run: () => retireLegacyTiles(storage as unknown as CacheStorage) };
  }

  it('removes a dedicated legacy cache and never creates it on a new install', async () => {
    const old = stubStorage(legacy);
    await old.run();
    expect(old.storage.delete).toHaveBeenCalledWith('map-tiles-cache');
    const fresh = stubStorage([], false);
    await fresh.run();
    expect(fresh.storage.open).not.toHaveBeenCalled();
  });

  it('preserves other projects sharing the same origin and cache name', async () => {
    const mixed = stubStorage([...legacy, 'https://example.org/unrelated.png']);
    await mixed.run();
    expect(mixed.storage.delete).not.toHaveBeenCalled();
    expect(mixed.cache.delete.mock.calls.map(([request]) => request.url)).toEqual(legacy);
  });
});
