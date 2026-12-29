import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  expect((await (await page.request.get('/api/v1/capabilities')).json()).mode).toBe('mock');
  await page.route('**/*', async route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    await route.continue();
  });
});

test('short and populated pages retain the same app frame and all five destinations at phone, tablet and web sizes', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
  for (const width of [320, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    let previous: { x: number; width: number } | undefined;
    for (const route of ['/home', '/files', '/book', '/diary?workspace=sample', '/book?workspace=sample', '/sample']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const navigation = page.getByRole('navigation', { name: 'Your diary' });
      await expect(navigation.getByRole('link')).toHaveCount(5);
      for (const name of ['Home', 'Today', 'All files', 'Diary', 'My Book']) await expect(navigation.getByRole('link', { name, exact: true })).toBeVisible();
      const frame = await page.locator('.journal').boundingBox();
      expect(frame).not.toBeNull(); expect(frame!.y).toBeGreaterThanOrEqual(0); expect(frame!.height + frame!.y * 2).toBeGreaterThanOrEqual(900);
      if (previous) { expect(frame!.x).toBe(previous.x); expect(frame!.width).toBe(previous.width); }
      previous = frame!;
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  expect(posts).toEqual([]);
});

test('memory review keeps confirmation reachable, traps focus, cancels safely and saves only the approved memory', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') posts.push(new URL(request.url()).pathname); });
  await page.goto('/today');
  await button(page, 'Skip and start writing').click();
  const original = 'Fictional diary: a paper lantern waited beside Blue Door.';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await button(page, 'Save entry').click();
  await link(page, 'Twist this').click();
  await button(page, 'Create story').click();
  await button(page, 'Add to my book').waitFor();
  const previewUrl = page.url();
  expect(posts).toEqual(['/api/v1/stories']);
  await page.route('**/assets/*.png', route => route.abort());
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await button(page, 'Add to my book').click();
    const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
    await expect(dialog.getByRole('textbox', { name: 'Book title', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    const confirm = dialog.getByRole('button', { name: 'Confirm chapter', exact: true });
    const bounds = (await confirm.boundingBox())!;
    expect(bounds.y).toBeGreaterThanOrEqual(0); expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
    await dialog.getByRole('textbox', { name: 'Recap', exact: true }).fill('A fictional recap that will be cancelled.');
    await dialog.getByText('Review complete memory', { exact: true }).click();
    await expect(dialog.getByRole('region', { name: 'Approved memory preview' })).toContainText('A fictional recap that will be cancelled.');
    await confirm.focus(); await page.keyboard.press('Tab');
    await expect(dialog.getByRole('textbox', { name: 'Book title', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(button(page, 'Add to my book')).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    expect(page.url()).toBe(previewUrl);
  }
  await button(page, 'Add to my book').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Recap', exact: true }).fill('The Keeper waited beside Blue Door.');
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await expect(page).toHaveURL(/\/book\?chapter=1$/);
  await page.locator('.reader-content > .book-memory > summary').click();
  await expect(page.locator('.reader-content > .book-memory')).toContainText('The Keeper waited beside Blue Door.');
  expect(posts).toEqual(['/api/v1/stories']);
  const diaryUrl = new URL(previewUrl); diaryUrl.searchParams.delete('view'); diaryUrl.searchParams.delete('style');
  await page.goto(diaryUrl.toString());
  await expect(page.locator('.original-prose')).toHaveText(original);
});
