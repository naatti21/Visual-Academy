import { test, expect } from '@playwright/test';

test('my photo: open a sample, edit, get coached, compare and save a copy', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/?lang=fi');
  await page.locator('[data-mode="studio"]').click();
  await expect(page.locator('#studio')).toBeVisible();
  await expect(page.locator('.workspace')).toBeHidden();
  await expect(page.locator('#stPicker')).toBeVisible();
  await expect(page.locator('.st-sample')).toHaveCount(6);
  await page.locator('[data-sample="lake"]').click();
  await expect(page.locator('#stEditor')).toBeVisible();
  await expect(page.locator('.st-slider')).toHaveCount(4);
  await expect(page.locator('#stTips li').first()).not.toBeEmpty();

  // Push exposure all the way up: the coach must flag burnt highlights and point at exposure.
  await page.locator('#st-exposure').fill('2');
  await expect(page.locator('#stOut-exposure')).toHaveText('+2,00 EV');
  await expect(page.locator('#stTips')).toContainText('palanut puhtaaksi valkoiseksi');
  await expect(page.locator('#stRow-exposure')).toHaveClass(/st-suggest/);
  const edited = await page.evaluate(() => { const c = document.getElementById('stCanvas'); return Array.from(c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data); });

  // Hold shows the original.
  const hold = page.locator('#stHold'), box = await hold.boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down();
  await expect(page.locator('#stOriginalBadge')).toBeVisible();
  const original = await page.evaluate(() => { const c = document.getElementById('stCanvas'); return Array.from(c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data); });
  await page.mouse.up();
  await expect(page.locator('#stOriginalBadge')).toBeHidden();
  expect(original[0] + original[1] + original[2]).toBeLessThan(edited[0] + edited[1] + edited[2]);

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#stSave').click()]);
  expect(download.suggestedFilename()).toBe('lake-visual-academy.jpg');
  await expect(page.locator('#stStatus')).toContainText('Kopio tallennettu');

  await page.locator('#stReset').click();
  await expect(page.locator('#stOut-exposure')).toHaveText('0,00 EV');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
});

test('my photo: own file opens without leaving the device, and the tab survives reload', async ({ page }) => {
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/');
  await page.locator('[data-mode="studio"]').click();
  await page.locator('#stFile').setInputFiles('assets/trainer/portrait.webp');
  await expect(page.locator('#stEditor')).toBeVisible();
  await expect(page.locator('#stCanvas')).toHaveJSProperty('width', 960);
  expect(requests.filter(u => !u.startsWith('http://127.0.0.1:4173/') && !u.startsWith('blob:http://127.0.0.1:4173/'))).toEqual([]);
  await page.locator('#stChange').click();
  await expect(page.locator('#stPicker')).toBeVisible();
  await page.reload();
  await expect(page.locator('#studio')).toBeVisible();
  await expect(page.locator('[data-mode="studio"]')).toHaveAttribute('aria-pressed', 'true');
});

test('my photo: a non-image file shows a clear message', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-mode="studio"]').click();
  await page.locator('#stFile').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.locator('#stStatus')).toContainText('could not be opened');
  await expect(page.locator('#stPicker')).toBeVisible();
});

test('my photo: the picker opens from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-mode="studio"]').click();
  await page.locator('#stPick').focus();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
  await chooser.setFiles('assets/trainer/food.webp');
  await expect(page.locator('#stEditor')).toBeVisible();
});

test.describe('without the offline cache', () => {
  // The service worker would answer from cache and bypass the delayed route.
  test.use({ serviceWorkers: 'block' });
test('my photo: a slow earlier pick never replaces the latest photo or its edits', async ({ page }) => {
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route('**/assets/trainer/snow.webp', async route => { await gate; await route.continue(); });
  await page.goto('/');
  await page.locator('[data-mode="studio"]').click();
  await page.locator('[data-sample="snow"]').click();
  await page.locator('[data-sample="lake"]').click();
  await expect(page.locator('#stEditor')).toBeVisible();
  await page.locator('#st-exposure').fill('1');
  release();
  await page.waitForTimeout(800);
  await expect(page.locator('#stOut-exposure')).toHaveText('+1.00 EV');
  const same = await page.evaluate(async () => {
    const img = new Image(); img.src = './assets/trainer/lake.webp'; await img.decode();
    const c = document.getElementById('stCanvas'), probe = document.createElement('canvas');
    probe.width = c.width; probe.height = c.height;
    const p = probe.getContext('2d'); p.drawImage(img, 0, 0, c.width, c.height);
    const want = vtApply(p.getImageData(0, 0, c.width, c.height).data, { exposure: 1 });
    const got = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let diff = 0; for (let i = 0; i < got.length; i += 400) diff += Math.abs(got[i] - want[i]);
    return diff;
  });
  expect(same).toBeLessThan(50);
});
});
