import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { StoryRequest, StoryResponse } from '../../contracts/api';
import { validateStoryForRequest } from '../src/api/stories';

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
async function fictionalStoryResponse(page: Page, response: StoryResponse) {
  let posts = 0;
  await page.route(url => url.hostname === '127.0.0.1' && url.pathname === '/api/v1/stories', async route => {
    expect(route.request().method()).toBe('POST'); posts++;
    await route.fulfill({ status: 200, contentType: 'application/json', headers: {
      'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'],
    }, body: JSON.stringify(response) });
  });
  return () => posts;
}
async function captureBlueDoorReview(page: Page, result: 'detail' | 'no-detail') {
  const directory = process.env.BLUE_DOOR_EVIDENCE_DIR;
  if (!directory) return;
  mkdirSync(directory, { recursive: true });
  const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await dialog.getByRole('region', { name: 'Approved memory preview', exact: true }).scrollIntoViewIfNeeded();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: join(directory, `blue-door-${result}-${width}.png`), fullPage: true });
  }
}
async function captureRequiredNamedDetail(page: Page, state: 'review' | 'unmet') {
  const directory = process.env.BLUE_DOOR_CONTRACT_EVIDENCE_DIR;
  if (directory) mkdirSync(directory, { recursive: true });
  for (const width of state === 'review' ? [320, 390, 430, 1440] : [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const control = state === 'review' ? page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true }) : page.getByRole('alert');
    await control.scrollIntoViewIfNeeded(); await expect(control).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (directory) await page.screenshot({ path: join(directory, `required-named-detail-${state}-${width}.png`), fullPage: true });
  }
}

test('required named detail: keyless mock generation keeps Blue Door pending until the writer confirms one chapter', async ({ page }) => {
  const sent: StoryRequest[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (url.hostname === '127.0.0.1' && url.pathname === '/api/v1/stories' && request.method() === 'POST') sent.push(request.postDataJSON()); });
  const entry = await save(page);
  const capabilities = await page.request.get('/api/v1/capabilities'); expect(capabilities.ok()).toBe(true);
  expect(await capabilities.json()).toMatchObject({ serverProfile: 'mock', mode: 'mock', story: { provider: 'fixture', model: 'fixture-v1', available: true } });
  await page.goto(`/diary?entry=${entry.entryId}&view=review&style=fantasy`);
  const optIn = page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true });
  await page.getByText('Advanced story options', { exact: true }).click();
  await expect(optIn).not.toBeChecked(); await optIn.check();
  await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill('Blue Door');
  await expect(page.getByRole('combobox', { name: 'Detail kind', exact: true })).toHaveValue('place');
  const reviewed: StoryRequest = { excerpt: fixture.inputs.first, style: 'fantasy', language: 'en-IN', context: { setting: world, requiredDetail: { kind: 'place', name: 'Blue Door' } } };
  expect(JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}')).toEqual(reviewed);
  expect(sent).toEqual([]); expect((await rows(page)).chapters).toEqual([]);
  await captureRequiredNamedDetail(page, 'review'); expect(sent).toEqual([]);
  const responseReady = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/stories' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  const response = await responseReady; expect(response.status()).toBe(200);
  expect(response.headers()['x-provider']).toBe('fixture'); expect(response.headers()['x-model']).toBe('fixture-v1');
  const body = await response.json(); expect(() => validateStoryForRequest(body, reviewed)).not.toThrow();
  expect(body.proposal.detail).toMatchObject({ kind: 'place', name: 'Blue Door', fact: expect.any(String) });
  await page.waitForURL(url => url.searchParams.get('view') === 'story'); await expect(page.locator('.story-prose')).toHaveText(body.scene);
  let data = await rows(page); expect(data.chapters).toEqual([]); expect(data.takes).toHaveLength(1); expect(data.takes[0].reviewedContext).toEqual(reviewed.context); expect(sent).toEqual([reviewed]);
  const dialog = await memoryReview(page);
  await expect(dialog.getByRole('checkbox', { name: 'Remember this detail', exact: true })).toBeChecked();
  expect((await rows(page)).chapters).toEqual([]); expect(sent).toHaveLength(1);
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await expect(dialog).not.toBeVisible();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1);
  await page.goto(`/diary?entry=${entry.entryId}&view=story&style=fantasy`); await page.reload(); await expect(page.locator('.story-prose')).toHaveText(body.scene);
  data = await rows(page); expect(data.chapters).toHaveLength(1); expect(data.chapters[0].memory.facts).toEqual([{ id: expect.any(String), ...body.proposal.detail }]);
  expect(data.entries.find(row => row.entryId === entry.entryId).originalText).toBe(fixture.inputs.first); expect(sent).toEqual([reviewed]);
});

test('required named detail: an HTTP 200 recap without the requested detail preserves the prior preview and saved audio', async ({ page }) => {
  const sent: StoryRequest[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (url.hostname === '127.0.0.1' && url.pathname === '/api/v1/stories' && request.method() === 'POST') sent.push(request.postDataJSON()); });
  const entry = await save(page); await generate(page, entry.entryId); const oldTake = (await rows(page)).takes[0];
  expect(sent).toHaveLength(1); expect(sent[0]).toEqual({ excerpt: fixture.inputs.first, style: 'fantasy', language: 'en-IN', context: { setting: world } });
  const audioFixture = await page.evaluate(({ diaryId, takeId, scene }) => new Promise<{ cacheKey: string; bytes: number[] }>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const tx = db.transaction('audio', 'readwrite');
      const wav = new ArrayBuffer(46); const view = new DataView(wav);
      const signature = (offset: number, value: string) => Array.from(value).forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
      signature(0, 'RIFF'); view.setUint32(4, 38, true); signature(8, 'WAVE'); signature(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); signature(36, 'data'); view.setUint32(40, 2, true);
      const cacheKey = 'required-detail-fictional-silence';
      tx.objectStore('audio').add({ cacheKey, diaryId, takeId, text: scene, language: 'en-IN', voiceId: 'fictional-silence', model: 'required-detail-silent-fixture', provider: 'fixture', format: 'wav', delivery: 'plain', rulesVersion: 1, partIndex: 0, finalScript: scene, blob: new Blob([wav], { type: 'audio/wav' }), size: wav.byteLength, lastPlayedAt: null });
      tx.oncomplete = () => { db.close(); resolve({ cacheKey, bytes: Array.from(new Uint8Array(wav)) }); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }), { diaryId: oldTake.diaryId, takeId: oldTake.takeId, scene: oldTake.scene });
  const before = await rows(page); expect(before.audio).toHaveLength(1); expect(before.chapters).toEqual([]);
  await page.goto(`/diary?entry=${entry.entryId}&view=review&style=fantasy`);
  await page.getByText('Advanced story options', { exact: true }).click();
  await page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true }).check();
  await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill('Blue Door');
  const reviewed: StoryRequest = { excerpt: fixture.inputs.first, style: 'fantasy', language: 'en-IN', context: { setting: world, requiredDetail: { kind: 'place', name: 'Blue Door' } } };
  expect(JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}')).toEqual(reviewed); expect(sent).toHaveLength(1);
  let intercepted = 0;
  await page.route(url => url.hostname === '127.0.0.1' && url.pathname === '/api/v1/stories', async route => {
    expect(route.request().method()).toBe('POST'); intercepted++;
    const response: StoryResponse = { ...fixture.responses.first, title: 'Incomplete named detail fixture', proposal: { ...fixture.responses.first.proposal, detail: null, recap: 'The Architect chose the Blue Door.' } };
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] }, body: JSON.stringify(response) });
  }, { times: 1 });
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); expect(sent).toHaveLength(1);
  await page.getByRole('dialog', { name: 'Replace this retelling?', exact: true }).getByRole('button', { name: 'Replace retelling', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('The story did not include the named detail you asked to keep. Your saved entry and earlier retelling are still here.');
  await expect(page.getByRole('link', { name: oldTake.title, exact: true })).toBeVisible(); await expect(page.getByRole('textbox', { name: 'Name to keep', exact: true })).toHaveValue('Blue Door');
  await captureRequiredNamedDetail(page, 'unmet');
  let after = await rows(page); expect(after.takes).toEqual(before.takes); expect(after.entries).toEqual(before.entries); expect(after.audio).toEqual(before.audio); expect(after.chapters).toEqual(before.chapters); expect(sent).toEqual([sent[0], reviewed]); expect(intercepted).toBe(1);
  await page.getByRole('link', { name: oldTake.title, exact: true }).click(); await expect(page.locator('.story-prose')).toHaveText(oldTake.scene); await page.reload(); await expect(page.locator('.story-prose')).toHaveText(oldTake.scene);
  after = await rows(page); expect(after.takes).toEqual(before.takes); expect(after.entries).toEqual(before.entries); expect(after.audio).toEqual(before.audio); expect(after.chapters).toEqual(before.chapters);
  const audioBytes = await page.evaluate(cacheKey => new Promise<number[]>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const request = db.transaction('audio', 'readonly').objectStore('audio').get(cacheKey);
      request.onsuccess = () => { db.close(); if (!request.result) { reject(new Error('The saved silence fixture was removed.')); return; } request.result.blob.arrayBuffer().then((bytes: ArrayBuffer) => resolve(Array.from(new Uint8Array(bytes))), reject); }; request.onerror = () => { db.close(); reject(request.error); };
    };
  }), audioFixture.cacheKey);
  expect(audioBytes).toEqual(audioFixture.bytes); expect(sent).toHaveLength(2); expect(intercepted).toBe(1);
});

test('Blue Door proposal: explicit detail is accepted once and a complete scene beyond 500 characters survives reload', async ({ page }) => {
  const detail = { kind: 'place' as const, name: 'Blue Door', fact: 'It was chosen at dusk.' };
  const scene = 'The Architect chose the Blue Door at dusk. '
    + 'He carried his paper plans along the quiet lantern-lit street. '.repeat(8)
    + 'At the final step, he spoke the Blue Door’s name and kept the way clear.';
  expect(scene.length).toBeGreaterThan(500); expect(scene.length).toBeLessThanOrEqual(800);
  const posts = await fictionalStoryResponse(page, { ...fixture.responses.first, scene, proposal: { ...fixture.responses.first.proposal, detail } });
  const entry = await save(page); await generate(page, entry.entryId);
  await expect(page.locator('.story-prose')).toHaveText(scene);
  const dialog = await memoryReview(page);
  await expect(dialog.getByRole('region', { name: 'Approved memory preview', exact: true })).toContainText('Recurring details · 1 of 3');
  await expect(dialog.getByRole('region', { name: 'Approved memory preview', exact: true })).toContainText(detail.fact);
  await expect(dialog.getByRole('checkbox', { name: 'Remember this detail', exact: true })).toBeChecked();
  expect((await rows(page)).chapters).toEqual([]); expect(posts()).toBe(1);
  await captureBlueDoorReview(page, 'detail');
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await expect(dialog).not.toBeVisible();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1);
  await page.goto(`/diary?entry=${entry.entryId}&view=story&style=fantasy`); await page.reload();
  await expect(page.locator('.story-prose')).toHaveText(scene);
  const data = await rows(page);
  expect(data.takes).toHaveLength(1); expect(data.takes[0].scene).toBe(scene);
  expect(data.chapters).toHaveLength(1); expect(data.chapters[0].memory.facts).toEqual([{ id: expect.any(String), ...detail }]);
  expect(data.entries.find(row => row.entryId === entry.entryId).originalText).toBe(fixture.inputs.first);
  const next = await save(page, 'continuation'); await page.goto(`/diary?entry=${next.entryId}&view=review&style=fantasy`);
  const outgoing = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(outgoing.context.facts).toEqual([detail]); expect(outgoing.context.alias).toBe('The Architect');
  expect(posts()).toBe(1);
});

test('Blue Door proposal: a recap with no detail stays empty and cancel preserves the original and saved take', async ({ page }) => {
  const response: StoryResponse = { ...fixture.responses.first, proposal: { ...fixture.responses.first.proposal, detail: null } };
  const posts = await fictionalStoryResponse(page, response);
  const entry = await save(page); await generate(page, entry.entryId); const before = await rows(page);
  const dialog = await memoryReview(page); const preview = dialog.getByRole('region', { name: 'Approved memory preview', exact: true });
  await expect(preview).toContainText('Recurring details · 0 of 3'); await expect(preview).toContainText('No recurring details.');
  await expect(preview).toContainText('The Architect chose the Blue Door.');
  await expect(dialog.getByRole('checkbox', { name: 'Remember this detail', exact: true })).toHaveCount(0);
  expect(before.chapters).toEqual([]); expect(before.takes).toHaveLength(1); expect(before.takes[0].proposal.detail).toBeNull();
  await captureBlueDoorReview(page, 'no-detail');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); await expect(dialog).not.toBeVisible(); await page.reload();
  await expect(page.locator('.story-prose')).toHaveText(response.scene);
  const after = await rows(page); expect(after.entries).toEqual(before.entries); expect(after.takes).toEqual(before.takes);
  expect(after.chapters).toEqual([]); expect(posts()).toBe(1);
  await page.goto('/book'); await expect(page.getByRole('heading', { name: 'Your first chapter can begin with any entry.', exact: true })).toBeVisible();
  expect((await rows(page)).chapters).toEqual([]); expect(posts()).toBe(1);
});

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
  await page.goto(`/diary?entry=${next.entryId}&view=review&style=fantasy`); await page.locator('summary').filter({ hasText: /^Story settings/ }).click(); await page.getByRole('checkbox', { name: 'Include Blue Door', exact: true }).uncheck();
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
  await page.goto('/book'); await page.getByText('Diary options', { exact: true }).click(); await page.getByRole('button', { name: 'Clear my diary', exact: true }).click(); await page.getByRole('dialog', { name: 'Clear this diary?', exact: true }).getByRole('button', { name: 'Clear diary', exact: true }).click();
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
