import { test, expect } from '@playwright/test';

const url = '/lessons/light-direction.html?lang=fi';
const go = page => page.locator('#go').click();
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
async function setLamp(page, angle) {
  const b = await page.locator('#dial').boundingBox(), r = b.width * .375, a = angle * Math.PI / 180;
  await page.locator('#dial').click({ position: { x: b.width / 2 + r * Math.sin(a), y: b.height / 2 + r * Math.cos(a) } });
  await expect(page.locator('#dial')).toHaveAttribute('aria-valuenow', String(angle));
}
const angleOf = async loc => Number(await loc.getAttribute('data-angle'));
async function toFinal(page) {
  await expect(page.locator('#go')).toBeDisabled();
  await setLamp(page, 270); await setLamp(page, 180); await go(page);
  for (let i = 0; i < 3; i++) { await page.locator(`[data-dir="${await angleOf(page.locator('#main'))}"]`).click(); await expect(page.locator('.note.good')).toBeVisible(); await go(page); }
  for (let i = 0; i < 2; i++) {
    await setLamp(page, await angleOf(page.locator('.pair .shot').first())); await go(page);
    await expect(page.locator('#say')).toContainText('Valo täsmää'); await go(page);
  }
}

test('the whole lesson works from the path, keeps old progress and measures a new photo', async ({ page }) => {
  const old = { 'visual-academy-path-01': JSON.stringify({ v: 2, level: { exposure: 2 }, weak: {}, xp: 120, streak: { count: 1, last: '2026-12-29' }, module: 'core' }), 'visual-academy-trainer-01': JSON.stringify({ xp: 55, mode: 'path' }) };
  await page.goto('/lessons/light-direction.html');
  await page.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, old);
  await page.goto('/?lang=fi');
  await page.locator('a.pl-extra', { hasText: 'Valon suunta' }).click();
  await expect(page).toHaveURL(/light-direction\.html\?lang=fi/);
  const kept = await page.evaluate(() => ({ ...localStorage }));
  await toFinal(page);
  await expect(page.locator('h1')).toHaveText('Uusi kuva');
  await expect(page.locator('#go')).toBeDisabled();
  await setLamp(page, await angleOf(page.locator('#main'))); await go(page);
  await expect(page.locator('#go')).toBeDisabled();
  await page.locator('[data-why="edge"]').click(); await go(page);
  await expect(page.locator('h1')).toHaveText('Tunnistit valon suunnan uudesta kuvasta');
  await expect(page.locator('.shade')).toHaveCount(1);
  const after = await page.evaluate(() => ({ ...localStorage }));
  expect(JSON.parse(after['visual-academy-light-01'])).toEqual({ v: 1, done: true, first: { dir: true, why: true }, seen: ['hat'] });
  for (const k in kept) expect(after[k]).toBe(kept[k]);
  expect(JSON.parse(after['visual-academy-path-01']).xp).toBe(120);
  await go(page);
  await expect(page.locator('#path')).toBeVisible();
});

test('a wrong answer shows both photos, and the next final photo is a new one', async ({ page }) => {
  await page.goto(url);
  await setLamp(page, 90); await setLamp(page, 180); await go(page);
  for (let i = 0; i < 3; i++) {
    const a = await angleOf(page.locator('#main'));
    await page.locator(`[data-dir="${(a + 90) % 360}"]`).click();
    await expect(page.locator('.pair .shot')).toHaveCount(2); await expect(page.locator('.note.bad')).toContainText('Ei aivan');
    await expect(page.locator('.shade').first()).toBeVisible();
    await go(page);
  }
  for (let i = 0; i < 2; i++) {
    const a = await angleOf(page.locator('.pair .shot').first());
    for (const w of [0, 90, 270].filter(x => Math.min(Math.abs(x - a), 360 - Math.abs(x - a)) > 30).concat(0).slice(0, 3)) {
      if (Number(await page.locator('#dial').getAttribute('aria-valuenow')) !== w) await setLamp(page, w);
      if (await page.locator('#go').isEnabled()) await go(page);
    }
    if (await page.locator('#extra').count() === 0) { await setLamp(page, 330); await go(page); }
    await page.locator('#extra').click(); await expect(page.locator('.pair')).toContainText('Ratkaisu'); await go(page);
  }
  const first = await page.locator('#main').getAttribute('data-photo');
  await setLamp(page, 30); await go(page); await page.locator('[data-why="dark"]').click(); await go(page);
  await expect(page.locator('h1')).toHaveText('Tämä kannattaa vielä kerrata');
  await expect(page.locator('.note.bad')).toHaveCount(2);
  await page.locator('#extra').click();
  expect(await page.locator('#main').getAttribute('data-photo')).not.toBe(first);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('visual-academy-light-01')).done)).toBe(false);
});

for (const [w, h] of [[360, 640], [390, 844], [1280, 800]]) test(`no overflow and every control is reachable at ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  for (const lang of ['fi', 'en']) {
    await page.goto(`/lessons/light-direction.html?lang=${lang}`);
    expect(await overflow(page)).toBe(false);
    await setLamp(page, 90); await setLamp(page, 180); await go(page); expect(await overflow(page)).toBe(false);
    for (let i = 0; i < 3; i++) { await page.locator('[data-dir="90"]').click(); expect(await overflow(page)).toBe(false); await go(page); }
    await setLamp(page, 30); await go(page); expect(await overflow(page)).toBe(false);
    await expect(page.locator('#go')).toBeInViewport();
  }
});

test('the lamp can be moved with the keyboard', async ({ page }) => {
  await page.goto(url);
  await page.locator('#dial').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('#dial')).toHaveAttribute('aria-valuetext', 'Valo tulee oikealta');
  await expect(page.locator('#dial')).toBeFocused();
});

test('offline: the lesson opens without ever having been visited, with all photos', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.goto(url);
  await toFinal(page);
  expect(await page.locator('#main img').evaluate(i => i.complete && i.naturalWidth)).toBe(640);
  await expect(page.locator('#error')).toBeHidden();
  await context.setOffline(false);
});
