import { test, expect } from '@playwright/test';

// Answers come from the lesson data itself, so the test follows the content as it changes.
async function solve(page, correct) {
  const [id, idx] = (await page.locator('#plBody').getAttribute('data-ex')).split(':');
  const ex = await page.evaluate(([id, idx]) => PATH_LESSONS.find(l => l.id === id).ex[Number(idx)], [id, idx]);
  if (ex.k === 'learn') { await page.locator('#plCheck').click(); return ex; }
  if (ex.k === 'match') await page.locator('#plMatch').fill(String(correct ? ex.target : -ex.target || 1));
  else if (ex.k === 'level') await page.locator('#plLevel').fill(String(correct ? -ex.angle : ex.angle));
  else await page.locator(`.pl-opt[data-opt="${correct ? ex.a : (ex.a + 1) % (ex.opts || ex.tools).length}"]`).click();
  await page.locator('#plCheck').click();
  await expect(page.locator('#plFeedback')).toHaveClass(correct ? /good/ : /bad/);
  await page.locator('#plCheck').click();
  return ex;
}

test('path: new player starts on the path, finishes a lesson with a mistake, earns XP and a streak', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/?lang=fi');
  await expect(page.locator('#path')).toBeVisible();
  await expect(page.locator('.workspace')).toBeHidden();
  await expect(page.locator('[data-path-lesson="exposure"]')).toHaveClass(/current/);
  await expect(page.locator('[data-path-lesson="histogram"]')).toBeDisabled();
  await page.locator('[data-path-lesson="exposure"]').click();
  await expect(page.locator('#plBody[data-kind="learn"]')).toBeVisible();
  await solve(page, true);
  // One wrong answer: the exercise comes back at the end, and the lesson still finishes.
  const missed = await solve(page, false);
  expect(missed.k).not.toBe('learn');
  let guard = 0;
  while (!(await page.locator('#plDone').isVisible()) && guard++ < 12) await solve(page, true);
  await expect(page.locator('#plDoneXp')).toHaveText('+10 XP');
  await expect(page.locator('#plDoneAcc')).toContainText('75 %');
  await page.locator('#plDoneBack').click();
  await expect(page.locator('[data-path-lesson="exposure"]')).toHaveClass(/done/);
  await expect(page.locator('[data-path-lesson="histogram"]')).toHaveClass(/current/);
  await expect(page.locator('#plStreak')).toHaveText('🔥 1 pv');
  await expect(page.locator('#plXp')).toHaveText('⚡ 10 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
  await page.reload();
  await expect(page.locator('#plXp')).toHaveText('⚡ 10 XP');
  await expect(page.locator('[data-path-lesson="histogram"]')).toBeEnabled();
});

test('path: every lesson can be completed without errors, perfect lessons give a bonus', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  const ids = await page.evaluate(() => PATH_LESSONS.map(l => l.id));
  for (const id of ids) {
    await page.locator(`[data-path-lesson="${id}"]`).click();
    let guard = 0;
    while (!(await page.locator('#plDone').isVisible()) && guard++ < 12) await solve(page, true);
    await expect(page.locator('#plDoneXp')).toHaveText('+15 XP');
    await page.locator('#plDoneBack').click();
  }
  await expect(page.locator('#plXp')).toHaveText(`⚡ ${ids.length * 15} XP`);
  await expect(page.locator('#plAllDone')).toBeVisible();
  // A repeat is allowed and gives practice XP.
  await page.locator('[data-path-lesson="crop"]').click();
  let guard = 0;
  while (!(await page.locator('#plDone').isVisible()) && guard++ < 12) await solve(page, true);
  await expect(page.locator('#plDoneXp')).toHaveText('+5 XP');
  expect(errors).toEqual([]);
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
  await page.locator('#plCheck').click();
  const lit = await page.evaluate(() => { const c = document.querySelector('#plBody canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s; });
  expect(lit).toBeGreaterThan(0);
});
