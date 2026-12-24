import { test, expect } from '@playwright/test';

test('eye trainer: play, survive reload, score a round and unlock levels', async ({page}) => {
  await page.goto('/');
  await page.locator('[data-mode="trainer"]').click();
  await expect(page.locator('.workspace')).toBeHidden();
  await expect(page.locator('#vtLevels .vt-level')).toHaveCount(7);
  await expect(page.locator('#vtLevels .vt-level.locked')).toHaveCount(6);
  await page.locator('[data-level="0"]').click();
  await expect(page.locator('#vtIntroCards .vt-card')).toHaveCount(1);
  await page.locator('#vtStart').click();
  await expect(page.locator('#vtCanvas')).toBeVisible();
  await page.locator('#vt-exposure').fill('0.6');
  await expect(page.locator('#vtOut-exposure')).toHaveText('+0.60 EV');
  await page.waitForTimeout(500); // debounced save

  await page.reload();
  await expect(page.locator('#trainer')).toBeVisible();
  await expect(page.locator('#vtOut-exposure')).toHaveText('+0.60 EV');
  await expect(page.locator('#vtResumed')).toContainText('restored');
  await expect(page.locator('#vtRound')).toHaveText('Round 1/5');

  await page.locator('#vtHint').click();
  await expect(page.locator('#vtHintText')).toContainText('at most 2★');
  await expect(page.locator('#vtHint')).toBeHidden();
  await page.locator('#vtLock').click();
  await expect(page.locator('#vtResult')).toBeVisible();
  await expect(page.locator('#vtResultStars')).toHaveText(/☆/);
  await expect(page.locator('#vtResultList li')).toHaveCount(1);
  await expect(page.locator('#vtResultList li')).toContainText('Exposure');
  await expect(page.locator('#vtGoal-exposure')).toBeVisible();
  await expect(page.locator('#vt-exposure')).toBeDisabled();
  const stars = await page.locator('#vtRunStars').innerText();
  // Result feedback follows a language switch, not only the static labels.
  await page.locator('#langSelect').selectOption('fi');
  await expect(page.locator('#vtResultList li')).toContainText('Valotus');
  await expect(page.locator('#vtNext')).toHaveText('Seuraava kierros →');
  await page.locator('#langSelect').selectOption('en');
  await expect(page.locator('#vtResultList li')).toContainText('Exposure');

  // A scored round is never replayed after reload.
  await page.reload();
  await expect(page.locator('#vtRound')).toHaveText('Round 2/5');
  await expect(page.locator('#vtOut-exposure')).toHaveText('0.00 EV');
  await expect(page.locator('#vtRunStars')).toHaveText(stars);

  await page.locator('#langSelect').selectOption('fi');
  await expect(page.locator('#vtLock')).toHaveText('Lukitse arvaus');
  await expect(page.locator('#vtRound')).toHaveText('Kierros 2/5');
  // Leaving to the level map and picking the same level continues the run instead of restarting it.
  await page.locator('#vt-exposure').fill('0.3');
  await page.locator('#vtBack').click();
  await expect(page.locator('[data-level="0"] .vt-best')).toContainText('Jatka 2/5');
  await page.locator('[data-level="0"]').click();
  await expect(page.locator('#vtRound')).toHaveText('Kierros 2/5');
  await expect(page.locator('#vtOut-exposure')).toHaveText('+0,30 EV');
  await expect(page.locator('#vtRunStars')).toHaveText(stars);

  for (let r = 2; r <= 5; r++) { await page.locator('#vtLock').click(); await page.locator('#vtNext').click(); }
  await expect(page.locator('#vtSummary')).toBeVisible();
  await expect(page.locator('#vtSummaryStars')).toContainText('/ 15');
  await page.locator('#vtSummaryMap').click();
  await expect(page.locator('#vtXp')).not.toHaveText('XP 0');

  // Lessons are untouched and open from the learning path when switching back.
  await page.locator('.mode-tab[data-mode="path"]').click();
  await page.locator('#path [data-open="lessons"]').click();
  await expect(page.locator('#lessonTitle')).toBeVisible();
  await expect(page.locator('#trainer')).toBeHidden();

  // Runs before the app on the next load (the leaving page saves its own state on pagehide).
  await page.addInitScript(() => localStorage.setItem('visual-academy-trainer-01', JSON.stringify({v:1,best:{exposure:8},xp:10,bestStreak:0,mode:'trainer'})));
  await page.reload();
  await expect(page.locator('#vtLevels .vt-level.locked')).toHaveCount(5);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
  expect(overflow).toBe(false);
});

test('eye trainer fits a 360px phone without horizontal scroll', async ({page}) => {
  await page.setViewportSize({width:360, height:740});
  await page.goto('/');
  await page.locator('[data-mode="trainer"]').click();
  await page.locator('[data-level="0"]').click();
  await page.locator('#vtStart').click();
  await page.locator('#vtLock').click();
  await expect(page.locator('#vtNext')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
});

test('photos and tool icons work offline, including a round restored on a narrow phone', async ({page, context}) => {
  await page.setViewportSize({width:360, height:800});
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const assets = await page.evaluate(async () => {
    const cache = (await caches.keys()).find(key => key.startsWith('visual-academy-'));
    const requests = await (await caches.open(cache)).keys();
    return requests.map(r => r.url).filter(url => url.includes('/assets/trainer/'));
  });
  expect(assets.filter(url => url.endsWith('.webp'))).toHaveLength(23);
  expect(assets.filter(url => url.endsWith('.svg'))).toHaveLength(4);
  await context.setOffline(true);
  await page.reload();
  await page.locator('[data-mode="trainer"]').click();
  await page.locator('[data-level="0"]').click();
  await expect(page.locator('.vt-card .vt-icon')).toBeVisible();
  await page.locator('#vtStart').click();
  for (let round = 0; round < 2; round++) {
    await page.locator('#vtLock').click();
    await page.locator('#vtNext').click();
  }
  await page.reload();
  await expect(page.locator('#vtRound')).toHaveText('Round 3/5');
  await expect(page.locator('.vt-slider-head .vt-icon')).toBeVisible();
  // Compare the actual unedited half to the decoded photo, not to the procedural fallback.
  const expected = await page.evaluate(async urls => {
    const images = await Promise.all(urls.map(async url => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    }));
    const saved = JSON.parse(localStorage.getItem('visual-academy-trainer-01'));
    const photo = VT_SCENES[saved.run.scene].photo;
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = 270;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(images.find(img => img.src.endsWith('/' + photo + '.webp')), 0, 0, 480, 270);
    return {
      sizes: images.filter(img => img.src.endsWith('.webp')).map(img => [img.naturalWidth, img.naturalHeight]),
      pixels: Array.from(vtApply(ctx.getImageData(300, 100, 8, 8).data, {}))
    };
  }, assets);
  expect(expected.sizes).toEqual(Array(18).fill([960, 540]));
  await expect.poll(() => page.locator('#vtCanvas').evaluate(canvas =>
    Array.from(canvas.getContext('2d').getImageData(300, 100, 8, 8).data))).toEqual(expected.pixels);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test.describe('slow network before the offline cache is installed', () => {
  // A controlling worker would serve round two from its cache, bypassing page.route.
  test.use({ serviceWorkers: 'block' });

  test('a late photo updates the live round without resetting the slider or changing a locked result', async ({page}) => {
    // Start directly on the first photo round. Hold the image responses while using the UI.
    await page.addInitScript(() => localStorage.setItem('visual-academy-trainer-01', JSON.stringify({
      v: 1, mode: 'trainer', run: { level: 0, round: 2, stars: [2, 1], seed: 8, scene: 3,
        target: { exposure: 1 }, params: {} }
    })));
    const routes = [];
    await page.route('**/assets/trainer/*.webp', route => { routes.push(route); });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const canvas = page.locator('#vtCanvas');
    const sample = () => canvas.evaluate(el =>
      Array.from(el.getContext('2d').getImageData(80, 90, 4, 4).data));
    await expect.poll(() => routes.length).toBe(1);
    const fallback = await sample();
    await page.locator('#vt-exposure').fill('0.4');
    await routes[0].continue();
    await expect.poll(sample).not.toEqual(fallback);
    await expect(page.locator('#vt-exposure')).toHaveValue('0.4');
    await page.locator('#vtLock').click();
    await page.locator('#vtNext').click();
    await expect.poll(() => routes.length).toBe(2);
    await page.locator('#vtLock').click();
    const locked = await sample();
    const finished = page.waitForEvent('requestfinished', request => request === routes[1].request());
    await routes[1].continue();
    await finished;
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.locator('#vtResult')).toBeVisible();
    expect(await sample()).toEqual(locked);
  });
});

test('eye trainer: after locking in, the player can fix the edit to see the difference; stars stay', async ({page}) => {
  await page.goto('/?lang=fi');
  await page.locator('[data-mode="trainer"]').click();
  await page.locator('[data-level="0"]').click();
  await page.locator('#vtStart').click();
  await expect(page.locator('#vtCanvas')).toBeVisible();
  await page.locator('#vtLock').click();
  await expect(page.locator('#vtResultList li.off')).toHaveCount(1);
  const stars = await page.locator('#vtRunStars').innerText();
  await expect(page.locator('#vtPractice')).toBeVisible();
  await page.locator('#vtPractice').click();
  await expect(page.locator('#vtPractice')).toBeHidden();
  await expect(page.locator('#vt-exposure')).toBeEnabled();
  await expect(page.locator('#vtPracticeNote')).toContainText('keltaiset merkit');
  const target = await page.evaluate(() => JSON.parse(localStorage.getItem('visual-academy-trainer-01')).run.target.exposure);
  await page.locator('#vt-exposure').fill(String(target));
  await expect(page.locator('#vtResultList li.ok')).toHaveCount(1);
  await expect(page.locator('#vtPracticeNote')).toContainText('Kaikki säädöt osuvat');
  await expect(page.locator('#vtResultScore')).toContainText('Nyt 100/100');
  await expect(page.locator('#vtRunStars')).toHaveText(stars);
  await page.locator('#vtNext').click();
  await expect(page.locator('#vt-exposure')).toBeEnabled();
  await expect(page.locator('#vtPractice')).toBeHidden();
  await expect(page.locator('#vtLock')).toBeVisible();
});
