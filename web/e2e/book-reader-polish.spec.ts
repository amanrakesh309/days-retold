import { expect, test } from '@playwright/test';
import sample from '../../fixtures/public-sample.json' with { type: 'json' };

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', async route => {
    const request = route.request();
    if (new URL(request.url()).origin !== baseURL || !['GET','HEAD'].includes(request.method())) {
      await route.abort(); throw new Error('Saved book browsing must make zero processing or external requests.');
    }
    await route.continue();
  });
});

test('chapter navigation uses historical memory, restores the contents link and opens saved Hindi without processing', async ({ page }) => {
  await page.goto('/book?workspace=sample');
  const chapter = (number: number) => page.getByRole('link', { name: `Chapter ${number} · ${sample.chapters[number - 1].title}`, exact: true });
  await chapter(1).click();
  await expect(page.locator('.story-prose')).toHaveText(sample.chapters[0].scene);
  const memory = page.locator('.reader-content > .book-memory');
  await memory.locator('summary').click();
  await expect(memory).toContainText(sample.chapters[0].recap);
  await expect(memory).toContainText(sample.chapters[0].thread);
  await expect(memory).not.toContainText(sample.chapters[1].thread);
  await page.getByRole('link', { name: 'Next chapter', exact: true }).click();
  await expect(page.locator('.story-prose')).toHaveText(sample.chapters[1].scene);
  await expect(memory).toContainText(sample.chapters[1].recap);
  await expect(memory).not.toContainText(sample.chapters[0].thread);
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('heading', { name: sample.chapters[1].hindiTitle, exact: true })).toBeVisible();
  await expect(page.locator('.story-prose[lang="hi"]')).toHaveText(sample.chapters[1].hindi);
  await page.getByRole('button', { name: 'Show original story', exact: true }).click();
  await page.getByRole('link', { name: 'Back to contents', exact: true }).click();
  await expect(chapter(2)).toBeFocused();
  await chapter(2).click(); await page.getByRole('link', { name: 'Back to my book', exact: true }).click();
  await expect(chapter(2)).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Chapters' }).getByRole('link')).toHaveCount(2);
});

test('book and reader remain readable without artwork across phone and desktop layouts', async ({ page }) => {
  await page.route('**/assets/*.png', route => route.abort());
  await page.goto('/book?workspace=sample');
  const last = page.getByRole('link', { name: `Chapter 2 · ${sample.chapters[1].title}`, exact: true });
  await last.click(); await expect(page.locator('.story-prose')).toHaveText(sample.chapters[1].scene);
  for (const width of [320,390,430,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const name of ['Back to my book','Back to contents']) {
      const box = await page.getByRole('link', {name,exact:true}).boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await page.getByRole('link', { name: 'Back to contents', exact: true }).click(); await expect(last).toBeFocused();
  await page.goto('/book');
  await expect(page.getByRole('heading', { name: 'Your first chapter can begin with any entry.', exact: true })).toBeVisible();
  await page.getByRole('link', {name:'Open Diary',exact:true}).click();
  await expect(page.getByText('Your first saved entry will appear here.',{exact:false})).toBeVisible();
  await page.goto('/book?workspace=sample');
  await expect(page.getByRole('navigation', { name: 'Chapters' }).getByRole('link')).toHaveCount(2);
});
