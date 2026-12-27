import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openStudio(page: Page, width = 390, height = 844) {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|tile\.openstreetmap\.org/, r => r.abort());
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.locator('dialog[data-sj-opening]').waitFor({ state: 'hidden' });
  await page.locator('[data-action="open-outframe-standalone"]').click();
  const studio = page.locator('dialog.ofs-modal');
  await expect(studio).toBeVisible();
  await expect(studio.locator('.ofs-sticker').first()).toBeVisible();
  return studio;
}

async function imageFile(page: Page, name: string, color: string, photo = false) {
  const url = await page.evaluate(({ color, photo }) => {
    const image = document.createElement('canvas');
    image.width = image.height = 160;
    const ctx = image.getContext('2d')!;
    ctx.fillStyle = color;
    if (photo) ctx.fillRect(0, 0, 160, 160);
    else ctx.fillRect(57, 57, 46, 46);
    return image.toDataURL('image/png');
  }, { color, photo });
  return { name, mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') };
}

async function pixel(canvas: Locator, x: number, y: number) {
  return canvas.evaluate((c: HTMLCanvasElement, [x, y]) =>
    Array.from(c.getContext('2d')!.getImageData(c.width * x, c.height * y, 1, 1).data).slice(0, 3), [x, y]);
}

test.describe('同一照片叠加多贴图', () => {
  test.use({ serviceWorkers: 'block' });

  test('手机多选本地贴图，透明区域点选、层级与导出像素一致', async ({ page }) => {
    test.setTimeout(110_000);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    const studio = await openStudio(page);
    const canvas = studio.locator('.ofs-canvas');
    const layer = studio.locator('.ofs-layer');
    const [photo, red, green] = await Promise.all([
      imageFile(page, 'photo.png', '#193775', true),
      imageFile(page, 'first.png', '#f53349'),
      imageFile(page, 'second.png', '#23c06a'),
    ]);
    await studio.getByLabel('从相册选择实景照片').setInputFiles(photo);
    await expect.poll(() => pixel(canvas, 0.5, 0.5)).toEqual([25, 55, 117]);
    await studio.getByLabel('选择本地角色图片').setInputFiles([red, green]);
    await expect(layer).toHaveCount(2);
    await expect(layer.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => pixel(canvas, 0.5, 0.5)).toEqual([245, 51, 73]);
    await expect.poll(() => pixel(canvas, 0.7, 0.54)).toEqual([35, 192, 106]);

    const pngDownload = page.waitForEvent('download');
    await studio.getByRole('button', { name: '导出 PNG' }).click();
    const file = await pngDownload;
    const png = (await readFile(await file.path())).toString('base64');
    const sampled = await page.evaluate(async b64 => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + b64;
      await image.decode();
      const c = document.createElement('canvas');
      c.width = image.width;
      c.height = image.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      return [image.width, image.height, ...[[0.5, 0.5], [0.7, 0.54], [0.35, 0.4]].map(([x, y]) =>
        Array.from(ctx.getImageData(x * c.width, y * c.height, 1, 1).data).slice(0, 3))];
    }, png);
    expect(sampled).toEqual([2048, 2560, [245, 51, 73], [35, 192, 106], [25, 55, 117]]);

    // The centre of the photo is inside the top image rect but transparent there.
    const box = (await canvas.boundingBox())!;
    const at = (x: number, y: number) => ({ x: box.x + x * box.width, y: box.y + y * box.height });
    const from = at(0.5, 0.5);
    const to = at(0.7, 0.54);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await expect(layer.first()).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => pixel(canvas, 0.5, 0.5)).toEqual([25, 55, 117]);
    await expect.poll(() => pixel(canvas, 0.7, 0.54)).toEqual([35, 192, 106]);
    await studio.getByRole('button', { name: '向前移动一层' }).click();
    await expect(layer.last()).toHaveAttribute('aria-label', /first\.png/);
    await expect.poll(() => pixel(canvas, 0.7, 0.54)).toEqual([245, 51, 73]);
    await studio.getByRole('button', { name: '向后移动一层' }).click();
    await expect.poll(() => pixel(canvas, 0.7, 0.54)).toEqual([35, 192, 106]);
    await studio.getByRole('button', { name: '复制选中贴图' }).click();
    await expect(layer).toHaveCount(3);
    await layer.first().click();
    await studio.getByRole('button', { name: '删除选中贴图' }).click();
    await expect(layer).toHaveCount(2);
    await expect.poll(() => pixel(canvas, 0.6, 0.6)).toEqual([245, 51, 73]);
    await studio.getByRole('button', { name: '删除选中贴图' }).click();
    await expect(layer).toHaveCount(1);
    await expect.poll(() => pixel(canvas, 0.6, 0.6)).toEqual([245, 51, 73]);
    await studio.getByRole('button', { name: '删除选中贴图' }).click();
    await expect(layer).toHaveCount(0);
    await expect.poll(() => pixel(canvas, 0.6, 0.6)).toEqual([25, 55, 117]);
    expect(errors).toEqual([]);
  });

  test('连点、跨番、重复添加、换照片并独立旋转调色', async ({ page }) => {
    const studio = await openStudio(page, 1440, 900);
    const search = studio.locator('input[type="search"]');
    await search.fill('花谱');
    const cards = studio.locator('.ofs-sticker');
    await expect(cards.first()).toHaveAttribute('aria-label', /花谱/);
    const layer = studio.locator('.ofs-layer');
    await cards.evaluateAll(buttons => {
      for (const index of [0, 1, 0]) (buttons[index] as HTMLButtonElement).click();
    });
    await expect(layer).toHaveCount(3);
    await search.fill('高松灯');
    await expect(cards.first()).toHaveAttribute('aria-label', /高松灯/);
    await cards.first().click();
    await expect(layer).toHaveCount(4);
    await expect(layer.last()).toHaveAttribute('aria-label', /高松灯/);
    await studio.getByLabel('从相册选择实景照片').setInputFiles(await imageFile(page, 'change.png', '#1a74d1', true));
    await expect(studio.getByRole('button', {name:'导出 PNG'})).toBeEnabled();
    await expect(layer).toHaveCount(4);
    await studio.getByRole('tab', { name: '框体与出框' }).click();
    const rotation = studio.getByRole('slider', { name: '旋转' });
    await rotation.press('ArrowRight');
    await expect(rotation).toHaveValue('1');
    await layer.first().click();
    await expect(rotation).toHaveValue('0');
    await studio.getByRole('tab', { name: '简单调色' }).click();
    await studio.getByRole('button', { name: '选中贴图', exact: true }).click();
    const brightness = studio.getByRole('slider', { name: '亮度' });
    await brightness.press('ArrowLeft');
    await expect(brightness).toHaveValue('99');
    await layer.last().click();
    await expect(brightness).toHaveValue('100');
    await studio.getByRole('tab', { name: '框体与出框' }).click();
    await expect(rotation).toHaveValue('1');
    for (const width of [320, 360, 390, 430, 768, 1366]) {
      await page.setViewportSize({ width, height: width > 500 ? 900 : 760 });
      const dims = await studio.locator('.ofs-layers').evaluate(el => ({
        fits: el.scrollWidth <= el.clientWidth + 1,
        right: el.getBoundingClientRect().right,
      }));
      expect(dims.fits).toBe(true);
      expect(dims.right).toBeLessThanOrEqual(width);
    }
    await studio.getByRole('button', { name: '关闭出框画工坊' }).click();
    await page.locator('[data-action="open-outframe-standalone"]').click();
    await expect(layer).toHaveCount(0);
  });
});
