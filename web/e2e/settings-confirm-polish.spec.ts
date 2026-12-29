import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

async function rows(page: Page) {
  return page.evaluate(() => new Promise<{ entries: any[]; chapters: any[]; diaries: any[] }>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, tx = db.transaction(['entries', 'chapters', 'diaries'], 'readonly');
      const result: any = {};
      for (const name of ['entries', 'chapters', 'diaries']) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}

test.beforeEach(async ({ page, baseURL }) => {
  expect((await (await page.request.get('/api/v1/capabilities')).json()).mode).toBe('mock');
  await page.route('**/*', async route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    await route.continue();
  });
});

test('Settings and How to use preserve a draft, keep models in service details and survive a guide deep-link reload', async ({ page }) => {
  await page.goto('/today'); await button(page, 'Skip and start writing').click();
  const draft = 'A fictional draft waits beside Blue Door.';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(draft);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await link(page, 'Settings').click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText(/\bDemo\b|fixture-v1|sarvam-105b|qwen3:8b/u);
  await expect(button(page, 'Clear my diary')).toBeVisible();
  await link(page, 'How to use').click();
  await expect(page).toHaveURL(/\/settings\?tab=guide$/);
  await page.reload(); await expect(page.getByRole('heading', { name: 'How to use Days Retold', exact: true })).toBeVisible();
  await expect(page.getByText('fixture-v1', { exact: true })).not.toBeVisible();
  await page.getByText('Service details', { exact: true }).click();
  await expect(page.getByText('fixture-v1', { exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'In this guide' }).getByRole('link', { name: 'Recording', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Add words with your voice', exact: true })).toBeFocused();
  await page.reload(); await expect(page.getByRole('heading', { name: 'Add words with your voice', exact: true })).toBeFocused();
  await link(page, 'Back to writing').click();
  await expect(page.getByRole('textbox', { name: 'What stayed with you today?', exact: true })).toHaveValue(draft);
});

test('reader help opens a separate guide with sample scope and preserves the translated title and scene', async ({ page }) => {
  await page.goto('/sample'); await button(page, 'Read in Hindi').click();
  await button(page, 'Show original story').waitFor();
  const title = await page.getByRole('heading', { level: 1 }).textContent(), scene = await page.locator('.story-prose').textContent();
  await page.locator('.story-source > summary').click();
  const help = page.getByRole('link', { name: 'How stories and translations work (opens in a new tab)', exact: true });
  await expect(help).toHaveAttribute('href', '/settings?workspace=sample&tab=guide#stories');
  const popupReady = page.waitForEvent('popup'); await help.click(); const guide = await popupReady;
  await expect(guide).toHaveURL(/\/settings\?workspace=sample&tab=guide#stories$/);
  await expect(guide.getByRole('heading', { name: 'Choose another telling', exact: true })).toBeFocused();
  await expect(guide.getByRole('link', { name: 'Diary settings', exact: true })).toHaveAttribute('href', '/settings?workspace=sample');
  await guide.close();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!); await expect(page.locator('.story-prose')).toHaveText(scene!);
  await expect(button(page, 'Show original story')).toBeVisible();
});

test('edit and delete sheets keep actions reachable, explain surviving content and cancel without changing chapters or originals', async ({ page }) => {
  await page.goto('/diary?workspace=sample');
  await page.locator('#diary-day-2026-12-25').click();
  await page.locator('.entry-list').getByRole('link', { name: /Blue Door/ }).click();
  const before = await rows(page), original = await page.locator('.original-prose').textContent();
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 768, height: 900 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport); await button(page, 'Delete').click();
    const dialog = page.getByRole('dialog', { name: 'Delete this entry?', exact: true });
    await expect(dialog).toContainText('Chapters 1–2 will be removed.'); await expect(dialog).toContainText('Your book will be empty.');
    await expect(dialog.getByRole('heading', { name: 'What stays', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    for (const name of ['Cancel', 'Delete entry']) {
      const bounds = (await dialog.getByRole('button', { name, exact: true }).boundingBox())!;
      expect(bounds.y).toBeGreaterThanOrEqual(0); expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press('Shift+Tab'); await expect(dialog.getByRole('button', { name: 'Delete entry', exact: true })).toBeFocused();
    await page.keyboard.press('Escape'); await expect(button(page, 'Delete')).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  }
  await button(page, 'Edit').click();
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  await editor.fill('A reviewed fictional correction beside Blue Door.'); await page.getByText('Draft saved', { exact: true }).waitFor();
  await button(page, 'Save changes').click();
  const dialog = page.getByRole('dialog', { name: 'Save changes and update your book?', exact: true });
  await expect(dialog).toContainText('Chapters 1–2 will be removed.');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(editor).toHaveValue('A reviewed fictional correction beside Blue Door.'); await expect(button(page, 'Save changes')).toBeFocused();
  const after = await rows(page); expect(after.chapters).toEqual(before.chapters);
  expect(after.entries.map(row => row.originalText)).toEqual(before.entries.map(row => row.originalText));
  expect(after.entries.some(row => row.originalText === original)).toBe(true);
});
