import * as React from 'react';
import { EditorialFrameCorner } from '@/assets/svg/JapanArtDecor';
import { POIS_BY_REGION } from '@/data/pois/index';
import { useTravelStore } from '@/store/useTravelStore';
import { REGION_META } from '@/types/travel';
import type { RegionId, Spot } from '@/types/travel';
import { resolveThemeVariant } from '@/types/theme';

type District = {
  id: RegionId;
  outline: string;
  ridges: string;
  pin: [number, number];
  label: [number, number, number];
  leader: string;
};

const DISTRICTS: District[] = [
  {
    id: 'hokkaido',
    outline: `
      M580 40L585 47 590 49 594 56 600 62 609 67 613 74
      623 80 628 86 636 90 641 94 649 95 654 99 660 97
      667 103 672 102 677 106 683 105 690 101 699 95
      705 89 711 87 708 95 701 108 697 117 699 125
      705 128 704 134 709 132 712 134 710 137 700 135
      698 139 706 142 717 136 728 132 724 138 715 142
      705 143 697 148 690 146 686 150 681 147 676 151
      670 149 662 151 655 155 645 160 638 167 633 175
      629 187 624 195 618 188 615 182 607 178 599 173
      590 170 579 165 569 164 559 168 551 173 546 178
      541 176 541 171 535 169 529 171 523 176 523 182
      528 187 536 189 543 196 549 199 546 203 539 201
      534 205 531 201 526 202 521 208 514 213 510 210
      507 204 509 197 506 190 505 184 500 179 499 174
      503 171 507 167 510 159 517 156 522 152 519 147
      516 141 518 134 524 135 528 139 535 141 542 139
      549 141 554 139 559 134 558 127 555 122 557 115
      563 110 565 102 566 94 569 83 570 74 568 65
      569 57 566 52 569 45 575 47Z
      M548 44L551 47 550 53 547 56 545 51Z
      M552 57Q559 53 560 60Q557 66 551 63Z
      M485 178L490 180 489 187 485 191 483 184Z
      M533 132L535 129 538 130 536 133Z
      M651 99Q658 96 662 102Q657 105 651 99Z
      M587 122Q591 119 595 122L594 127 588 128Z
      M542 160Q546 157 549 161Q547 165 543 164Z`,
    ridges: `
      M570 66Q580 78 576 94T588 115L597 111 605 122 612 130
      M587 109L593 98 599 108 603 103 612 113 619 109 626 120
      M607 132L618 143 619 154 624 166 624 181
      M615 142L609 148 606 158
      M631 109L640 117 645 113 651 120 657 116 668 126
      M679 113L674 121 679 130 672 138
      M559 147Q578 134 586 137T598 149
      M531 145L525 153 528 160 519 169 515 180 519 193
      M553 150Q562 154 563 160`,
    pin: [602, 115],
    label: [408, 83, 130],
    leader: 'M602 115H509L477 83H456',
  },
  {
    id: 'tohoku',
    outline: `
      M516 225L520 221 526 222 529 228 529 236 534 241
      539 239 540 234 544 235 546 242 550 239 550 230
      543 229 536 233 533 229 536 222 541 215 548 219
      555 217 560 215 559 224 556 229 557 239 559 249
      564 256 566 263 571 269 575 279 578 285 582 290
      580 295 585 299 580 301 582 306 578 308 581 312
      575 314 578 318 574 322 576 326 570 327 573 331
      568 334 569 339 564 338 565 344 560 345 561 350
      566 354 564 359 559 357 556 353 551 353 547 350
      543 353 540 360 541 366 544 372 543 381 544 389
      541 397 542 403 537 413
      525 410 517 417 508 417 502 411 493 412 486 409
      479 405 468 405 459 399
      468 390 466 382 477 374 479 363 486 356 480 348
      484 339 488 331 490 322 496 312 499 306 504 297
      505 291 497 289 494 284 498 281 505 282 506 274
      505 268 502 263 502 257 499 254 504 249 512 248
      516 243 519 235Z
      M531 227L528 230 526 227 529 225Z
      M551 348L554 346 556 349 553 351Z`,
    ridges: `
      M540 248L535 257 539 270 533 280 536 291 530 306 535 316
      530 325 532 340 525 353 526 366 519 378 522 393 515 406
      M547 267L555 281 560 277 567 290 562 305 566 314
      M523 295L517 301 513 314 518 322 510 330
      M511 351L504 358 505 366 494 377 502 389 494 399
      M540 359Q534 364 534 379T530 400`,
    pin: [544, 301],
    label: [681, 285, 100],
    leader: 'M544 301H613L629 285H647',
  },
  {
    id: 'kanto',
    outline: `
      M459 399L468 405 479 405 486 409 493 412 502 411
      508 417 517 417 525 410 537 413
      533 421 530 428 528 437 530 443 533 452 539 461
      541 465 537 468 529 472 522 480 517 490 512 496
      506 503 499 508 493 511 490 506 493 500 498 494
      500 487 505 482 509 475 506 471 500 470 494 466
      490 470 490 477 493 481 490 488 486 493 483 489
      484 484 479 483 475 486 469 485 463 488 460 493
      454 485 458 478 449 467 447 459 438 454 442 442
      437 433 447 427 450 416 459 411Z
      M474 503L479 505 479 511 475 514 472 509Z
      M479 524L482 526 480 531 477 530Z
      M478 540L480 544 477 546 475 542Z
      M488 558L490 561 487 564 485 561Z
      M509 447L519 445 522 450 514 453 510 451Z`,
    ridges: `
      M453 432L460 423 466 433 474 428 480 436
      M451 452L456 446 462 451 469 447
      M489 416Q480 431 493 442T509 457
      M468 460Q482 454 495 462
      M511 477L510 486 504 495`,
    pin: [493, 446],
    label: [655, 437, 104],
    leader: 'M493 446H586L595 437H618',
  },
  {
    id: 'chubu',
    outline: `
      M480 348L486 356 479 363 477 374 466 382 468 390 459 399
      459 411 450 416 447 427 437 433 442 442 438 454 447 459
      449 467 458 478 454 485 460 493
      463 500 460 508 459 516 453 522 449 519 448 512
      447 505 449 496 445 493 440 496 433 490 429 496
      425 503 422 510 414 508 405 507 395 506 384 510
      377 509 380 505 389 503 396 499 391 492 385 493
      382 499 376 504 373 499 375 492 373 486 368 489
      363 482 364 469 368 461 363 455 365 446 358 442
      354 447 348 446 343 449 333 445
      337 441 343 441 347 437 351 440 355 436 348 432
      343 428 340 420 344 413 348 405 352 397 354 389
      356 382 355 376 362 371 371 368 379 370 381 375
      376 380 374 385 369 387 367 394 374 393 379 398
      381 405 387 409 394 408 401 404 410 404 418 401
      425 397 432 389 440 386 449 379 459 376 467 369
      471 361 475 354Z
      M448 350L451 355 446 362 447 365 442 368 437 376
      433 376 436 367 434 363 440 359 443 353Z
      M368 385L371 384 372 389 368 390Z
      M425 469L430 467 432 470 429 472Z`,
    ridges: `
      M370 419L378 427 383 418 389 429 396 421 405 433 412 423
      M379 438L385 431 390 444 395 435 402 446 408 439 415 450
      M395 448L399 462 405 455 412 470 417 462 424 472
      M413 412L420 424 424 437 431 445
      M433 407L445 399 449 410
      M380 467L387 456 396 473 403 481
      M421 483L430 469 439 483M426 475L430 479 434 475
      M400 490Q413 492 421 503`,
    pin: [401, 432],
    label: [306, 322, 174],
    leader: 'M401 432L390 386 349 322H332',
  },
  {
    id: 'kansai',
    outline: `
      M333 445L343 449 348 446 354 447 358 442 365 446 363 455
      368 461 364 469 363 482 368 489
      365 497 366 503 371 508 380 511 385 517 382 523
      377 520 374 525 370 523 366 528 362 527 359 533
      357 540 353 545 351 554 346 562 340 561 336 555
      330 552 327 546 329 541 323 536 321 530 324 525
      329 521 334 516 334 511 329 510 324 512 317 510
      311 509 306 504 301 502 295 504 289 502
      292 493 288 485 292 479 287 470 291 465 290 454
      298 451 308 450 314 452 319 447 323 441 327 443
      325 451 330 452Z
      M348 460L354 461 356 469 353 477 350 480 349 486
      345 487 345 481 343 475 345 468Z
      M315 513L318 518 314 525 309 530 306 526 310 520Z
      M317 531L320 533 318 536 315 535Z`,
    ridges: `
      M299 463L310 470 319 464 329 475 337 467
      M296 480L305 476 316 487 322 483 332 491
      M336 494L342 488 348 498 354 492 360 505
      M340 514L345 506 352 520 357 513 365 520
      M334 532L342 521 348 532 354 527
      M337 543L344 535 347 549`,
    pin: [339, 488],
    label: [445, 578, 104],
    leader: 'M339 488L375 548 405 578H417',
  },
  {
    id: 'chugoku-shikoku',
    outline: `
      M290 454L291 465 287 470 292 479 288 485 292 493 289 502
      282 499 276 501 270 498 266 501 260 495 253 500
      248 498 243 502 236 499 229 504 222 502 217 506
      211 504 207 508 201 506 197 513 191 508 185 510
      180 517 178 524 174 531 168 527 165 531 160 527
      155 529 151 525 145 529 139 527 133 533 127 532
      123 527 126 519 124 514 131 510 139 508 148 509
      155 503 164 503 173 498 181 491 186 484 193 482
      202 477 211 471 218 467 222 461 220 456 227 457
      235 454 242 456 247 462 255 458 265 456 275 458
      283 454Z
      M252 512L259 510 266 511 270 508 276 513 282 513
      289 518 293 525 290 531 286 535 284 542 280 549
      278 557 277 568 272 564 267 558 259 554 251 553
      244 558 234 565 227 574 221 581 217 587 212 581
      215 576 209 574 204 569 198 570 200 563 193 560
      195 555 190 552 190 547 178 549 166 551 174 546
      186 543 193 537 199 532 204 526 211 524 216 519
      221 523 226 526 233 525 239 524 245 520Z
      M226 422L231 420 237 424 237 430 232 433 227 429Z
      M220 432L224 433 222 437 217 436Z
      M238 436L242 434 245 438 240 441Z
      M184 515L189 514 192 518 188 521 184 518Z
      M195 519L199 516 202 520 199 524 195 522Z
      M207 513L212 510 216 514 212 519 207 517Z
      M219 510L224 507 228 511 225 517 221 517Z
      M231 509L236 506 240 509 239 514 234 515Z
      M247 504L251 501 254 504 251 508Z
      M260 505L264 503 267 506 264 508Z
      M273 503L280 500 285 504 282 509 276 510 273 507Z
      M169 534L175 533 176 537 170 539Z`,
    ridges: `
      M140 515L150 512 161 516 171 509 181 512
      M176 503L188 495 197 497 205 488 218 490 226 482 238 487 247 478 259 481 269 473 280 477
      M206 533L217 532 227 539 238 533 248 540 257 529 268 537 280 530
      M209 549L222 543 230 552 237 543 248 546 257 541 268 551`,
    pin: [232, 480],
    label: [133, 379, 176],
    leader: 'M232 480L197 427 158 379H141',
  },
  {
    id: 'kyushu',
    outline: `
      M127 535L132 535 137 540 144 542 149 540 156 542
      159 547 156 553 151 554 153 558 163 558 171 564
      179 564 186 569 181 573 184 578 179 581 178 586
      173 592 170 601 165 612 164 626 168 636 170 646
      166 657 160 656 158 650 151 655 145 666 140 664
      141 655 137 648 144 637 142 631 137 629 133 635
      133 642 130 651 132 658 125 660 121 656 113 658
      108 653 112 647 108 642 111 637 109 630 114 624
      115 616 119 613 122 606 120 601 125 596 128 590
      125 583 120 580 117 576 120 570 117 565 111 563
      107 567 111 572 114 578 111 583 106 584 101 578
      97 581 95 587 90 591 87 588 84 592 82 586
      86 580 80 576 77 570 80 565 74 562 75 557
      80 551 83 545 88 548 92 552 99 547 106 545
      114 541 121 541Z
      M87 461L92 466 89 473 85 479 82 477 83 469Z
      M83 480L88 482 87 489 82 496 78 491 80 484Z
      M80 514L85 516 86 522 80 525 76 520Z
      M67 554L72 557 69 565 65 567 63 562Z
      M56 569L61 571 59 576 56 579 52 575Z
      M47 580L51 584 50 589 44 590 41 586Z
      M59 582L64 585 61 591 56 589Z
      M101 588L108 586 112 590 108 596 102 596 99 592Z
      M100 598L108 597 110 604 104 610 99 606Z
      M113 596L119 598 116 605 112 604Z
      M91 624L94 628 92 635 88 636 86 632Z
      M162 674L166 677 168 691 165 697 161 690 159 680Z
      M144 689Q153 685 155 694Q153 702 145 702Q138 696 144 689Z
      M124 676L128 674 130 679 126 682Z`,
    ridges: `
      M99 556L107 553 117 559 127 550 139 556 149 550
      M129 563L137 559 145 566 151 560 162 570
      M136 580L144 574 152 583 161 577 168 589
      M131 598L141 589 151 600 159 593
      M128 607L135 614 143 603 151 619 158 610
      M122 633L126 625 130 629M148 626L153 634 160 629`,
    pin: [139, 597],
    label: [273, 639, 104],
    leader: 'M139 597H193L235 639H247',
  },
];

const RAIL_POINTS = [
  [557, 146], [534, 201], [534, 242], [549, 292], [541, 355],
  [519, 389], [493, 464], [433, 490], [373, 485], [337, 490],
  [324, 510], [262, 494], [189, 506], [130, 536], [104, 546],
  [85, 584], [202, 526], [264, 511],
] as const;

function hasFeature(spot: Spot, feature: 'ferris-wheel' | 'private-onsen') {
  return spot.category === feature ||
    Boolean(spot.secondaryCategories?.includes(feature)) ||
    Boolean(spot.specialThemes?.includes(feature)) ||
    Boolean(feature === 'ferris-wheel' ? spot.ferrisWheelMeta : spot.onsenMeta);
}

function atlasColor(id: RegionId, winter: boolean) {
  return winter ? REGION_META[id].winterColor : REGION_META[id].summerColor;
}

function Compass() {
  return (
    <g transform="translate(103 105)" fill="none" stroke="currentColor">
      <circle r="42" strokeWidth=".75" opacity=".5" />
      <circle r="36" strokeWidth=".55" strokeDasharray="1 4" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d="M0-42V-35" transform={`rotate(${i * 22.5})`} strokeWidth={i % 4 === 0 ? 1.6 : .65} />
      ))}
      <path d="M0-33L7-4 31 0 7 5 0 33-7 5-31 0-7-4Z" strokeWidth=".85" />
      <path d="M0-33L7-4 0 0ZM0 33L-7 5 0 0ZM31 0L7 5 0 0ZM-31 0L-7-4 0 0Z" fill="currentColor" fillOpacity=".48" stroke="none" />
      <circle r="3.2" fill="currentColor" stroke="none" />
      <text y="-51" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Georgia,serif" fontSize="18">N</text>
    </g>
  );
}

function OceanSketch() {
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(633 578)" strokeWidth="1.5">
        <path d="M-50 20H47L36 31H-34ZM-38 20V12H32V20M-24 12V3H15V12M-10 3V-11H-3V3M-7-11V-21M-7-20L8-16-7-12" />
        <path d="M-29 16H-22M-16 16H-9M-3 16H4M10 16H17M23 16H28" />
        <path d="M-68 36Q-57 30-46 36T-24 36T-2 36T20 36T42 36T64 36M-46 43Q-35 37-24 43T-2 43T20 43T42 43" strokeWidth="1" />
        <path d="M-17-24Q-30-32-41-25Q-51-21-60-27" strokeWidth=".8" strokeDasharray="3 5" />
        <path d="M25-25Q32-31 39-24Q45-32 54-31M-72-9Q-66-13-60-8Q-56-15-49-14" />
      </g>
      <g transform="translate(185 225)" strokeWidth="1.35">
        <path d="M-46 10Q-35 1-24 10T-2 10T20 10T42 10M-36 19Q-25 10-14 19T8 19T30 19" />
        <path d="M-22-19Q-15-26-8-19Q-2-27 6-26M9-9Q15-15 21-9Q26-16 33-14" />
      </g>
    </g>
  );
}

export interface InteractiveJapanAtlasProps {
  onOpenOutFrameForRegion?: (regionId: RegionId, workIds: string[]) => void;
}

export function InteractiveJapanAtlas({
  onOpenOutFrameForRegion,
}: InteractiveJapanAtlasProps = {}) {
  const {
    season,
    timeOfDay,
    selectedDay,
    itineraries,
    activeRegionFilter,
    reducedMotion,
    jumpToRegionItinerary,
  } = useTravelStore();

  const days = itineraries[season];
  const [preview, setPreview] = React.useState<RegionId | null>(null);
  const currentRegion = days.find((day) => day.day === selectedDay)?.region;
  const active = preview ?? (activeRegionFilter === 'all' ? currentRegion ?? 'kanto' : activeRegionFilter);
  const winter = season === 'winter';
  const meta = REGION_META[active];
  const uid = `atlas-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const titleId = `${uid}-title`;

  const statistics = React.useMemo(() => {
    const spots = POIS_BY_REGION[active];
    const ids = new Set(spots.map((spot) => spot.id));
    const cities = new Map<string, number>();

    for (const spot of spots) {
      if (spot.city) cities.set(spot.city, (cities.get(spot.city) ?? 0) + 1);
    }

    const visits = days.filter((day) =>
      day.region === active || day.spots.some((item) => ids.has(item.poiId)),
    );

    for (const day of visits) {
      if (day.region === active && day.baseCity) {
        cities.set(day.baseCity, (cities.get(day.baseCity) ?? 0) + 3);
      }
    }

    const workCounts = new Map<string, number>();
    for (const spot of spots) {
      for (const work of spot.works) {
        workCounts.set(work.workId, (workCounts.get(work.workId) ?? 0) + 1);
      }
    }
    const regionWorkIds = [...workCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([id]) => id);

    return {
      total: spots.filter((spot) => !spot.isEasterEgg).length,
      wheels: spots.filter((spot) => hasFeature(spot, 'ferris-wheel')).length,
      onsen: spots.filter((spot) => hasFeature(spot, 'private-onsen')).length,
      visits,
      regionWorkIds,
      cities: [...cities.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
        .slice(0, 4)
        .map(([city]) => city),
    };
  }, [active, days]);

  const enterRegion = (id: RegionId) => {
    jumpToRegionItinerary(id);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>('[data-itinerary-studio]');
        const behavior: ScrollBehavior = reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth';
        if (target) target.scrollIntoView({ block: 'start', behavior });
        else window.scrollTo({ top: 0, behavior });
      });
    }
  };

  return (
    <section
      className="ja-atlas"
      data-theme={resolveThemeVariant(season, timeOfDay)}
      data-still={reducedMotion}
      aria-labelledby={titleId}
    >
      <style>{ATLAS_CSS}</style>
      <header className="ja-heading">
        <div>
          <div className="ja-kicker">ATLAS　/　02　 ·　 北緯 31° — 45°</div>
          <h2 id={titleId}>沿着列岛，选一站</h2>
        </div>
        <p>在地图上停一停，看看沿线的风景。<br />点选地名，翻到对应的旅行日。</p>
      </header>

      <div className="ja-spread">
        <div className="ja-chart">
          <EditorialFrameCorner className="ja-corner" size={46} />
          <EditorialFrameCorner className="ja-corner ja-corner-end" corner="br" size={46} />
          <svg
            viewBox="0 0 800 730"
            xmlns="http://www.w3.org/2000/svg"
            className="ja-map"
            role="group"
            aria-label="日本七大地区交互图。选择地区进入本季日程"
          >
            <defs>
              <pattern id={`${uid}-grid`} width="76" height="86" patternUnits="userSpaceOnUse" x="50" y="20">
                <path d="M76 0H0V86" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".34" />
                <path d="M38 0V86M0 43H76" fill="none" stroke="currentColor" strokeWidth=".45" strokeDasharray="2 6" opacity=".27" />
                <path d="M-3 0H3M0-3V3" stroke="currentColor" strokeWidth="1.2" />
              </pattern>
              <linearGradient id={`${uid}-wash`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fffde5" stopOpacity=".43" />
                <stop offset=".45" stopColor="#ffffff" stopOpacity=".04" />
                <stop offset="1" stopColor="#153e59" stopOpacity=".22" />
              </linearGradient>
              <filter id={`${uid}-bloom`} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="wash" />
                <feColorMatrix
                  in="wash"
                  type="matrix"
                  values="1.04 .07 .02 0 .02 .03 1.08 .04 0 .03 .04 .08 1.13 0 .04 0 0 0 .83 0"
                />
              </filter>
              <pattern id={`${uid}-grain`} width="17" height="19" patternUnits="userSpaceOnUse">
                <path d="M1 5L7 3M11 13L16 11M3 17L6 16" stroke="#fff" strokeWidth=".7" strokeOpacity=".24" />
                <circle cx="13" cy="4" r=".65" fill="#123d53" fillOpacity=".16" />
              </pattern>
              {DISTRICTS.map((district) => (
                <React.Fragment key={district.id}>
                  <path id={`${uid}-${district.id}`} d={district.outline} fillRule="evenodd" clipRule="evenodd" />
                  <clipPath id={`${uid}-clip-${district.id}`}>
                    <use href={`#${uid}-${district.id}`} />
                  </clipPath>
                </React.Fragment>
              ))}
            </defs>

            <rect x="18" y="18" width="764" height="694" fill={`url(#${uid}-grid)`} opacity=".45" />
            <g className="ja-coordinate">
              {[130, 134, 138, 142, 146].map((longitude) => (
                <text key={longitude} x={50 + (longitude - 128) * 38} y="723" textAnchor="middle">{longitude}°E</text>
              ))}
              {[32, 36, 40, 44].map((latitude) => (
                <text key={latitude} x="24" y={20 + (46 - latitude) * 43 - 5}>{latitude}°N</text>
              ))}
            </g>
            <g className="ja-drawing">
              <Compass />
              <OceanSketch />
            </g>
            <g className="ja-sea-text">
              <text x="282" y="212" textAnchor="middle">日　本　海</text>
              <text x="642" y="531" textAnchor="middle">太　平　洋</text>
            </g>
            <g className="ja-coordinate">
              <text x="606" y="36">宗谷岬</text>
              <path d="M599 32H586L580 41" fill="none" stroke="currentColor" />
              <text x="580" y="212">函館</text>
              <path d="M573 207H553L534 201" fill="none" stroke="currentColor" />
            </g>

            {DISTRICTS.map((district) => {
              const selected = district.id === active;
              const color = atlasColor(district.id, winter);
              const pathId = `#${uid}-${district.id}`;
              const [lx, ly, lw] = district.label;
              const [px, py] = district.pin;
              const region = REGION_META[district.id];

              return (
                <g
                  key={district.id}
                  className={`ja-region${selected ? ' ja-active' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${region.nameZh}，进入本季日程`}
                  onPointerEnter={() => setPreview(district.id)}
                  onMouseEnter={() => setPreview(district.id)}
                  onFocus={() => setPreview(district.id)}
                  onClick={() => enterRegion(district.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      enterRegion(district.id);
                    }
                  }}
                >
                  <title>{region.nameZh} · {region.shortDesc}</title>
                  <use href={pathId} fill="transparent" stroke="transparent" strokeWidth="7" />
                  <g className="ja-ink" pointerEvents="none">
                    {selected && (
                      <use
                        href={pathId}
                        fill={color}
                        opacity=".88"
                        filter={`url(#${uid}-bloom)`}
                        transform="translate(1 5)"
                      />
                    )}
                    <use
                      href={pathId}
                      fill={color}
                      fillOpacity={selected ? .96 : .69}
                      stroke="var(--bg-elevated)"
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                    />
                    <use href={pathId} fill={`url(#${uid}-wash)`} />
                    <use href={pathId} fill={`url(#${uid}-grain)`} />
                    <g clipPath={`url(#${uid}-clip-${district.id})`}>
                      <path d={district.ridges} fill="none" stroke="#f1fff9" strokeWidth="1.15" opacity=".62" strokeLinecap="round" strokeLinejoin="round" />
                      <path d={district.ridges} transform="translate(1.5 2.5)" fill="none" stroke="#123b50" strokeWidth=".7" opacity=".2" />
                    </g>
                    <use href={pathId} stroke={color} strokeWidth=".7" fill="none" />
                  </g>
                  <path d={district.leader} className="ja-leader" fill="none" pointerEvents="none" />
                  <circle cx={px} cy={py} r={selected ? 6 : 4} fill="var(--bg-elevated)" stroke={color} strokeWidth="2.2" pointerEvents="none" />
                  <g transform={`translate(${lx} ${ly})`}>
                    <rect x={-lw / 2 - 4} y="-29" width={lw + 8} height="58" fill="transparent" />
                    <rect className="ja-label-box" x={-lw / 2} y="-21" width={lw} height="42" rx="3" />
                    <text className="ja-label-text" textAnchor="middle" y="8" lang="ja">{region.nameJa}</text>
                  </g>
                </g>
              );
            })}

            <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path
                className="ja-rail"
                d="M580 41Q563 94 557 146Q513 163 534 201M534 242L559 256 549 292 541 355 519 389 493 464Q457 490 433 490L405 501 373 485 337 490 324 510 262 494 189 506 130 536 104 546 85 584M373 485L388 451 346 408M262 494L264 511 202 526"
              />
              <path
                className="ja-ferry"
                d="M534 201Q507 220 534 242M189 506Q180 520 202 526M104 546Q165 590 202 526M85 584Q173 664 278 611Q363 572 324 510"
              />
              {RAIL_POINTS.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="2.75" stroke="var(--accent-primary)" strokeWidth="1.1" fill="var(--bg-elevated)" />
              ))}
            </g>

            <g transform="translate(514 679)" className="ja-coordinate">
              <path d="M0 0H35" className="ja-rail" fill="none" />
              <text x="43" y="5">鉄道</text>
              <path d="M103 0H138" className="ja-ferry" fill="none" />
              <text x="146" y="5">航路</text>
            </g>
          </svg>
        </div>

        <aside className="ja-notebook">
          <div className="ja-index-header">
            <span>FIELD NOTES　/　{winter ? '冬' : '夏'}</span>
            <select
              value={active}
              aria-label="预览其他地区"
              onChange={(event) => setPreview(event.target.value as RegionId)}
            >
              {DISTRICTS.map(({ id }) => (
                <option key={id} value={id}>{REGION_META[id].nameZh}</option>
              ))}
            </select>
          </div>
          <div className="ja-card" key={active} aria-live="polite">
            <div className="ja-card-head">
              <span className="ja-number" style={{ color: atlasColor(active, winter) }}>
                {String(DISTRICTS.findIndex((district) => district.id === active) + 1).padStart(2, '0')}
              </span>
              <div>
                <span className="ja-japanese" lang="ja">{meta.nameJa} 地方</span>
                <h3>{meta.nameZh}</h3>
              </div>
            </div>
            <p className="ja-description">{meta.shortDesc}</p>
            <dl className="ja-numbers">
              {[
                ['实景圣地', statistics.total, '处'],
                ['摩天轮', statistics.wheels, '座'],
                ['私汤温泉', statistics.onsen, '处'],
                ['本季停留', statistics.visits.length, '天'],
              ].map(([label, value, unit]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}<small>{unit}</small></dd>
                </div>
              ))}
            </dl>
            <div className="ja-cities">
              <h4>沿线城市 <span>STATIONS</span></h4>
              <div>
                {statistics.cities.map((city) => <span key={city}>{city}</span>)}
              </div>
            </div>
            <div className="ja-days">
              {statistics.visits.length > 0 ? (
                <>
                  <span>本季到访日</span>
                  <div>
                    {statistics.visits.map((day) => (
                      <span key={day.day} title={day.title}>D{String(day.day).padStart(2, '0')}</span>
                    ))}
                  </div>
                </>
              ) : (
                <span>本季尚未安排此区，可从候补库编入日程。</span>
              )}
            </div>
            <p className="ja-note">按当日驻地或到访景点计，每区每天计一次。</p>
            <button type="button" className="ja-open" onClick={() => enterRegion(active)}>
              <span>前往{meta.nameZh}日程</span><span aria-hidden="true">⟶</span>
            </button>
            {onOpenOutFrameForRegion && (
              <button
                type="button"
                className="ja-open ja-open-outframe"
                data-action="open-outframe-from-atlas"
                onClick={() => onOpenOutFrameForRegion(active, statistics.regionWorkIds)}
              >
                <span>🖼️ {meta.nameZh}贴图出框画</span>
                <span aria-hidden="true">✦</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

const ATLAS_CSS = `
.ja-atlas{
  --ja-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK SC","Songti SC",SimSun,serif;
  position:relative;isolation:isolate;width:100%;max-width:100%;min-width:0;
  color:var(--ink-primary);padding:clamp(22px,4vw,58px) 0;
  container-type:inline-size;overflow-wrap:anywhere
}
.ja-atlas *{box-sizing:border-box}
.ja-heading{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:24px}
.ja-kicker,.ja-index-header,.ja-japanese,.ja-cities h4 span{
  font:500 10px/1.6 Georgia,"Yu Mincho",serif;letter-spacing:.17em;color:var(--accent-primary)
}
.ja-heading h2{font:500 clamp(25px,3.3vw,42px)/1.5 var(--ja-serif);letter-spacing:.13em;margin:7px 0 0}
.ja-heading p{font-size:13px;line-height:1.9;margin:0;color:var(--ink-secondary)}
.ja-spread{display:grid;grid-template-columns:minmax(0,1.95fr) minmax(255px,1fr);align-items:center;gap:clamp(16px,3vw,38px)}
.ja-chart{position:relative;min-width:0;max-width:100%;background:var(--hero-gradient);border:1px solid var(--border-hairline);border-radius:3px;isolation:isolate}
.ja-chart:before{content:"";position:absolute;inset:8px;border:1px solid var(--border-hairline);pointer-events:none;z-index:-1}
.ja-map{display:block;width:100%;height:auto;color:var(--accent-primary);overflow:visible}
.ja-corner{position:absolute;left:3px;top:3px;color:var(--accent-primary);opacity:.6;pointer-events:none}
.ja-corner-end{left:auto;top:auto;right:3px;bottom:3px}
.ja-coordinate{fill:currentColor;color:var(--ink-secondary);font:14px Georgia,"Yu Mincho",serif;letter-spacing:1.5px;opacity:.78}
.ja-drawing{color:var(--accent-primary);opacity:.58}
.ja-sea-text{fill:currentColor;color:var(--ink-secondary);font:17px var(--ja-serif);letter-spacing:5px;opacity:.6}
.ja-region{cursor:pointer;outline:none;touch-action:manipulation}
.ja-ink{transition:transform .35s cubic-bezier(.17,.73,.31,1)}
.ja-region.ja-active .ja-ink{transform:translateY(-6px)}
.ja-label-box{fill:var(--bg-elevated);stroke:var(--border-dashed);stroke-width:1.2;transition:fill .23s}
.ja-label-text{font:500 24px var(--ja-serif);letter-spacing:2px;fill:var(--ink-primary);pointer-events:none}
.ja-leader{stroke:var(--ink-secondary);stroke-width:1.1;opacity:.76}
.ja-active .ja-label-box{fill:var(--accent-primary);stroke:var(--accent-primary)}
.ja-active .ja-label-text{fill:var(--bg-elevated)}
.ja-active .ja-leader{stroke:var(--accent-primary);stroke-width:1.8;opacity:1}
.ja-region:focus-visible .ja-label-box{stroke:var(--accent-warm);stroke-width:4}
.ja-rail{stroke:var(--bg-elevated);stroke-width:2;stroke-dasharray:4 4;opacity:.95}
.ja-ferry{stroke:var(--accent-primary);stroke-width:1.55;stroke-dasharray:3 6;opacity:.78;animation:ja-voyage 14s linear infinite}
.ja-coordinate .ja-rail{stroke:var(--accent-primary)}
@keyframes ja-voyage{to{stroke-dashoffset:-90}}
.ja-notebook{position:relative;min-width:0;background:var(--bg-surface);border:1px solid var(--border-hairline);box-shadow:var(--shadow-ticket);padding:clamp(17px,2.6vw,31px)}
.ja-notebook:before{content:"";position:absolute;width:63px;height:16px;top:-8px;left:42%;transform:rotate(-4deg);background:var(--accent-secondary);opacity:.24}
.ja-index-header{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px dashed var(--border-dashed);padding-bottom:13px;flex-wrap:wrap}
.ja-index-header select{font:13px inherit;font-family:inherit;font-size:13px;color:var(--ink-primary);background:var(--bg-elevated);border:1px solid var(--border-hairline);border-radius:4px;padding:8px;max-width:100%;min-width:0;cursor:pointer}
.ja-card{animation:ja-note-in .3s ease-out}
@keyframes ja-note-in{from{opacity:.45;transform:translateY(4px)}to{opacity:1;transform:none}}
.ja-card-head{display:flex;align-items:center;gap:16px;margin-top:20px}
.ja-number{font:italic 52px/.96 Georgia,serif;opacity:.83}
.ja-card h3{font:500 clamp(23px,2.6vw,33px)/1.4 var(--ja-serif);letter-spacing:.12em;margin:3px 0 0}
.ja-description{font:14px/1.95 var(--ja-serif);color:var(--ink-secondary);margin:17px 0}
.ja-numbers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:0;border-block:1px solid var(--border-hairline)}
.ja-numbers>div{padding:13px 5px}
.ja-numbers>div:nth-child(even){padding-left:19px;border-left:1px solid var(--border-hairline)}
.ja-numbers>div:nth-child(n+3){border-top:1px solid var(--border-hairline)}
.ja-numbers dt{font-size:12px;letter-spacing:.09em;color:var(--ink-secondary)}
.ja-numbers dd{font:32px/1.2 Georgia,serif;color:var(--accent-primary);margin:5px 0 0;font-variant-numeric:tabular-nums}
.ja-numbers small{font:12px var(--ja-serif);margin-left:5px}
.ja-cities h4{font:500 14px var(--ja-serif);margin:19px 0 10px}
.ja-cities h4 span{margin-left:7px;font-size:9px}
.ja-cities>div,.ja-days>div{display:flex;gap:6px;flex-wrap:wrap}
.ja-cities>div span{background:var(--accent-soft);color:var(--accent-primary);font-size:12px;padding:5px 9px;border-radius:2px}
.ja-days{margin-top:16px;color:var(--ink-secondary);font-size:12px;line-height:1.7}
.ja-days>div{margin-top:7px}
.ja-days>div span{font:12px Georgia,serif;color:var(--ink-primary);padding:3px 6px;border:1px dashed var(--border-dashed)}
.ja-note{font-size:11px;color:var(--ink-secondary);line-height:1.7;margin:12px 0 16px}
.ja-open{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:49px;cursor:pointer;border:0;padding:12px 18px;background:var(--accent-primary);color:var(--bg-elevated);font:500 15px var(--ja-serif);letter-spacing:.11em;border-radius:3px;transition:box-shadow .2s,transform .2s}
.ja-open span:last-child{font-size:23px;line-height:1}
.ja-open:hover{box-shadow:var(--shadow-glow);transform:translateY(-2px)}
.ja-open-outframe{margin-top:9px;background:transparent;color:var(--accent-primary);border:1px solid var(--accent-primary);font-size:13.5px;min-height:44px}
.ja-open-outframe:hover{background:var(--accent-soft)}
.ja-atlas button:focus-visible,.ja-atlas select:focus-visible{outline:2px solid var(--accent-warm);outline-offset:4px}
@container (max-width:760px){
 .ja-spread{grid-template-columns:minmax(0,1fr);gap:21px}
 .ja-heading{align-items:start;flex-direction:column;gap:8px;margin-bottom:17px}
 .ja-heading p{font-size:12px}
 .ja-heading p br{display:none}
 .ja-notebook{padding:19px}
 .ja-numbers{grid-template-columns:repeat(4,minmax(0,1fr))}
 .ja-numbers>div,.ja-numbers>div:nth-child(even),.ja-numbers>div:nth-child(n+3){border-top:0;border-left:1px solid var(--border-hairline);padding:12px 7px}
 .ja-numbers>div:first-child{border-left:0}
 .ja-numbers dd{font-size:25px}
 .ja-numbers dt{font-size:11px;letter-spacing:0}
 .ja-numbers small{font-size:10px;margin-left:2px}
 .ja-card-head{margin-top:15px}
 .ja-description{margin:13px 0}
 .ja-label-text{font-size:26px;letter-spacing:1px}
}
@container (max-width:330px){
 .ja-numbers{grid-template-columns:repeat(2,minmax(0,1fr))}
 .ja-numbers>div:nth-child(3){border-left:0}
 .ja-numbers>div:nth-child(n+3){border-top:1px solid var(--border-hairline)}
}
.ja-atlas[data-still="true"] *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){.ja-atlas *{animation:none!important;transition:none!important}}
`;
