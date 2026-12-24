import { expect, test } from '@playwright/test';

test('fictional sample navigation makes no API calls or writes', async ({ page }) => {
  const apiRequests: string[] = [];
  const externalRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
    if (!['127.0.0.1', 'localhost'].includes(new URL(request.url()).hostname)) externalRequests.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: /Try a sample/ }).click();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await expect(page.getByText('Fictional sample')).toBeVisible();
  await page.getByText('The moment behind the story').click();
  await expect(page.getByText('“I finally let someone hear the story I wrote.”')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to diary' }).click();
  await expect(page.getByRole('heading', { name: /What stayed/ })).toBeVisible();
  expect(apiRequests).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
});

for (const [name, width, height] of [['mobile', 390, 844], ['tablet', 768, 1024], ['desktop', 1440, 900]] as const) {
  test(`${name} shell and reader fit the viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const route of ['/', '/diary', '/book', '/sample']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: window.innerWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport);
    }
  });
}
