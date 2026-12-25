import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const fixture = JSON.parse(readFileSync(new URL('../../fixtures/book-sequence.json', import.meta.url), 'utf8'));
const world = 'A lantern city where hidden doors appear at dusk.';
interface Rows { diaries: any[]; entries: any[]; takes: any[]; chapters: any[]; audio: any[] }
async function rows(page: Page): Promise<Rows> {
  return page.evaluate(() => new Promise<Rows>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const names = ['diaries', 'entries', 'takes', 'chapters', 'audio']; const tx = db.transaction(names, 'readonly'); const result: Record<string, any[]> = {};
      for (const name of names) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result as unknown as Rows); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function save(page: Page, key: 'first' | 'rejected' | 'continuation' = 'first') {
  const original = fixture.inputs[key]; await page.goto('/today');
  const setup = page.getByRole('textbox', { name: 'World setting', exact: true });
  await Promise.race([setup.waitFor({ state: 'visible' }), page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).waitFor({ state: 'visible' })]);
  if (await setup.isVisible()) { await setup.fill(world); await page.getByRole('button', { name: 'Use my world', exact: true }).click(); }
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByText('Draft saved', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
  return (await rows(page)).entries.find(row => row.originalText === original);
}
async function generate(page: Page, entryId: string, style = 'fantasy') {
  await page.goto(`/diary?entry=${entryId}&view=review&style=${style}`);
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await page.waitForURL(url => url.searchParams.get('view') === 'story');
}
async function memoryReview(page: Page) {
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
  return page.getByRole('dialog', { name: 'What the book will remember', exact: true });
}
async function accept(page: Page, double = false) {
  const dialog = await memoryReview(page);
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click({ clickCount: double ? 2 : 1 });
  await expect(dialog).not.toBeVisible();
}

test('T09–T13 Blue Door survives reload and a date gap; rejected tower never enters memory; correction preserves originals and comedy', async ({ page }) => {
  const sent: any[] = []; page.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/stories' && request.method() === 'POST') sent.push(request.postDataJSON()); });
  await page.clock.install({ time: new Date('2026-12-25T04:30:00Z') });
  const first = await save(page); await generate(page, first.entryId); const postsBeforeAccept = sent.length; await accept(page); expect(sent).toHaveLength(postsBeforeAccept);
  let data = await rows(page); expect(data.chapters).toHaveLength(1); expect(data.chapters[0].memory.alias).toBe('The Architect'); expect(data.chapters[0].memory.facts[0].name).toBe('Blue Door');
  await page.clock.setSystemTime(new Date('2026-12-26T04:30:00Z')); const second = await save(page, 'rejected'); await generate(page, second.entryId); expect((await rows(page)).chapters).toHaveLength(1);
  await page.clock.setSystemTime(new Date('2026-12-29T04:30:00Z')); const third = await save(page, 'continuation'); await page.reload();
  await page.goto(`/diary?entry=${third.entryId}&view=review&style=fantasy`);
  const outgoing = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(outgoing.context.alias).toBe('The Architect'); expect(JSON.stringify(outgoing.context)).toContain('Blue Door'); expect(JSON.stringify(outgoing.context)).not.toMatch(/red tower/i);
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await page.waitForURL(url => url.searchParams.get('view') === 'story');
  await accept(page, true); data = await rows(page); expect(data.chapters).toHaveLength(2); expect(data.chapters.map(chapter => chapter.number)).toEqual([1, 2]);
  expect(data.entries.filter(entry => entry.originalText !== null).map(entry => entry.localDate).sort()).toEqual(['2026-12-25', '2026-12-26', '2026-12-29']);
  expect(JSON.stringify(data.chapters.map(chapter => chapter.memory))).not.toMatch(/red tower|<whisper>|\[SIGH\]/i);
  await page.goto('/book'); await expect(page.getByRole('heading', { name: 'The City of Doors', exact: true })).toBeVisible();
  await generate(page, third.entryId, 'comedy'); const comedy = (await rows(page)).takes.find(take => take.style === 'comedy'); expect(comedy).toBeTruthy();
  await page.goto(`/diary?entry=${first.entryId}`); await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A corrected fictional first memory.'); await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  const impact = page.getByRole('dialog'); await expect(impact).toContainText(/2 chapters|chapters 1.*2/i);
  await impact.getByRole('button', { name: 'Cancel', exact: true }).click(); expect((await rows(page)).chapters).toHaveLength(2);
  await page.getByRole('button', { name: 'Save changes', exact: true }).click(); await page.getByRole('dialog', { name: 'Save changes and update your book?', exact: true }).getByRole('button', { name: 'Save and remove chapters', exact: true }).click();
  data = await rows(page); expect(data.chapters).toEqual([]); expect(data.entries.filter(entry => entry.originalText !== null)).toHaveLength(3); expect(data.entries.find(entry => entry.entryId === second.entryId).originalText).toBe(fixture.inputs.rejected);
  expect(data.diaries.find(diary => diary.purpose === 'personal').setting).toBe(world); expect(data.takes.find(take => take.takeId === comedy.takeId)).toBeTruthy(); expect(data.takes.filter(take => take.style === 'fantasy')).toEqual([]); expect(data.audio).toEqual([]);
});

test('T11 two tabs confirming the same source create one immutable chapter without processing POSTs', async ({ page, context }) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  const entry = await save(page); await generate(page, entry.entryId); const other = await context.newPage(); await other.goto(`/diary?entry=${entry.entryId}&view=story&style=fantasy`);
  const first = await memoryReview(page); const second = await memoryReview(other); const before = posts;
  await Promise.allSettled([first.getByRole('button', { name: 'Confirm chapter', exact: true }).click(), second.getByRole('button', { name: 'Confirm chapter', exact: true }).click()]);
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1); expect(posts).toBe(before); await page.reload(); expect((await rows(page)).chapters).toHaveLength(1);
});

test('T20 acceptance quota failure aborts every book change and allows only an explicit local retry', async ({ page }) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  const entry = await save(page); await generate(page, entry.entryId); const before = await rows(page);
  await page.evaluate(() => {
    (window as any).p5FailChapterWrites = true;
    for (const method of ['add', 'put'] as const) { const original = IDBObjectStore.prototype[method]; (IDBObjectStore.prototype as any)[method] = function (...args: any[]) { if (this.name === 'chapters' && (window as any).p5FailChapterWrites) throw new DOMException('Synthetic chapter quota failure', 'QuotaExceededError'); return (original as any).apply(this, args); }; }
  });
  const dialog = await memoryReview(page); await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible(); const data = await rows(page); expect(data.chapters).toEqual([]); expect(data.diaries[0].bookRevision).toBe(before.diaries[0].bookRevision); expect(data.takes).toEqual(before.takes); expect(posts).toBe(1);
  await page.evaluate(() => { (window as any).p5FailChapterWrites = false; }); await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1); expect(posts).toBe(1);
});

test('T13 omitting Blue Door clears summary context and blocks its manual reintroduction without changing approved memory', async ({ page }) => {
  const entry = await save(page); await generate(page, entry.entryId); await accept(page); const next = await save(page, 'rejected');
  await page.goto(`/diary?entry=${next.entryId}&view=review&style=fantasy`); await page.getByRole('checkbox', { name: 'Include Blue Door', exact: true }).uncheck();
  const outgoing = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(outgoing.context.facts ?? []).toEqual([]); expect(outgoing.context).not.toHaveProperty('recap'); expect(outgoing.context).not.toHaveProperty('thread');
  const recap = page.getByRole('textbox', { name: 'Recap', exact: true }); await recap.fill('The Blue Door returned.'); await expect(page.getByRole('button', { name: 'Create story', exact: true })).toBeDisabled();
  await recap.fill(''); const sent = page.waitForRequest(request => new URL(request.url()).pathname === '/api/v1/stories' && request.method() === 'POST');
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); expect(JSON.stringify((await sent).postDataJSON())).not.toContain('Blue Door'); await page.waitForURL(url => url.searchParams.get('view') === 'story');
  const data = await rows(page); expect(data.chapters).toHaveLength(1); expect(data.chapters[0].memory.facts[0].name).toBe('Blue Door');
});

test('the first chapter requires a writer-supplied title and alias when the valid response omits them', async ({ page }) => {
  await page.route('**/api/v1/stories', async route => { const response = await route.fetch(); const body = await response.json(); await route.fulfill({ response, json: { ...body, proposal: { ...body.proposal, bookTitle: null, alias: null } } }); });
  const entry = await save(page); await generate(page, entry.entryId); const dialog = await memoryReview(page); const confirm = dialog.getByRole('button', { name: 'Confirm chapter', exact: true });
  await expect(confirm).toBeDisabled(); await dialog.getByRole('textbox', { name: 'Book title', exact: true }).fill('The City of Doors'); await dialog.getByRole('textbox', { name: 'Alias', exact: true }).fill('The Architect');
  await confirm.click(); await expect.poll(async () => (await rows(page)).chapters.length).toBe(1); const memory = (await rows(page)).chapters[0].memory; expect(memory.bookTitle).toBe('The City of Doors'); expect(memory.alias).toBe('The Architect');
});

test('T18 clearing an accepted personal book rotates only that workspace and preserves the separate sample', async ({ page }) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  const entry = await save(page); await generate(page, entry.entryId); await accept(page); const personal = (await rows(page)).diaries.find(diary => diary.purpose === 'personal');
  await page.goto('/sample'); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor(); const sampleBefore = (await rows(page)).diaries.find(diary => diary.purpose === 'sample');
  await page.goto('/book'); await page.getByRole('button', { name: 'Clear my diary', exact: true }).click(); await page.getByRole('dialog', { name: 'Clear this diary?', exact: true }).getByRole('button', { name: 'Clear diary', exact: true }).click();
  await page.getByRole('link', { name: 'Start my diary', exact: true }).click(); await expect(page.getByRole('textbox', { name: 'World setting', exact: true })).toBeVisible(); const data = await rows(page); const replacement = data.diaries.find(diary => diary.purpose === 'personal');
  expect(replacement.diaryId).not.toBe(personal.diaryId); expect(replacement.setting).toBeNull(); expect(replacement.setupComplete).toBe(false); expect(data.diaries.find(diary => diary.purpose === 'sample')).toEqual(sampleBefore);
  for (const records of [data.entries, data.takes, data.chapters, data.audio]) expect(records.filter(item => item.diaryId === personal.diaryId)).toEqual([]); expect(posts).toBe(1);
});

test('T16 acceptance while regeneration is in flight keeps the accepted take immutable', async ({ page, context }) => {
  const entry = await save(page); await generate(page, entry.entryId); const original = (await rows(page)).takes[0];
  const reviewDialog = await memoryReview(page); const other = await context.newPage();
  let release!: () => void; let received!: () => void;
  const started = new Promise<void>(resolve => { received = resolve; }); const finish = new Promise<void>(resolve => { release = resolve; });
  await other.route('**/api/v1/stories', async route => {
    const response = await route.fetch(); received(); await finish;
    try { await route.fulfill({ response }); } catch { /* A cancelled generation cannot overwrite the accepted take. */ }
  });
  await other.goto(`/diary?entry=${entry.entryId}&view=review&style=fantasy`); await other.getByRole('button', { name: 'Create story', exact: true }).click();
  await other.getByRole('dialog', { name: 'Replace this retelling?', exact: true }).getByRole('button', { name: 'Replace retelling', exact: true }).click(); await started;
  await reviewDialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1); release(); await other.reload();
  const data = await rows(page); expect(data.takes.find(take => take.takeId === original.takeId)?.scene).toBe(original.scene); expect(data.chapters).toHaveLength(1); expect(data.chapters[0].takeId).toBe(original.takeId);
});

test('B05 a late silent audio response after confirmed source correction cannot restore derived data', async ({ page, context }) => {
  await page.route('**/api/v1/capabilities', async route => {
    const response = await route.fetch(); const caps = await response.json();
    await route.fulfill({ response, json: { ...caps, allowedOperations: [...caps.allowedOperations, 'narrations'], narration: { ...caps.narration, provider: 'fixture', model: 'p5-silent-fixture', codec: 'wav', fixtureAvailable: true, directionEnabled: false, voices: [{ id: 'p5-silent', label: 'Fictional silent test clip', language: 'en-IN' }], defaults: { fantasy: 'p5-silent', comedy: null } } } });
  });
  const entry = await save(page); await generate(page, entry.entryId); await accept(page);
  let release!: () => void; let received!: () => void;
  const started = new Promise<void>(resolve => { received = resolve; }); const finish = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/narrations', async route => {
    received(); await finish;
    const bytes = Buffer.alloc(3244); bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8); bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22); bytes.writeUInt32LE(16000, 24); bytes.writeUInt32LE(32000, 28); bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(bytes.length - 44, 40);
    try { await route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'X-Provider': 'fixture', 'X-Model': 'p5-silent-fixture', 'X-Operation-Id': route.request().headers()['idempotency-key'] }, body: bytes }); } catch { /* The cancelled silence fixture is intentionally never played. */ }
  });
  await page.getByRole('button', { name: 'Listen', exact: true }).click(); await started;
  const other = await context.newPage(); await other.goto(`/diary?entry=${entry.entryId}`); await other.getByRole('button', { name: 'Edit', exact: true }).click();
  await other.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('The corrected fictional source stays here.'); await other.getByRole('button', { name: 'Save changes', exact: true }).click();
  await other.getByRole('dialog', { name: 'Save changes and update your book?', exact: true }).getByRole('button', { name: 'Save and remove chapters', exact: true }).click(); release();
  await expect.poll(async () => (await rows(other)).chapters.length).toBe(0); await page.reload();
  const data = await rows(other); expect(data.audio).toEqual([]); expect(data.takes).toEqual([]); expect(data.entries[0].originalText).toBe('The corrected fictional source stays here.');
});
