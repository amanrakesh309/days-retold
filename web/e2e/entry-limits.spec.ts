import { expect, test, type Page } from '@playwright/test';
import { installSyntheticRecording } from '../../tools/entry-limits-flow.mjs';
const editor = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
async function start(page: Page) { await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click(); }
async function stored(page: Page) {
  return page.evaluate(() => new Promise<Record<string, Record<string, unknown>[]>>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => { const db = opening.result, tx = db.transaction(['diaries','entries','audio'], 'readonly'), data: Record<string, Record<string, unknown>[]> = {};
      for (const name of ['diaries','entries','audio']) { const req = tx.objectStore(name).getAll(); req.onsuccess = () => { data[name] = req.result; }; }
      tx.oncomplete = () => { db.close(); resolve(data); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
});
test('500 world characters and 2000 diary/excerpt characters survive Unicode input and reload without silent clipping', async ({ page }) => {
  await page.goto('/today'); const world = page.getByRole('textbox', { name: 'World setting', exact: true });
  await world.fill('🌿'.repeat(501)); await expect(world).toHaveValue('🌿'.repeat(501));
  await expect(page.getByRole('button', { name: 'Use my world', exact: true })).toBeDisabled();
  await world.fill('🌿'.repeat(500)); await page.getByRole('button', { name: 'Use my world', exact: true }).click();
  const maximum = '🌿'.repeat(2000), over = maximum + 'क';
  await editor(page).fill(over); await expect(page.getByText('Draft saved', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save entry', exact: true })).toBeDisabled();
  await page.reload(); await expect(editor(page)).toHaveValue(over);
  expect((await stored(page)).entries.some(e => e.originalText !== null)).toBe(false);
  await editor(page).fill(maximum); await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Done', exact: true })).toHaveCount(0);
  const rows = await stored(page); expect(rows.diaries.find(d => d.purpose === 'personal')?.setting).toBe('🌿'.repeat(500));
  expect(rows.entries.find(e => e.originalText !== null)?.originalText).toBe(maximum);
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toHaveValue(maximum);
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add to my book', exact: true })).toBeVisible();
});
test('two simulated minutes stop automatically, send four real mock API requests after consent, and insert only reviewed text', async ({ page }) => {
  await installSyntheticRecording(page); await start(page); await editor(page).fill('A fictional beginning.');
  await page.clock.install(); await page.getByRole('button', { name: 'Record', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
  await page.clock.fastForward(30000); await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toBeVisible();
  await page.clock.fastForward(90000); await expect(page.getByText('Recording ready · 120 seconds', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).entryLimitsProbe.posts)).toEqual([]);
  expect(await page.evaluate(() => (window as any).entryLimitsProbe.stopped)).toBe(1);
  await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
  const transcript = page.getByRole('textbox', { name: 'Transcript', exact: true }); await expect(transcript).toBeVisible();
  const posts = await page.evaluate(() => (window as any).entryLimitsProbe.posts);
  expect(posts).toHaveLength(4); expect(new Set(posts.map((p: any) => p.operationId)).size).toBe(4);
  for (const post of posts) expect(post).toMatchObject({ bytes: 960044, samples: 480000, riff: 'RIFF', wave: 'WAVE', sampleRate: 16000, channels: 1, bits: 16, mode: 'mock' });
  await expect(editor(page)).toHaveValue('A fictional beginning.');
  await transcript.fill('A reviewed ending at Blue Door.'); await page.getByRole('button', { name: 'Insert transcript', exact: true }).click();
  await expect(editor(page)).toHaveValue('A fictional beginning.\n\nA reviewed ending at Blue Door.');
  const before = await stored(page); expect(before.audio).toEqual([]); expect(before.entries.every(e => e.originalText === null)).toBe(true);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
  expect((await stored(page)).entries.find(e => e.originalText)?.originalText).toBe('A fictional beginning.\n\nA reviewed ending at Blue Door.');
});
