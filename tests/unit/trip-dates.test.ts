import { describe, expect, it } from 'vitest';
import { WINTER_DAYS } from '../../src/data/winter';
import { POI_MAP } from '../../src/data/pois';
import { generateItineraryIcs } from '../../src/utils/ics';
import {
  dateTripDays, isTripStartDate, isTripStartDates, nextTripStartDate, railSaleDate,
  referenceTripDays, tripDateAt, tripDateLabel, tripDayNumber, tripRangeLabel, tripYearLabel,
} from '../../src/utils/tripDates';

describe('以日本当地公历日期安排行程', () => {
  it('首次打开按日本当地日选下一个冬夏出发日，出发当天仍可用', () => {
    const lastMinute = Date.parse('2031-01-22T14:59:59Z');
    expect(nextTripStartDate('winter', lastMinute)).toBe('2031-01-22');
    expect(nextTripStartDate('winter', lastMinute + 1000)).toBe('2032-01-22');
    expect(nextTripStartDate('summer', lastMinute + 1000)).toBe('2031-07-18');
  });

  it('拒绝无效日期、不完整的冬夏字段及多余的分享日期字段', () => {
    expect(isTripStartDate('2028-02-29')).toBe(true);
    for (const date of ['2029-02-29', '2028-02-30', '2030-4-01', '2031-01-01T00:00:00Z', '9999-12-03', null]) {
      expect(isTripStartDate(date)).toBe(false);
    }
    expect(isTripStartDates({ winter: '2028-02-29' })).toBe(false);
    expect(isTripStartDates({ winter: '2028-02-29', summer: '2030-06-01', fake: '2030-06-01' })).toBe(false);
  });

  it('跨年和闰日连续递增，倒推预约日也可跨年', () => {
    expect(tripDateLabel('2028-02-28', 2)).toBe('2028年2月29日（周二）');
    expect(tripDateLabel('2028-02-28', 3)).toBe('2028年3月1日（周三）');
    expect(tripDateAt('2031-12-31', 30)).toBe('2032-01-29');
    expect(tripRangeLabel('2031-12-31')).toBe('2031.12.31 – 2032.01.29');
    expect(tripYearLabel('2031-12-31')).toBe('2031–2032');
    expect(tripDateAt('2032-01-02', -1)).toBe('2031-12-31');
    expect(tripDayNumber('2031-12-31', '2032-01-02')).toBe(3);
  });

  it('JR 开售按月计算，前月无同日则为当月 1 日', () => {
    expect(railSaleDate('2028-03-29')).toEqual({ sale: '2028-02-29', adjusted: false });
    expect(railSaleDate('2029-03-29')).toEqual({ sale: '2029-03-01', adjusted: true });
    expect(railSaleDate('2031-01-01').sale).toBe('2030-12-01');
  });

  it('节庆只在同一公历日期相交，不向新一届平移', () => {
    expect(referenceTripDays('winter', '2027-01-24', [1, 3, 10])).toEqual([1, 8]);
    expect(referenceTripDays('winter', '2028-01-22', [1, 3, 10])).toEqual([]);
  });

  it('整季与单日 ICS 使用选定日期，时间和 UID 均跨年，原始模板不变', () => {
    const sample = JSON.stringify(WINTER_DAYS);
    const dated = dateTripDays(WINTER_DAYS, '2031-12-31');
    const calendar = generateItineraryIcs('winter', dated, POI_MAP);
    expect(calendar).toContain('DTSTART;TZID=Asia/Tokyo:20311231T');
    expect(calendar).toContain('DTSTART;TZID=Asia/Tokyo:20320129T');
    expect(calendar).toContain('UID:winter-20320101-hotel');
    expect(calendar).not.toContain('DTSTART;TZID=Asia/Tokyo:2027');
    expect(generateItineraryIcs('winter', dated.slice(1, 2), POI_MAP)).toContain('DTSTART;TZID=Asia/Tokyo:20320101T');
    expect(generateItineraryIcs('winter', WINTER_DAYS.slice(0, 2), POI_MAP, '2028-02-28')).toContain('DTSTART;TZID=Asia/Tokyo:20280229T');
    expect(JSON.stringify(WINTER_DAYS)).toBe(sample);
  });
});
