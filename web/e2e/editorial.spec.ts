import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(baseURL);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
});

test('editorial pages load local fonts, keep recording hints quiet and reserve the binding for saved books', async ({ page }) => {
  for (const route of ['/', '/book', '/diary?workspace=sample', '/settings?workspace=sample', '/sample']) {
    await page.goto(route); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.book-binding')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('400 20px "Instrument Serif"') && document.fonts.check('400 14px "DM Sans"'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeVisible();
  await expect(page.getByText(/Example transcript only|speech is not transcribed in this session/u)).toHaveCount(0);
  await expect(page.locator('.book-binding')).toHaveCount(0);
});

test('accepted book pages flip in both directions without generation and preserve chapter identity after reload', async ({ page }, info) => {
  await page.goto('/book?workspace=sample&chapter=1');
  const volume = page.getByRole('region', { name: 'Saved storybook', exact: true });
  await expect(volume.getByRole('heading', { name: 'The Door Chosen', exact: true })).toBeVisible();
  await expect(volume.getByText('Page 1 of 2', { exact: true })).toBeVisible();
  await expect(page.locator('.book-binding')).toHaveCount(1);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`saved-book-page-one-${width}.png`), fullPage: true, animations: 'disabled' });
  }
  await volume.getByRole('link', { name: 'Next chapter', exact: true }).press('Enter');
  await expect(volume.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await expect(volume.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await page.reload(); await expect(volume.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await volume.getByRole('link', { name: '← Previous chapter', exact: true }).click();
  await expect(volume.getByRole('heading', { name: 'The Door Chosen', exact: true })).toBeVisible();
  await expect(volume.getByText('Page 1 of 2', { exact: true })).toBeVisible();
  await volume.getByRole('link', { name: 'Back to contents', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Chapters', exact: true }).getByRole('link')).toHaveCount(2);
  await expect(page.locator('.book-binding')).toHaveCount(0);
});
