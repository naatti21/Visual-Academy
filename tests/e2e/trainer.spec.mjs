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

  // Lessons are untouched and still the default surface when switching back.
  await page.locator('[data-mode="lessons"]').click();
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
