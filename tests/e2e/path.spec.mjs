import { test, expect } from '@playwright/test';

// Exercises are generated at random, so the test reads the one on screen and answers it.
async function solve(page, correct) {
  await expect(page.locator('#plBody')).not.toBeEmpty();
  const ex = await page.evaluate(() => document.getElementById('plBody').vaExercise);
  if (ex.k === 'learn') { await page.locator('#plCheck').click(); return ex; }
  if (ex.k === 'match') await page.locator('#plMatch').fill(String(await page.locator('#plMatch').evaluate((el, v) => { el.value = v; return el.value; }, correct ? ex.target : ex.hue ? (ex.target + 180) % 360 : -ex.target)));
  else if (ex.k === 'level') await page.locator('#plLevel').fill(String(await page.locator('#plLevel').evaluate((el, v) => { el.value = v; return el.value; }, correct ? -ex.angle : ex.angle)));
  else await page.locator(`.pl-opt[data-opt="${correct ? ex.a : (ex.a + 1) % ex.opts.length}"]`).click();
  await page.locator('#plCheck').click();
  await expect(page.locator('#plFeedback')).toHaveClass(correct ? /good/ : /bad/);
  await page.locator('#plCheck').click();
  return ex;
}
async function finish(page, mistakeAt = -1) {
  let i = 0;
  while (!(await page.locator('#plDone').isVisible()) && i < 20) {
    const ex = await page.evaluate(() => document.getElementById('plBody').vaExercise);
    await solve(page, !(i === mistakeAt && ex && ex.k !== 'learn'));
    if (ex && ex.k !== 'learn' && i === mistakeAt) mistakeAt = -2;
    else if (ex && ex.k === 'learn' && i === mistakeAt) mistakeAt++;
    i++;
  }
  await expect(page.locator('#plDone')).toBeVisible();
}

test('path: new player starts on the path, finishes level 1 with a mistake, earns XP and a streak', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/?lang=fi');
  await expect(page.locator('#path')).toBeVisible();
  await expect(page.locator('.workspace')).toBeHidden();
  await expect(page.locator('.pl-module')).toHaveCount(3);
  await expect(page.locator('#plReview')).toBeDisabled();
  await expect(page.locator('[data-path-lesson="exposure"]')).toHaveClass(/current/);
  await expect(page.locator('[data-path-lesson="histogram"]')).toBeDisabled();
  await page.locator('[data-path-lesson="exposure"]').click();
  await expect(page.locator('#plBody[data-kind="learn"]')).toBeVisible();
  await finish(page, 1);
  await expect(page.locator('#plDoneXp')).toHaveText('+10 XP');
  await expect(page.locator('#plDoneAcc')).toContainText('75 %');
  await expect(page.locator('#plDoneLevel')).toHaveText('Taso 1/3 saavutettu');
  await page.locator('#plDoneBack').click();
  await expect(page.locator('[data-path-lesson="exposure"]')).toHaveClass(/started/);
  await expect(page.locator('[data-path-lesson="exposure"] .pl-node-dots')).toHaveText('●○○');
  await expect(page.locator('[data-path-lesson="histogram"]')).toHaveClass(/current/);
  await expect(page.locator('#plStreak')).toHaveText('🔥 1 pv');
  await expect(page.locator('#plXp')).toHaveText('⚡ 10 XP');
  await expect(page.locator('#plReview')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
  await page.reload();
  await expect(page.locator('#plXp')).toHaveText('⚡ 10 XP');
  await expect(page.locator('[data-path-lesson="histogram"]')).toBeEnabled();
});

test('path: every lesson in every module plays without errors; levels climb to a crown; review works', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  const modules = await page.evaluate(() => PATH_MODULES.map(m => ({ id: m.id, lessons: m.units.flatMap(u => u.lessons.map(l => l.id)) })));
  let xp = 0;
  for (const m of modules) {
    await page.locator(`.pl-module[data-module="${m.id}"]`).click();
    for (const id of m.lessons) {
      await page.locator(`[data-path-lesson="${id}"]`).click();
      await finish(page);
      await expect(page.locator('#plDoneXp')).toHaveText('+15 XP');
      xp += 15;
      await page.locator('#plDoneBack').click();
    }
  }
  await expect(page.locator('#plXp')).toHaveText(`⚡ ${xp} XP`);
  // Levels 2 and 3 of one lesson, then practice.
  await page.locator('.pl-module[data-module="core"]').click();
  for (const lvl of [2, 3]) {
    await page.locator('[data-path-lesson="exposure"]').click();
    await expect(page.locator('#plBody[data-kind="learn"]')).toHaveCount(0);
    await finish(page);
    await expect(page.locator('#plDoneLevel')).toHaveText(`Level ${lvl}/3 reached`);
    await page.locator('#plDoneBack').click();
  }
  await expect(page.locator('[data-path-lesson="exposure"]')).toHaveClass(/done/);
  await page.locator('[data-path-lesson="exposure"]').click();
  await finish(page);
  await expect(page.locator('#plDoneXp')).toHaveText('+5 XP');
  await page.locator('#plDoneBack').click();
  await page.locator('#plReview').click();
  await finish(page);
  await expect(page.locator('#plDoneTitle')).toHaveText('Review complete!');
  await expect(page.locator('#plDoneXp')).toHaveText('+10 XP');
  expect(errors).toEqual([]);
});

test('path: 0.5.0 progress carries over as level 1', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('visual-academy-path-01', JSON.stringify({ v: 1, done: { exposure: true, histogram: true }, xp: 30, streak: { count: 2, last: '2026-12-21' } }));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/');
  await expect(page.locator('#plXp')).toHaveText('⚡ 30 XP');
  await expect(page.locator('[data-path-lesson="histogram"]')).toHaveClass(/started/);
  await expect(page.locator('[data-path-lesson="clipping"]')).toHaveClass(/current/);
});

test('path: extras open the tone lessons, and the old lessons home moves to the path once', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('visual-academy-trainer-01', JSON.stringify({ v: 1, mode: 'lessons', best: {}, xp: 0, bestStreak: 0, run: null }));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/');
  await expect(page.locator('#path')).toBeVisible();
  await page.locator('#path [data-open="lessons"]').click();
  await expect(page.locator('.workspace')).toBeVisible();
  await expect(page.locator('.mode-tab[data-mode="path"]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('.workspace')).toBeVisible();
});

test('path: lesson language follows the menu and the photos work offline', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.locator('[data-path-lesson="exposure"]').click();
  await expect(page.locator('#plBody .pl-q')).toHaveText('Exposure = brightness of the whole picture');
  await page.locator('#langSelect').selectOption('fi');
  await expect(page.locator('#plBody .pl-q')).toHaveText('Valotus = koko kuvan kirkkaus');
  // The first learn card shows a photo; later exercises are random and may be text only.
  await expect(page.locator('#plBody canvas').first()).toBeVisible();
  const lit = await page.evaluate(() => { const c = document.querySelector('#plBody canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s; });
  expect(lit).toBeGreaterThan(0);
});

test('path: photo credits are listed in the app for every photo pack 2 picture', async ({ page }) => {
  await page.goto('/?lang=fi');
  const credits = page.locator('.photo-credits');
  await expect(credits.locator('summary')).toHaveText('Kuvien tekijät');
  await credits.locator('summary').click();
  await expect(credits.locator('li')).toHaveCount(12);
  await expect(credits).toContainText('CC BY-SA 4.0');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
});
