import { expect, test } from '@playwright/test';

test('the illustrated Diary preserves selected originals, retelling return focus and readable navigation when images fail', async ({ page, baseURL }) => {
  let posts = 0;
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== baseURL) return route.abort();
    if (request.method() === 'POST') { expect(url.pathname).toBe('/api/v1/stories'); posts++; }
    return route.continue();
  });
  const original = 'I found a paper lantern beside Blue Door and wrote a letter before the rain.';
  const first = 'A fictional red tower was drawn on an envelope.';
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const link = (name: string) => page.getByRole('link', { name, exact: true });
  await page.goto('/today'); await button('Skip and start writing').click();
  await editor.fill(first); await button('Save entry').click(); await button('New entry').click();
  await editor.fill(original); await button('Save entry').click();
  await link('Twist this').click(); await button('Create story').click(); await button('Add to my book').waitFor();
  await link('Back to diary').click(); await link('Retwist').click();
  await page.getByRole('radio', { name: 'Dry comedy', exact: true }).check();
  await button('Create story').click(); await page.locator('.story-prose').waitFor(); await link('Back to diary').click();
  const entry = page.getByRole('article', { name: 'Saved original' });
  await expect(entry).toContainText(original);
  await expect(page.getByRole('navigation', { name: 'Saved retellings' })).toBeVisible();
  await link('Read epic fantasy').click(); await link('Back to diary').click(); await expect(link('Read epic fantasy')).toBeFocused();
  await page.route('**/assets/*.png', route => route.abort()); await page.reload();
  await expect(entry).toContainText(original);
  await expect(link('Read epic fantasy')).toBeVisible(); await expect(link('Read dry comedy')).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const box = await entry.boundingBox(); expect(box!.width).toBeGreaterThan(width >= 1024 ? 420 : 230);
    for (const name of ['Today', 'Diary', 'My Book']) {
      const box = await link(name).boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  }
  const entries = page.getByRole('navigation', { name: 'Diary entries' });
  await entries.getByRole('link').filter({ hasText: first }).click(); await expect(entry).toContainText(first);
  await expect(page.getByRole('navigation', { name: 'Saved retellings' })).toHaveCount(0);
  await entries.getByRole('link').filter({ hasText: original }).click(); await expect(entry).toContainText(original);
  await expect(link('Read epic fantasy')).toBeVisible();
  await button('Edit').click(); await expect(editor).toHaveValue(original);
  await editor.fill('A staged fictional correction.'); await button('Cancel edit').click();
  await expect(entry).toContainText(original); await expect(button('Edit')).toBeFocused();
  expect(posts).toBe(2);
});
