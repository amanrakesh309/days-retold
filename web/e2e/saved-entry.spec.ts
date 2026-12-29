import { expect, test, type Page } from '@playwright/test';

const ORIGINAL = '  I found a paper lantern beside the Blue Door.\nमैंने प्रस्ताव नहीं भेजा।\n<whisper> and [SIGH] are just my words.  ';
const input = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });

interface StoredEntry { diaryId: string; entryId: string; originalText: string | null; draftText: string | null; }
async function entries(page: Page): Promise<StoredEntry[]> {
  return page.evaluate(() => new Promise<StoredEntry[]>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction('entries', 'readonly');
      const request = transaction.objectStore('entries').getAll();
      transaction.oncomplete = () => { db.close(); resolve(request.result); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }));
}

async function save(page: Page, text = ORIGINAL) {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await input(page).fill(text);
  await expect(page.getByText('Draft saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
}

test.beforeEach(async ({ page, baseURL }) => {
  // Local diary actions and opening review must never dispatch processing.
  await page.route('**/*', async route => {
    const request = route.request();
    if (new URL(request.url()).origin !== baseURL || !['GET', 'HEAD'].includes(request.method())) {
      await route.abort();
      throw new Error('Saved-entry checks must make zero processing or external requests.');
    }
    await route.continue();
  });
});

test('Save opens the saved original directly with an explicit cancellable edit', async ({ page }) => {
  await save(page);
  await expect(input(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Done', exact: true })).toHaveCount(0);
  await expect(page).toHaveURL(/\/today\?.*entry=/u);
  await expect(page.getByRole('link', { name: 'Twist this', exact: true })).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByRole('button', { name: 'New entry', exact: true })).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(input(page)).toBeFocused();
  await expect(input(page)).toHaveValue(ORIGINAL);
  await input(page).fill('A staged fictional correction.');
  await expect(page.getByText('Draft saved', { exact: true })).toBeVisible();
  expect((await entries(page)).find(entry => entry.originalText === ORIGINAL)?.draftText).toBe('A staged fictional correction.');
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await expect(input(page)).toHaveCount(0);
  expect((await entries(page)).find(entry => entry.originalText === ORIGINAL)?.draftText).toBeNull();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(input(page)).toHaveValue(ORIGINAL);
  await input(page).fill('A corrected fictional lantern.');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
  expect((await entries(page)).filter(entry => entry.originalText !== null).map(entry => entry.originalText)).toEqual(['A corrected fictional lantern.']);
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Saved original' })).toContainText('A corrected fictional lantern.');
});

test('Twist this opens review without dispatch and returns focus to the same original', async ({ page }) => {
  await save(page);
  const before = (await entries(page)).find(entry => entry.originalText === ORIGINAL)!;
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toHaveValue(ORIGINAL);
  expect((await entries(page)).find(entry => entry.entryId === before.entryId)).toEqual(before);
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Saved original' })).toContainText('I found a paper lantern');
  await expect(page.getByRole('link', { name: 'Twist this', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(input(page)).toHaveValue(ORIGINAL);
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Saved original' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeFocused();
});

test('a failed save after opening Edit keeps the editor and the saved original', async ({ page }) => {
  await save(page);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.name === 'entries') throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('hasn’t been saved');
  await expect(input(page)).toHaveValue(ORIGINAL);
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toHaveCount(0);
  expect((await entries(page)).find(entry => entry.originalText === ORIGINAL)).toBeDefined();
});

test('New entry starts a separate blank draft and each Save preserves the corresponding original', async ({ page }) => {
  await save(page);
  await page.getByRole('button', { name: 'New entry', exact: true }).click();
  await expect(input(page)).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'What stayed with you today?', exact: true })).toBeVisible();
  await input(page).fill('A second fictional memory.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Saved original' })).toContainText('A second fictional memory.');
  expect((await entries(page)).filter(entry => entry.originalText !== null).map(entry => entry.originalText).sort()).toEqual([ORIGINAL, 'A second fictional memory.'].sort());
});

test('settings keep clear out of the task row and preserve keyboard confirmation', async ({ page }) => {
  await save(page);
  const before = await entries(page);
  await expect(page.getByRole('button', { name: 'Clear my diary', exact: true })).toBeHidden();
  const options = page.getByRole('link', { name: 'Settings', exact: true });
  await options.focus();
  await page.keyboard.press('Enter');
  const clear = page.getByRole('button', { name: 'Clear my diary', exact: true });
  await expect(clear).toBeVisible();
  await clear.click();
  const dialog = page.getByRole('dialog', { name: 'Clear this diary?', exact: true });
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await expect(dialog).toContainText('The sample diary stays untouched.');
  await page.keyboard.press('Escape');
  await expect(clear).toBeFocused();
  expect(await entries(page)).toEqual(before);
});

for (const width of [320, 390, 430, 768, 1440]) {
  test(`saved and editing states fit at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await save(page, `${ORIGINAL}\n${'A long fictional name '.repeat(15)}\n${'Lantern'.repeat(24)}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const name of ['Twist this', 'New entry', 'Edit']) {
      const control = name === 'Twist this' ? page.getByRole('link', { name, exact: true }) : page.getByRole('button', { name, exact: true });
      const box = await control.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: testInfo.outputPath(`saved-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(input(page)).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`editing-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
    await page.getByRole('link', { name: 'Diary', exact: true }).click();
    await expect(page.getByRole('article', { name: 'Saved original' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`diary-${width}.png`), fullPage: true });
  });
}
