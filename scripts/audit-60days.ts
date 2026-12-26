import { ALL_POIS, POI_MAP } from '../src/data/pois/index';
import { SHARE_POI_REGISTRY } from '../src/data/poi-share-registry';
import { WINTER_DAYS } from '../src/data/winter/index';
import { SUMMER_DAYS } from '../src/data/summer/index';
import { WINTER_LOGISTICS } from '../src/data/winter/logistics';
import { SUMMER_LOGISTICS } from '../src/data/summer/logistics';

const regSet = new Set(SHARE_POI_REGISTRY);
const missingPoi: string[] = [];
const missingReg: string[] = [];

for (const [s, days, logi] of [
  ['winter', WINTER_DAYS, WINTER_LOGISTICS],
  ['summer', SUMMER_DAYS, SUMMER_LOGISTICS],
] as const) {
  let hotelNights = 0;
  let onsenNights = 0;
  let totalEst = 0;
  let totalDailyHotel = 0;
  let totalOnsenHotel = 0;
  let totalTrans = 0;
  let totalLuggage = 0;
  let totalFoodTickets = 0;
  const anomalies: string[] = [];

  for (const d of days) {
    const trans = d.transports.reduce((a, t) => a + t.costJpy, 0);
    const lug = d.luggageForwarding ? d.luggageForwarding.estimatedJpy : 0;
    const hotel = d.hotel.estimatedNightJpy;
    const remainder = d.estimatedDailyCostJpy - (trans + lug + hotel);

    if (d.hotel.isPrivateOnsen) {
      onsenNights++;
      totalOnsenHotel += hotel;
    } else {
      hotelNights++;
      totalDailyHotel += hotel;
    }
    totalEst += d.estimatedDailyCostJpy;
    totalTrans += trans;
    totalLuggage += lug;
    totalFoodTickets += remainder;

    if (remainder < 0 || remainder > 45000) {
      anomalies.push(`${s} D${d.day}: est=${d.estimatedDailyCostJpy}, trans=${trans}, hotel=${hotel}, lug=${lug}, rem=${remainder}`);
    }
    if (!d.hotel.isPrivateOnsen && d.day < 30 && (hotel < 12000 || hotel > 35000)) {
      anomalies.push(`${s} D${d.day} daily-hotel price=${hotel} (${d.hotel.nameZh})`);
    }
    if (d.hotel.isPrivateOnsen && (hotel < 30000 || hotel > 75000)) {
      anomalies.push(`${s} D${d.day} onsen price=${hotel} (${d.hotel.nameZh})`);
    }

    for (const sp of d.spots) {
      if (!POI_MAP[sp.poiId]) missingPoi.push(`${s} D${d.day}: ${sp.poiId}`);
      if (!regSet.has(sp.poiId)) missingReg.push(`${s} D${d.day}: ${sp.poiId}`);
    }
  }

  console.log(`=== ${s.toUpperCase()} ===`);
  console.log({
    days: days.length,
    hotelNights,
    onsenNights,
    totalEst,
    totalDailyHotel,
    totalOnsenHotel,
    totalTrans,
    totalLuggage,
    totalFoodTickets,
    logisticsTotal: logi.totalBudgetJpy,
    logisticsBreakdownSum: logi.budgetBreakdown.reduce((a, b) => a + b.amountJpy, 0),
    diffEstVsLogistics: totalEst - logi.totalBudgetJpy,
  });
  if (anomalies.length > 0) {
    console.log('ANOMALIES:', anomalies);
  }
}

console.log('ALL_POIS:', ALL_POIS.length, 'REGISTRY:', SHARE_POI_REGISTRY.length);
console.log('MISSING_IN_POI_MAP:', missingPoi);
console.log('MISSING_IN_REGISTRY:', missingReg);
