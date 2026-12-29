import { expect, test, type Page, type TestInfo } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const original = 'Fictional diary: I left a letter beside Blue Door and waited for the rain to stop.';

async function capture(page: Page, info: TestInfo, name: string) {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const settings = (await link(page, new URL(page.url()).pathname === '/' ? 'Sign in' : 'Settings').boundingBox())!;
    expect(settings.width).toBeGreaterThanOrEqual(44); expect(settings.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true, animations: 'disabled' });
  }
}
async function saved(page: Page) {
  await page.goto('/today'); await button(page, 'Skip and start writing').click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await button(page, 'Save entry').click();
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(baseURL);
    return route.continue();
  });
});

test('storybook opening, writing and saved pages keep the original and single explicit Save action', async ({ page }, info) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await capture(page, info, 'welcome');
  await link(page, 'Start my diary').click(); await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).waitFor();
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  await editor.fill(original); await capture(page, info, 'writing');
  await button(page, 'Save entry').click(); await page.getByRole('heading', {name:'Saved entry',exact:true}).waitFor(); await capture(page, info, 'saved');
  await link(page, 'Diary').click(); await expect(page.locator('.original-prose')).toHaveText(original); await capture(page, info, 'diary');
  expect(posts).toBe(0);
});

test('storybook review, reader, memory and book keep chapter confirmation explicit', async ({ page }, info) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  await saved(page); await link(page, 'Twist this').click(); await button(page, 'Create story').waitFor(); await capture(page, info, 'review');
  await button(page, 'Create story').click(); await button(page, 'Add to my book').waitFor(); await capture(page, info, 'preview');
  await button(page, 'Add to my book').click(); const memory = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await expect(memory).toBeVisible(); await capture(page, info, 'memory'); await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/book' && url.searchParams.get('chapter') === '1'); await capture(page, info, 'chapter');
  await link(page, 'Back to contents').click(); await expect(page.getByRole('navigation', { name: 'Chapters' }).getByRole('link')).toHaveCount(1); await capture(page, info, 'book');
  await link(page, 'Settings').click(); await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor(); await capture(page, info, 'settings');
  await link(page, 'Diary').click(); await expect(page.locator('.original-prose')).toHaveText(original); await button(page, 'Delete').click(); await capture(page, info, 'delete');
  await page.getByRole('dialog', { name: 'Delete this entry?', exact: true }).getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('.original-prose')).toHaveText(original); expect(posts).toBe(1);
});

test('paper pages retain Hindi and writing access at text zoom and without artwork', async ({ page }, info) => {
  await page.goto('/sample'); await button(page, 'Read in Hindi').click(); await button(page, 'Show original story').waitFor();
  await page.setViewportSize({ width: 768, height: 900 }); await page.evaluate(() => { document.body.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('.story-prose')).toBeVisible(); await page.screenshot({ path: info.outputPath('hindi-css-zoom-200.png'), fullPage: true });
  await page.evaluate(() => { document.body.style.zoom = ''; });
  await page.route('**/assets/*.png', route => route.abort());
  await page.goto('/today'); await button(page, 'Skip and start writing').click(); await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original); await button(page, 'Save entry').click(); await link(page, 'Diary').click();
  await expect(page.locator('.original-prose')).toHaveText(original); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
