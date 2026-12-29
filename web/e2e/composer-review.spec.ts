import { expect, test, type Page } from '@playwright/test';

const ORIGINAL = '  Fictional diary: I found the Blue Door.\nमैंने प्रस्ताव नहीं भेजा।\nOMIT_FICTIONAL_MARKER  ';
const words = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
const excerpt = (page: Page) => page.getByRole('textbox', { name: 'Words to retell', exact: true });

async function originals(page: Page): Promise<(string | null)[]> {
  return page.evaluate(() => new Promise<(string | null)[]>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, transaction = db.transaction('entries', 'readonly');
      const request = transaction.objectStore('entries').getAll();
      transaction.oncomplete = () => { db.close(); resolve(request.result.map(entry => entry.originalText)); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }));
}
async function start(page: Page) {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await expect(words(page)).toBeVisible();
}
async function save(page: Page, text = ORIGINAL) {
  await start(page); await words(page).fill(text);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
}
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', async route => {
    if (new URL(route.request().url()).origin !== new URL(baseURL!).origin) {
      await route.abort(); throw new Error('The fictional polish checks must stay on loopback.');
    }
    await route.continue();
  });
  const response = await page.request.get('/api/v1/capabilities');
  expect((await response.json()).mode).toBe('mock');
});

test('the compact composer contains Record and Save, grows for 2000-character writing and saves every word locally', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const processing: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') processing.push(request.url()); });
  await start(page);
  const composer = page.locator('.diary-composer');
  await expect(composer.getByRole('button', { name: 'Record', exact: true })).toHaveAccessibleDescription(/Record up to 2 minutes.*before choosing Transcribe/);
  await expect(composer.getByRole('button', { name: 'Save entry', exact: true })).toBeVisible();
  const initial = (await words(page).boundingBox())!;
  expect(initial.height).toBeLessThan(220);
  await expect(words(page)).toHaveCSS('resize', 'none');
  const long = Array.from(`${ORIGINAL}\n${'A fictional lantern kept its exact name.\n'.repeat(70)}`).slice(0, 2000).join('');
  expect(Array.from(long)).toHaveLength(2000);
  await words(page).fill(long);
  await expect(words(page)).toHaveValue(long);
  expect((await words(page).boundingBox())!.height).toBeGreaterThan(initial.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
  expect(await originals(page)).toContain(long);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(words(page)).toHaveValue(long);
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  expect(await originals(page)).toContain(long);
  expect(processing).toEqual([]);
});

test('native review choices preserve the edited copy and send comedy without fantasy context', async ({ page }) => {
  const sent: unknown[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/stories' && request.method() === 'POST') sent.push(request.postDataJSON()); });
  await save(page); await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await expect(excerpt(page)).toHaveAccessibleDescription(/Edit or shorten this copy.*saved entry will not change/);
  await expect(page.getByLabel('Outgoing story fields', { exact: true })).toBeHidden();
  await excerpt(page).fill('A fictional paper lantern.');
  await page.getByRole('radio', { name: 'Hindi', exact: true }).check();
  await page.getByRole('radio', { name: 'Dry comedy', exact: true }).check();
  await expect(excerpt(page)).toHaveValue('A fictional paper lantern.');
  await expect(page.getByRole('radio', { name: 'Hindi', exact: true })).toBeChecked();
  await expect(page.getByRole('region', { name: 'Sharing review' })).toContainText('Your world and book memory stay here.');
  expect(sent).toEqual([]);
  await page.getByText('Sharing details', { exact: true }).click();
  expect(JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}')).toEqual({ excerpt: 'A fictional paper lantern.', style: 'comedy', language: 'hi-IN' });
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect(page.locator('.story-prose')).toBeVisible();
  expect(sent).toEqual([{ excerpt: 'A fictional paper lantern.', style: 'comedy', language: 'hi-IN' }]);
  expect(await originals(page)).toContain(ORIGINAL);
});

test('closed advanced choices stay visible in the sharing summary and survive style changes', async ({ page }) => {
  await save(page); await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  const advanced = page.getByText('Advanced story options', { exact: true });
  await advanced.click();
  await page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true }).check();
  await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill('Blue Door');
  await page.getByRole('textbox', { name: 'Optional name correction', exact: true }).fill('Blue Door');
  await advanced.click();
  await expect(page.getByRole('textbox', { name: 'Name to keep', exact: true })).toBeHidden();
  const sharing = page.getByRole('region', { name: 'Sharing review' });
  await expect(sharing).toContainText('Keep place: Blue Door.');
  await expect(sharing).toContainText('Name correction: Blue Door.');
  await page.getByRole('radio', { name: 'Dry comedy', exact: true }).check();
  await expect.poll(async () => JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}')).not.toHaveProperty('context');
  await page.getByRole('radio', { name: 'Epic fantasy', exact: true }).check();
  await expect(sharing).toContainText('Keep place: Blue Door.');
  const expected = { excerpt: ORIGINAL, style: 'fantasy', language: 'en-IN', context: { setting: 'A city where hidden doors appear at dusk.', nameHint: 'Blue Door', requiredDetail: { kind: 'place', name: 'Blue Door' } } };
  expect(JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}')).toEqual(expected);
  const response = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/stories' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  expect((await response).request().postDataJSON()).toEqual(expected);
  await expect(page.locator('.story-prose')).toContainText('Blue Door');
  expect(await originals(page)).toContain(ORIGINAL);
});
