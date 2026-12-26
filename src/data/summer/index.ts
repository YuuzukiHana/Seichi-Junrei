import type { DayPlan } from '@/types/travel';
import { SUMMER_DAYS_01_05 } from './day01-05';
import { SUMMER_DAYS_06_10 } from './day06-10';
import { SUMMER_DAYS_11_15 } from './day11-15';
import { SUMMER_DAYS_16_20 } from './day16-20';
import { SUMMER_DAYS_21_25 } from './day21-25';
import { SUMMER_DAYS_26_30 } from './day26-30';
export { SUMMER_LOGISTICS } from './logistics';
export const SUMMER_DAYS: DayPlan[] = [
  ...SUMMER_DAYS_01_05,
  ...SUMMER_DAYS_06_10,
  ...SUMMER_DAYS_11_15,
  ...SUMMER_DAYS_16_20,
  ...SUMMER_DAYS_21_25,
  ...SUMMER_DAYS_26_30,
];
