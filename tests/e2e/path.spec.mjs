import { test, expect } from '@playwright/test';

// Exercises are generated at random, so the test reads the one on screen and answers it.
async function solve(page, correct) {
  await expect(page.locator('#plBody')).not.toBeEmpty();
  const ex = await page.evaluate(() => document.getElementById('plBody').vaExercise);
  if (ex.k === 'learn') { await page.locator('#plCheck').click(); return ex; }
  if (ex.k === 'match') await page.locator('#plMatch').fill(String(await page.locator('#plMatch').evaluate((el, v) => { el.value = v; return el.value; }, correct ? ex.target : ex.hue ? (ex.target + 180) % 360 : -ex.target)));
  else if (ex.k === 'level') await page.locator('#plLevel').fill(String(await page.locator('#plLevel').evaluate((el, v) => { el.value = v; return el.value; }, correct ? -ex.angle : ex.angle)));
  else if (ex.k === 'order') for (const i of correct ? ex.order : ex.order.slice().reverse()) await page.locator(`.pl-opt[data-opt="${i}"]`).click();
  else if (ex.k === 'fix') for (const t of ex.tools) await page.locator(`#plFix-${t}`).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, (correct ? -1 : 1) * (ex.flaw[t] || 0));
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
  test.setTimeout(180000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
  // A lesson fills the screen, so the language menu is on the path. The phone's back button returns there.
  await expect(page.locator('#langSelect')).toBeHidden();
  await page.goBack();
  await expect(page.locator('#plHome')).toBeVisible();
  await page.locator('#langSelect').selectOption('fi');
  await page.locator('[data-path-lesson="exposure"]').click();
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

// Puts one exercise of a wanted kind on the screen by replaying the lesson until it comes up.
async function reach(page, lesson, kind) {
  for (let i = 0; i < 40; i++) {
    await page.locator(`[data-path-lesson="${lesson}"]`).click();
    for (let j = 0; j < 12 && !(await page.locator('#plDone').isVisible()); j++) {
      await expect(page.locator('#plBody')).not.toBeEmpty();
      if (await page.locator('#plBody').getAttribute('data-kind') === kind) return page.evaluate(() => document.getElementById('plBody').vaExercise);
      await solve(page, true);
    }
    await page.locator('#plDoneBack').click();
  }
  throw new Error('never saw ' + kind);
}

for (const width of [360, 390]) test(`path: new exercise kinds and picture feedback fit a ${width} px phone`, async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('visual-academy-path-01', JSON.stringify({ v: 2, level: { exposure: 2, histogram: 2, clipping: 2, contrast1: 2, 'exposure-or-contrast': 2, temperature: 2 }, xp: 0, streak: { count: 0, last: '' }, module: 'core' })));
  for (const [lesson, kind] of [['exposure', 'order'], ['exposure', 'predict'], ['exposure', 'fix'], ['exposure', 'pick'], ['exposure-or-contrast', 'compare']]) {
    await page.goto('/?lang=fi');
    const ex = await reach(page, lesson, kind);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(await wide(), kind).toBe(false);
    await expect(page.locator('#plCheck')).toBeInViewport();
    if (kind === 'fix') for (const t of ex.tools) await page.locator(`#plFix-${t}`).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, ex.flaw[t] || 0);
    else if (kind === 'order') for (const i of ex.order.slice().reverse()) await page.locator(`.pl-opt[data-opt="${i}"]`).click();
    else await page.locator(`.pl-opt[data-opt="${(ex.a + 1) % ex.opts.length}"]`).click();
    await page.locator('#plCheck').click();
    await expect(page.locator('#plFeedback')).toHaveClass(/bad/);
    if (kind === 'order') await expect(page.locator('#plBody .pl-opt').first()).toHaveAttribute('data-opt', String(ex.order[0]));
    else if (kind !== 'predict') await expect(page.locator('#plBody .pl-evidence')).toBeVisible();
    expect(await wide(), kind + ' answered').toBe(false);
    await expect(page.locator('#plCheck')).toBeInViewport();
  }
});

test('glossary: list, a term with a draggable before/after picture, and underlined words in lessons', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/?lang=fi');
  await page.locator('#plGlossary').click();
  await expect(page.locator('#plTerm')).toBeVisible();
  await page.locator('#plTerm [data-term="contrast"]').click();
  await expect(page.locator('#plTermTitle')).toHaveText('Kontrasti');
  const wipe = page.locator('#plTerm .pl-wipe'); await expect(wipe).toBeVisible();
  const box = await wipe.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 40); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.2, box.y + 40); await page.mouse.up();
  expect(Math.abs(Number(await wipe.locator('input').inputValue()) - 20)).toBeLessThan(3);
  await page.locator('#plTermClose').click();
  await page.locator('[data-path-lesson="exposure"]').click();
  await page.locator('#plBody .pl-term[data-term="ev"]').click();
  await expect(page.locator('#plTermTitle')).toHaveText('EV');
  await page.locator('#plTermClose').click();
  await expect(page.locator('#plLesson')).toBeVisible();
  // Something missed? The teaching can be reopened during the exercises, with its pictures.
  await expect(page.locator('#plRecall')).toBeHidden();
  while (await page.locator('#plBody').getAttribute('data-kind') === 'learn') { await page.locator('#plCheck').click(); await expect(page.locator('#plBody')).not.toBeEmpty(); }
  await page.locator('#plRecall').click();
  await expect(page.locator('#plTermTitle')).toHaveText('Valotus');
  await expect(page.locator('#plTerm .pl-wipe')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
  await page.locator('#plTermClose').click();
  await expect(page.locator('#plCheck')).toBeDisabled();
});
