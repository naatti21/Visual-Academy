import { test, expect } from '@playwright/test';

test('Module 00 composition lesson is reachable from the lessons view in the current language', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('#module00Link')).toBeVisible();
  await page.locator('#langSelect').selectOption('fi');
  await expect(page.locator('#module00Link')).toContainText('Sama kuva, eri tarkoitus');
  await expect(page.locator('#module00Link')).toHaveAttribute('href', './lessons/00a.html?lang=fi');
  await page.locator('[data-mode="trainer"]').click();
  await expect(page.locator('#module00Link')).toBeHidden();
  await page.locator('[data-mode="lessons"]').click();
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
