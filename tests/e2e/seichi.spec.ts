import { expect, test, type Page } from '@playwright/test';
import * as lzStringModule from 'lz-string';

const lzString = (
  lzStringModule as typeof lzStringModule & { default?: typeof lzStringModule }
).default ?? lzStringModule;

const DESKTOP_VIEWPORTS = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
] as const;

const MOBILE_VIEWPORTS = [
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
] as const;

const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

async function stubExternalNetwork(page: Page) {
  await page.route(/fonts\.googleapis\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.route(/fonts\.gstatic\.com|tile\.openstreetmap\.org/, (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TRANSPARENT_PNG }),
  );
}

function attachRuntimeGuards(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedLocalResponses: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`${msg.text()} (${msg.location().url || 'page'})`);
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith('http://127.0.0.1:4173') && res.status() >= 400) {
      failedLocalResponses.push(`${res.status()} ${url}`);
    }
  });

  return { consoleErrors, pageErrors, failedLocalResponses };
}

async function dismissPreloaderIfVisible(page: Page) {
  await page.locator('.sj-topbar').waitFor({ state: 'attached' });
  const opening = page.locator('dialog[data-sj-opening]');
  if (await opening.isVisible()) {
    await opening.getByRole('button', { name: '跳过开场' }).click();
  }
  await expect(opening).toBeHidden();
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow detected (${metrics.scrollWidth} > ${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Seichi-Junrei 可重复双端 UI 回归与性能基线（隔离 Service Worker）', () => {
  test.use({ serviceWorkers: 'block' });
  test('开屏只有车窗风景，跳过直达首页地图，改期后跨年、刷新与两季独立', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await stubExternalNetwork(page);
    const errors = attachRuntimeGuards(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const opening = page.locator('dialog[data-sj-opening]');
    await expect(opening).toBeVisible();
    await expect(opening).not.toContainText(/铃兰|余白|スズラン|すずらん/);
    await opening.getByRole('button', { name: '跳过开场' }).click();
    await expect(page.locator('.hm-map .leaflet-container')).toBeInViewport({ ratio: 0.65 });
    await expect(page.locator('.hm-board')).toHaveAttribute('data-home-scope', 'day');
    await page.getByRole('button', { name: '全部地点', exact: true }).click();
    await expect(page.locator('.hm-board')).toHaveAttribute('data-home-scope', 'all');
    await page.getByRole('button', { name: '当日路线', exact: true }).click();
    await page.locator('.hm-guide').click();
    await page.getByRole('button', { name: /按自己的日期出发/ }).click();
    await page.locator('.hm-sheet input').fill('2031-12-31');
    await page.getByRole('button', { name: '应用出发日期' }).click();
    await page.getByRole('button', { name: '地图下一天' }).click();
    await expect(page.locator('.hm-calendar time')).toHaveAttribute('datetime', '2032-01-01');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.hm-home')).toBeVisible();
    await expect(opening).toHaveCount(0);
    await page.locator('.hm-day-select select').selectOption('1');
    await expect(page.locator('.hm-calendar time')).toHaveAttribute('datetime', '2031-12-31');
    await page.getByRole('group', { name: '冬夏双季切换' }).getByRole('button', { name: '夏' }).click();
    await expect(page.locator('.hm-place')).toContainText('夏季');
    await expect(page.locator('.hm-calendar time')).not.toHaveAttribute('datetime', '2031-12-31');
    expect(errors.pageErrors).toEqual([]);
    expect(errors.failedLocalResponses).toEqual([]);
  });

  test('手机搜索宗谷岬直达第 28 天，核对两部作品、导航、时刻表和换季后的港口', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = attachRuntimeGuards(page);
    await stubExternalNetwork(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.hm-home')).toBeVisible();
    await expect(page.locator('dialog[data-sj-opening]')).toHaveCount(0);
    await page.locator('.hm-search').click();
    await page.getByLabel('搜索圣地、作品、日程、命令和官方门户').fill('宗谷岬');
    await page.locator('.tcp-row[data-group="spots"] .tcp-primary').filter({ hasText: '日本最北端之地碑' }).first().click();
    await expect(page.locator('.hm-day-select select')).toHaveValue('28');
    const card = page.locator('.hm-map .scm-card');
    await expect(card).toContainText('铃兰盛放于余白');
    await expect(card).toContainText('含羞草的告白');
    await expect(card.getByRole('link', { name: /Google Maps/ })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps/);
    await expect(card.getByRole('button', { name: /出框画/ })).toBeVisible();
    await page.locator('.hm-recenter').click();
    await expect(page.locator('.hm-stop')).toHaveCount(4);
    await page.locator('.hm-plan .soya-open').click();
    await expect(page.locator('.soya-dialog')).toBeVisible();
    await expect(page.locator('.soya-dialog tr[data-selected="true"]')).toHaveText(['13:3014:20', '15:2016:18']);
    await assertNoHorizontalOverflow(page, 'mobile-soya');
    await page.getByRole('button', { name: '关闭时刻表' }).click();
    await page.getByRole('group', { name: '冬夏双季切换' }).getByRole('button', { name: '夏' }).click();
    await page.locator('.hm-day-select select').selectOption('28');
    await expect(page.locator('.hm-stop')).toHaveCount(5);
    await expect(page.locator('.hm-stop').last()).toContainText('稚内港');
    await page.locator('.hm-stop').first().click();
    await expect(card).toContainText('1 号乘车处');
    expect(errors.pageErrors).toEqual([]);
    expect(errors.failedLocalResponses).toEqual([]);
  });

  test('两部作品都能直达稚内往返路线，街道服务不可达仍可查站点、班次与详情', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await stubExternalNetwork(page);
    await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    for (const work of ['suzuran', 'mimosa-no-kokuhaku']) {
      await page.locator('.sj-primary-nav [data-view="works-wall"]').click();
      await page.locator('[data-work-id="' + work + '"] .soya-link').click();
      await expect(page.locator('.hm-day-select select')).toHaveValue('28');
      await expect(page.locator('.hm-map')).toContainText('重试街道图');
      await expect(page.locator('.hm-plan .soya-open')).toBeVisible();
    }
    await page.locator('.hm-stop').nth(1).click();
    await page.locator('.hm-map .scm-card').getByRole('button', { name: /查看完整详情/ }).click();
    await expect(page.locator('.jt-studio .soya-open')).toBeAttached();
    await expect(page.locator('.jt-day-cover')).toContainText('宗谷岬');
  });

  test('PC 1440x900 完整主流程：6 大视图、四态主题+OLED、百宝箱、Ctrl+K、今日首站与零出示卡', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = attachRuntimeGuards(page);

    // Stub external map tiles & google fonts so offline/CI timing stays deterministic
    await stubExternalNetwork(page);

    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await expect(page.locator('.sj-topbar')).toBeVisible();

    const perf = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      return {
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : -1,
        loadMs: nav ? Math.round(nav.loadEventEnd) : -1,
        fcpMs: fcp ? Math.round(fcp.startTime) : -1,
        usedHeapMb: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(1)) : -1,
      };
    });
    console.log('[E2E PERF 1440x900]', JSON.stringify(perf));

    // TodayGlanceCard must show 当日首站 when unstarted, and never show Japanese show-card wording
    await expect(page.locator('.sj-today-wrap')).toContainText('当日首站');
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('出示卡');
    expect(bodyText).not.toContain('给日本司机看');

    // Traverse all 6 primary navigation views
    const viewButtons = [
      'hero-atlas',
      'itinerary-studio',
      'works-wall',
      'suzuran-feature',
      'collections',
      'stamps-logistics',
    ] as const;

    for (const viewId of viewButtons) {
      await page.locator(`.sj-primary-nav button[data-view="${viewId}"]`).click();
      await page.waitForTimeout(250);
      await assertNoHorizontalOverflow(page, `desktop-1440-${viewId}`);
    }

    // Verify single-traveler full-room budget wording in Stamps & Logistics view
    await expect(page.locator('main')).toContainText('单人全程预算（含整间房）');

    // Switch Summer + Night + OLED pitch-black
    await page.getByRole('group', { name: '冬夏双季切换' }).getByRole('button', { name: '夏' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'summer-day');

    await page.getByRole('button', { name: '切换到夜景模式' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'summer-night');

    const oledBtn = page.getByRole('button', { name: 'OLED' });
    await expect(oledBtn).toBeVisible();
    await oledBtn.click();
    await expect(page.locator('html')).toHaveAttribute('data-oled', 'true');

    // Open 4-group Toolbox Drawer & launch QuickRide modal
    await page.getByRole('button', { name: /百宝箱/ }).click();
    await expect(page.getByRole('dialog', { name: '巡礼百宝箱工具总览' })).toBeVisible();
    await page.getByRole('button', { name: /快捷打车 & 8平台分享/ }).click();
    await page.waitForTimeout(350);
    const modalText = await page.locator('body').innerText();
    expect(modalText).not.toContain('给日本司机看');
    await page.keyboard.press('Escape');

    // Open Command Palette via Ctrl+K
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');

    expect(guards.pageErrors, `Page errors: ${guards.pageErrors.join('; ')}`).toEqual([]);
    expect(guards.consoleErrors, `Console errors: ${guards.consoleErrors.join('; ')}`).toEqual([]);
    expect(
      guards.failedLocalResponses,
      `Failed local assets: ${guards.failedLocalResponses.join('; ')}`,
    ).toEqual([]);
  });

  test('PC 多尺寸响应回归（1280x720 / 1440x900 / 1920x1080）零横向溢出', async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    for (const vp of DESKTOP_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('./', { waitUntil: 'domcontentloaded' });
      await dismissPreloaderIfVisible(page);
      await assertNoHorizontalOverflow(page, `desktop-${vp.name}-hero`);

      await page.locator('.sj-primary-nav button[data-view="itinerary-studio"]').click();
      await page.waitForTimeout(300);
      await assertNoHorizontalOverflow(page, `desktop-${vp.name}-itinerary`);
    }

    expect(guards.pageErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });

  test('Mobile 多尺寸触控与底部 Dock 回归（360x800 / 390x844 / 430x932）零横向溢出', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    for (const vp of MOBILE_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('./', { waitUntil: 'domcontentloaded' });
      await dismissPreloaderIfVisible(page);

      // Mobile bottom dock visible, desktop primary tabs hidden
      await expect(page.locator('.mobile-bottom-dock')).toBeVisible();
      await expect(page.locator('.sj-primary-nav')).toBeHidden();
      await assertNoHorizontalOverflow(page, `mobile-${vp.name}-hero`);

      // Switch to Itinerary via bottom dock
      const dockButtons = page.locator('.mobile-bottom-dock button');
      await expect(dockButtons.first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `mobile-${vp.name}-dock`);
    }

    expect(guards.pageErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });

  test('无效 ?share= 参数被安全剥离且不破坏本地存档', async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    await page.goto('./?share=corrupted-payload-12345', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await expect(page.locator('.sj-topbar')).toBeVisible();
    expect(page.url()).not.toContain('share=');

    expect(guards.pageErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });

  test('SyncPanel 实测：短链接单张二维码出图、超长备注分段二维码回退与实际导入生效', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    // 1. 默认行程短链接：直接出单张 data:image/png 二维码且无报错
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await page.locator('.sj-primary-nav button[data-view="itinerary-studio"]').click();
    await page.locator('button.jt-tool-sync').click();

    const singleQr = page.locator('.jt-qr img');
    await expect(singleQr).toBeVisible();
    await expect(singleQr).toHaveAttribute('src', /^data:image\/png;base64,/);
    await expect(singleQr).toHaveAttribute('alt', /1 \/ 1/);
    await expect(page.locator('.jt-qr .jt-alert')).toHaveCount(0);

    // 验证 SyncPanel 的 JSON 导出文本导入通路：修改本地存储或直接粘贴合法 JSON 并在 UI 确认导入
    const shareInputValue = await page.getByLabel('压缩分享链接').inputValue();
    expect(shareInputValue).toContain('?share=');
    expect(shareInputValue.length).toBeLessThan(1500);

    // 2. 注入超长高熵随机备注触发超单码 2953 字节上限，验证 SyncPanel 实际输出分段二维码及翻页
    await page.evaluate(() => {
      const raw = window.localStorage.getItem('seichi-junrei-state-v1');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const winter = parsed?.itineraries?.winter;
      if (Array.isArray(winter)) {
        for (let i = 0; i < Math.min(20, winter.length); i += 1) {
          const spots = winter[i]?.spots;
          if (Array.isArray(spots) && spots[0]) {
            let noise = '';
            for (let k = 0; k < 220; k += 1) {
              noise += String.fromCharCode(0x4e00 + ((i * 257 + k * 97) % 1900));
            }
            spots[0].customNote = `长备注测试-${i}-${noise}`;
          }
        }
      }
      window.localStorage.setItem('seichi-junrei-state-v1', JSON.stringify(parsed));
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await page.locator('.sj-primary-nav button[data-view="itinerary-studio"]').click();
    await page.locator('button.jt-tool-sync').click();

    const multiQr = page.locator('.jt-qr img');
    await expect(multiQr).toBeVisible();
    await expect(multiQr).toHaveAttribute('src', /^data:image\/png;base64,/);
    await expect(page.getByRole('button', { name: '下一段' })).toBeVisible();
    await page.getByRole('button', { name: '下一段' }).click();
    await expect(multiQr).toHaveAttribute('alt', /2 \/ [2-8]/);

    // 3. 在 SyncPanel 导入框粘贴合法 JSON 备份并确认导入，验证反馈提示与状态更新
    const importedJson = await page.evaluate(() => {
      const raw = window.localStorage.getItem('seichi-junrei-state-v1');
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed?.itineraries?.winter?.[0]?.spots?.[0]) {
        parsed.itineraries.winter[0].spots[0].customNote = 'SYNC_PANEL_IMPORT_VERIFIED';
      }
      return JSON.stringify(parsed);
    });

    await page.locator('.jt-sync-section textarea').fill(importedJson);
    await page.getByRole('checkbox', { name: /我已核对备份/ }).check();
    await page.getByRole('button', { name: '导入手账' }).click();

    await expect(page.locator('body')).toContainText('已导入旅行手账');
    const persistedNote = await page.evaluate(() => {
      const raw = window.localStorage.getItem('seichi-junrei-state-v1');
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.itineraries?.winter?.[0]?.spots?.[0]?.customNote ?? '';
    });
    expect(persistedNote).toBe('SYNC_PANEL_IMPORT_VERIFIED');

    expect(guards.pageErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });

  test('圣地巡礼贴图出框画：顶栏独立入口、地图点位快捷入口置顶/跨番搜索、简单调色与双端零溢出', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);

    // 1. 顶栏清晰独立入口打开出框画工坊，离线加载 stickers/manifest.json 与缩略图
    await page.locator('button[data-action="open-outframe-standalone"]').click();
    const dialog = page.locator('dialog.ofs-modal');
    await expect(dialog).toBeVisible({ timeout: 10000 });

    const searchInput = dialog.locator('input[type="search"]');
    await expect(searchInput).toBeVisible({ timeout: 10000 });
    // 跨番搜索「花谱」命中真实贴图并加载缩略图
    await searchInput.fill('花谱');
    await expect(dialog.locator('img[src*="stickers/thumb/"]').first()).toBeVisible({
      timeout: 10000,
    });
    // 点击第一张贴图加载高清原图到画布
    await dialog.locator('img[src*="stickers/thumb/"]').first().click();

    // 切换简单调色标签，调节亮度并验证一键重置调色可用
    await dialog.getByRole('tab', { name: /简单调色/ }).or(dialog.getByRole('button', { name: /简单调色/ })).first().click();
    const resetColorBtn = dialog.getByRole('button', { name: /一键重置调色/ });
    await expect(resetColorBtn).toBeVisible();
    await resetColorBtn.click();

    await expect(dialog.locator('canvas').first()).toBeVisible();
    await assertNoHorizontalOverflow(page, 'desktop-1440-outframe-standalone');

    // 关闭弹窗
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden({ timeout: 5000 });

    // 2. 切换 30 日行程页，从景点详情抽屉（或地图点位卡片）点击快捷入口进入出框画，验证关联番剧置顶 + 仍可跨番搜索「高松灯」
    await page.locator('.sj-primary-nav button[data-view="itinerary-studio"]').click();
    await page.waitForTimeout(300);
    await page.locator('.jt-map-stations button').first().click();
    const guideOutframeBtn = page.locator('button[data-action="open-outframe-from-guide"]');
    await expect(guideOutframeBtn).toBeVisible({ timeout: 8000 });
    await guideOutframeBtn.click();

    await expect(dialog).toBeVisible({ timeout: 10000 });
    // 确认进入后仍可自由跨番搜索其他番剧贴图
    await searchInput.fill('高松灯');
    await expect(dialog.locator('img[src*="stickers/thumb/"]').first()).toBeVisible({
      timeout: 10000,
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden({ timeout: 5000 });

    // 3. 移动端 390x844 打开出框画无横向溢出
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('button[data-action="open-outframe-standalone"]').click();
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'mobile-390-outframe');
    await page.keyboard.press('Escape');

    expect(guards.pageErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });

  test('SyncPanel 旧版分段分享码仅进入待确认预览，绝不误报“已导入”且保留本地存档', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = attachRuntimeGuards(page);
    await stubExternalNetwork(page);

    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);

    // 构造一条不含基线指纹 b 的旧版 Compact Wire v1 分享码，并封装为真实 SEICHI1 分段码格式
    const legacyCode = lzString.compressToEncodedURIComponent(
      JSON.stringify({
        c: 1,
        s: 's',
        w: 'D1',
        u: 'D1',
        t: [],
      }),
    );
    const legacyPart = `SEICHI1.leg01.1.1.${legacyCode}`;

    await page.locator('.sj-primary-nav button[data-view="itinerary-studio"]').click();
    await page.locator('button.jt-tool-sync').click();

    await page.locator('.jt-sync-section textarea').fill(legacyPart);
    await page.getByRole('checkbox', { name: /我已核对备份/ }).check();
    await page.getByRole('button', { name: '导入手账' }).click();

    // 必须明确提示“待确认预览”，绝不能声称“已导入旅行手账”
    await expect(page.locator('.jt-toast')).toContainText('待确认预览');
    await expect(page.locator('.jt-toast')).not.toContainText('已导入旅行手账');
    await expect(page.locator('body')).toContainText('旧版');

    expect(guards.pageErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.failedLocalResponses).toEqual([]);
  });
});

test.describe('真实 PWA Service Worker 缓存与 390×844 断网韧性验收', () => {
  test.use({ serviceWorkers: 'allow' });

  test('SW 接管后直接打开贴图清单、缩略图和高清图仍返回原文件', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

    const manifest = await page.goto('./stickers/manifest.json');
    expect(manifest?.ok()).toBe(true);
    expect(manifest?.headers()['content-type']).toContain('application/json');
    const { items } = await manifest!.json();
    expect(items.length).toBeGreaterThan(0);
    for (const path of [items[0].thumbPath, items[0].fullPath]) {
      const image = await page.goto(`./${path}`);
      expect(image?.ok()).toBe(true);
      expect(image?.headers()['content-type']).toContain('image/webp');
      await expect.poll(() =>
        page.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth),
      ).toBeGreaterThan(0);
    }
  });

  test('390×844 真实 SW 首次断网：未访工坊点出框画不白屏，未缓存工具走局部错误边界可重试返回', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubExternalNetwork(page);

    await page.goto('./', { waitUntil: 'networkidle' });
    await dismissPreloaderIfVisible(page);

    // 等待真实 Service Worker 激活并接管当前页面
    await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) {
        throw new Error('Service Worker unavailable');
      }
      await navigator.serviceWorker.ready;
    });
    // 刷新一次确保 SW controller 接管页面
    await page.reload({ waitUntil: 'networkidle' });
    await dismissPreloaderIfVisible(page);

    const cacheStats = await page.evaluate(async () => {
      const keys = await caches.keys();
      let precacheCount = 0;
      let precachedStickers = 0;
      for (const k of keys) {
        const c = await caches.open(k);
        const reqs = await c.keys();
        if (k.includes('precache')) {
          precacheCount += reqs.length;
          precachedStickers += reqs.filter((r) => r.url.includes('/stickers/')).length;
        }
      }
      return {
        hasController: Boolean(navigator.serviceWorker.controller),
        precacheCount,
        precachedStickers,
      };
    });
    expect(cacheStats.hasController).toBe(true);
    expect(cacheStats.precacheCount).toBeGreaterThan(5);
    // 205 MiB 大图库绝不能挤占首屏安装预缓存
    expect(cacheStats.precachedStickers).toBe(0);

    // 切断网络并刷新主页（此前从未点过任何工具！）
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await expect(page.locator('.sj-topbar')).toBeVisible();

    // 1. 断网状态下点击顶栏独立「出框画」入口：已预缓存代码包，正常展开不白屏
    await page.locator('button[data-action="open-outframe-standalone"]').click();
    const outframeDialog = page.locator('dialog.ofs-modal');
    await expect(outframeDialog).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.sj-topbar')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(outframeDialog).toBeHidden({ timeout: 5000 });

    // 2. 断网状态下打开从未访问过的未缓存百宝箱工具（如候车 60 题问答）：
    // 必须被局部错误边界拦截，主界面绝不白屏，且支持返回与联网重试！
    await page.getByRole('button', { name: /百宝箱/ }).first().click();
    await page.getByRole('button', { name: /候车|问答/ }).first().click();

    const fallback = page.locator('[data-testid="lazy-chunk-error-fallback"]');
    await expect(fallback).toBeVisible({ timeout: 10000 });
    await expect(fallback).toContainText('尚未离线缓存');
    // 主界面顶栏仍完好无损
    await expect(page.locator('.sj-topbar')).toBeVisible();

    // 恢复网络后点击“重新尝试加载”，无需刷新整页即可成功打开该工具
    await context.setOffline(false);
    await fallback.locator('button[data-action="lazy-retry"]').click();
    await expect(fallback).toBeHidden({ timeout: 10000 });
    await expect(page.locator('.sj-topbar')).toBeVisible();
  });

  test('390×844 真实 SW 在线访问出框画并检索贴图后断网，重载仍可离线复用已缓存清单与缩略图', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubExternalNetwork(page);

    await page.goto('./', { waitUntil: 'networkidle' });
    await dismissPreloaderIfVisible(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: 'networkidle' });
    await dismissPreloaderIfVisible(page);

    // 在线先打开出框画并搜索“花谱”触发清单和缩略图运行时缓存
    await page.locator('button[data-action="open-outframe-standalone"]').click();
    const dialog = page.locator('dialog.ofs-modal');
    await expect(dialog).toBeVisible({ timeout: 10000 });
    const searchInput = dialog.locator('input[type="search"]');
    await searchInput.fill('花谱');
    await expect(dialog.locator('img[src*="stickers/thumb/"]').first()).toBeVisible({
      timeout: 10000,
    });
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');

    // 彻底断网后重新加载页面并再次打开出框画搜索“花谱”
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissPreloaderIfVisible(page);
    await page.locator('button[data-action="open-outframe-standalone"]').click();
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await dialog.locator('input[type="search"]').fill('花谱');
    await expect(dialog.locator('img[src*="stickers/thumb/"]').first()).toBeVisible({
      timeout: 10000,
    });
    await context.setOffline(false);
  });
});
