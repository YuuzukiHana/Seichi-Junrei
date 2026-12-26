import type { DayPlan } from '@/types/travel';
import { WINTER_DAYS_01_05 } from './day01-05';
import { WINTER_DAYS_06_10 } from './day06-10';
import { WINTER_DAYS_11_15 } from './day11-15';
import { WINTER_DAYS_16_20 } from './day16-20';
import { WINTER_DAYS_21_25 } from './day21-25';
import { WINTER_DAYS_26_30 } from './day26-30';

export { WINTER_LOGISTICS } from './logistics';

export const WINTER_DAYS: DayPlan[] = [
  ...WINTER_DAYS_01_05,
  ...WINTER_DAYS_06_10,
  ...WINTER_DAYS_11_15,
  ...WINTER_DAYS_16_20,
  ...WINTER_DAYS_21_25,
  ...WINTER_DAYS_26_30,
];
