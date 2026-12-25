import { expect, test } from '@playwright/test';

test('fictional sample navigation stays local and needs no processing operation', async ({ page }) => {
  const processingRequests: string[] = [];
  const externalRequests: string[] = [];
  const errors: string[] = [];
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
      externalRequests.push(url.origin);
      await route.abort();
    } else if (!['GET', 'HEAD'].includes(request.method())) {
      processingRequests.push(`${request.method()} ${url.pathname}`);
      await route.abort();
    } else {
      await route.continue();
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: /Try a sample/ }).click();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await expect(page.getByText('Fictional sample', { exact: true }).first()).toBeVisible();
  await page.getByText('The moment behind the story').click();
  await expect(page.getByText('“I finally let someone hear the story I wrote.”')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to diary' }).click();
  await expect(page).toHaveURL(/\/diary\?workspace=sample/);
  await expect(page.getByRole('link', { name: 'Leave sample', exact: true })).toBeVisible();
  expect(processingRequests).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
});

for (const [name, width, height] of [['small phone', 320, 844], ['mobile', 390, 844], ['large phone', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]] as const) {
  test(`${name} shell, setup, editor and reader fit the viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const route of ['/', '/diary', '/book', '/sample']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: window.innerWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport);
    }
    await page.goto('/');
    await page.getByRole('link', { name: 'Start my diary', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'World setting', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'What stayed with you today?', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
