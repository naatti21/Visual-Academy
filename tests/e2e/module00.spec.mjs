import { test, expect } from '@playwright/test';

// The home screen is the learning path (0.5.0); the tone lessons open from its Light unit.
const openLessons = page => page.locator('#path [data-open="lessons"]').click();

test('Module 00 composition lesson is reachable from the lessons view in the current language', async ({page}) => {
  await page.goto('/');
  await openLessons(page);
  await expect(page.locator('#module00Link')).toBeVisible();
  await page.locator('#langSelect').selectOption('fi');
  await expect(page.locator('#module00Link')).toContainText('Sama kuva, eri tarkoitus');
  await expect(page.locator('#module00Link')).toHaveAttribute('href', './lessons/00a.html?lang=fi');
  await page.locator('[data-mode="trainer"]').click();
  await expect(page.locator('#module00Link')).toBeHidden();
  await page.locator('.mode-tab[data-mode="path"]').click();
  await openLessons(page);
  await page.locator('#module00Link').click();
  await expect(page).toHaveURL(/lessons\/00a\.html\?lang=fi/);
  await expect(page.locator('#heading')).toContainText('Sama kuva');
  // Switching language inside 00A carries back to the home page.
  await page.locator('#langSelect').selectOption('en');
  await page.locator('#backLink').click();
  await expect(page.locator('#lessonTitle')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#module00Link')).toContainText('Same image, different purpose');
  // The one-off ?lang= is consumed, so a later menu choice survives a reload.
  expect(new URL(page.url()).searchParams.has('lang')).toBe(false);
  await page.locator('#langSelect').selectOption('fi');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fi');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)).toBe(false);
});

test('offline: lesson 00A and the home page each open with their own content, also with ?lang=', async ({page, context}) => {
  await page.goto('/');
  await openLessons(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // now controlled by the service worker
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto('/lessons/00a.html?lang=fi'); // network-first navigation caches the lesson under its own URL
  await expect(page.locator('#heading')).toContainText('Sama kuva');

  // Visiting the lesson last must not replace the cached home page.
  // The cache must hold each page under its own key (the browser's HTTP cache can mask this when offline).
  const cached = await page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 300));
    const out = {};
    for (const key of await caches.keys()) {
      if (!key.startsWith('visual-academy-')) continue;
      const cache = await caches.open(key);
      for (const path of ['./index.html', './lessons/00a.html']) {
        const hit = await cache.match(new URL(path, location.origin + '/').href);
        if (hit) out[path] = await hit.text();
      }
    }
    return out;
  });
  expect(cached['./index.html']).toContain('id="lessonTabs"');
  expect(cached['./index.html']).not.toContain('CROP_BOXES');
  expect(cached['./lessons/00a.html']).toContain('CROP_BOXES');

  await context.setOffline(true);
  await page.goto('/lessons/00a.html?lang=en');
  await expect(page.locator('#heading')).toContainText('Same image');
  await page.goto('/?lang=fi');
  await expect(page.locator('#lessonTitle')).toBeVisible();
  await expect(page.locator('#module00Link')).toContainText('Sama kuva, eri tarkoitus');
  await page.goto('/index.html');
  await expect(page.locator('#lessonTitle')).toBeVisible();
  await context.setOffline(false);
});
