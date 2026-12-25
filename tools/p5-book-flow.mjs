import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export const fixture = JSON.parse(await readFile(new URL('../fixtures/book-sequence.json', import.meta.url), 'utf8'));
export const world = 'A lantern city where hidden doors appear at dusk.';
export const dates = { first: '2026-12-25', rejected: '2026-12-26', continuation: '2026-12-29' };
export async function rows(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const names = ['diaries', 'entries', 'takes', 'chapters', 'audio']; const tx = db.transaction(names, 'readonly'); const result = {};
      for (const name of names) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
export async function saveInput(page, base, key) {
  await page.clock.setSystemTime(new Date(`${dates[key]}T04:30:00Z`)); await page.goto(`${base}/today`);
  const setup = page.getByRole('textbox', { name: 'World setting', exact: true });
  await Promise.race([setup.waitFor({ state: 'visible' }), page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).waitFor({ state: 'visible' })]);
  if (await setup.isVisible()) { await setup.fill(world); await page.getByRole('button', { name: 'Use my world', exact: true }).click(); }
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(fixture.inputs[key]);
  await page.getByText('Draft saved', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
  const data = await rows(page); const entry = data.entries.find(item => item.originalText === fixture.inputs[key]); assert.ok(entry, 'The fictional original was not saved.'); return entry;
}
export async function review(page, base, entryId) {
  await page.goto(`${base}/diary?entry=${entryId}&view=review&style=fantasy`);
  await page.getByRole('textbox', { name: 'Story excerpt', exact: true }).waitFor();
}
export async function generateReviewed(page) {
  const result = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/stories' && response.request().method() === 'POST', { timeout: 65000 });
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  const replace = page.getByRole('dialog', { name: 'Replace this retelling?', exact: true });
  const next = await Promise.race([result.then(() => 'response'), replace.waitFor({ state: 'visible', timeout: 65000 }).then(() => 'replace')]);
  if (next === 'replace') await replace.getByRole('button', { name: 'Replace retelling', exact: true }).click();
  const response = await result; const body = await response.json();
  return { status: response.status(), provider: response.headers()['x-provider'], model: response.headers()['x-model'], request: response.request().postDataJSON(), response: body };
}
export async function openMemory(page) {
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click(); const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true }); await dialog.waitFor();
  await Promise.race([dialog.getByRole('textbox', { name: 'Book title', exact: true }).waitFor({ state: 'visible' }), dialog.getByText(/Your book keeps/).waitFor({ state: 'visible' })]); return dialog;
}
export async function confirmMemory(page, dialog) {
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await dialog.waitFor({ state: 'hidden' });
}
export async function assertMemory(page, count) {
  const data = await rows(page); assert.equal(data.chapters.length, count); assert.ok(!JSON.stringify(data.chapters.map(item => item.memory)).match(/red tower|<whisper>|\[SIGH\]/iu)); return data;
}
