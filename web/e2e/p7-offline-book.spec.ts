import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { StoryRequest, StoryResponse } from '../../contracts/api';
import type { AudioClip, Chapter, Diary, Entry, Take } from '../src/storage/models';
import { validateStoryForRequest } from '../src/api/stories';

const fixture = JSON.parse(readFileSync(new URL('../../fixtures/physical-blue-door-sequence.json', import.meta.url), 'utf8'));
interface Rows { diaries: Diary[]; entries: Entry[]; takes: Take[]; chapters: Chapter[]; audio: AudioClip[] }

async function rows(page: Page): Promise<Rows> {
  return page.evaluate(() => new Promise<Rows>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const names = ['diaries', 'entries', 'takes', 'chapters', 'audio'];
      const tx = db.transaction(names, 'readonly'); const result: Record<string, unknown[]> = {};
      for (const name of names) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result as unknown as Rows); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}

async function save(page: Page, key: 'first' | 'rejected' | 'continuation') {
  await page.goto('/today');
  const setup = page.getByRole('textbox', { name: 'World setting', exact: true });
  await Promise.race([setup.waitFor({ state: 'visible' }), page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).waitFor({ state: 'visible' })]);
  if (await setup.isVisible()) { await setup.fill(fixture.world); await page.getByRole('button', { name: 'Use my world', exact: true }).click(); }
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(fixture.inputs[key]);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor();
  const entry = (await rows(page)).entries.find(row => row.originalText === fixture.inputs[key]);
  expect(entry).toBeDefined(); return entry!;
}

async function reviewPlace(page: Page, entryId: string): Promise<StoryRequest> {
  await page.goto(`/diary?entry=${entryId}&view=review&style=fantasy`);
  await page.getByText('Advanced story options', { exact: true }).click();
  const keep = page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true });
  await expect(keep).not.toBeChecked(); await keep.check();
  await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill(fixture.requiredDetail.name);
  const kind = page.getByRole('combobox', { name: 'Detail kind', exact: true });
  await expect(kind).toHaveValue('place'); await expect(kind).toHaveAccessibleDescription(/physical location in the fantasy scene.*fact grounded in that scene/i);
  return JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
}

async function generate(page: Page, request: StoryRequest): Promise<StoryResponse> {
  const ready = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/stories' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  const response = await ready; expect(response.status()).toBe(200);
  expect(response.headers()['x-provider']).toBe('fixture'); expect(response.headers()['x-model']).toBe('fixture-v1');
  expect(response.request().postDataJSON()).toEqual(request);
  const story: StoryResponse = await response.json(); expect(() => validateStoryForRequest(story, request)).not.toThrow();
  await page.waitForURL(url => url.searchParams.get('view') === 'story');
  await expect(page.locator('.story-prose')).toHaveText(story.scene);
  return story;
}

async function capture(page: Page, state: string) {
  const directory = process.env.BLUE_DOOR_PLACE_EVIDENCE_DIR;
  if (directory) mkdirSync(directory, { recursive: true });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const focus = state === 'memory' ? page.getByRole('region', { name: 'Approved memory preview', exact: true })
      : state === 'preview' || state === 'preserved-comedy' ? page.locator('.story-prose') : page.getByRole('heading', { name: 'Your first chapter can begin with any entry.', exact: true });
    await focus.scrollIntoViewIfNeeded(); await expect(focus).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (directory) await page.screenshot({ path: join(directory, `physical-blue-door-${state}-${width}.png`), fullPage: true });
  }
}

test('P7 offline physical Blue Door: accept, reject tower, continue, choose comedy and roll back with originals intact', async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  expect(new URL(baseURL!).hostname).toBe('127.0.0.1');
  const sent: StoryRequest[] = []; const external: string[] = []; let towerFixtures = 0;
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') external.push(url.origin);
    if (url.pathname === '/api/v1/stories' && request.method() === 'POST') sent.push(request.postDataJSON());
  });
  await page.route(url => url.protocol.startsWith('http') && url.hostname !== '127.0.0.1', route => route.abort());
  // This labelled unaccepted tower is the only intercepted story; first/continuation use the actual keyless mock API.
  await page.route(url => url.hostname === '127.0.0.1' && url.pathname === '/api/v1/stories', async route => {
    if (route.request().method() !== 'POST' || route.request().postDataJSON().excerpt !== fixture.inputs.rejected) { await route.continue(); return; }
    towerFixtures++;
    await route.fulfill({ status: 200, contentType: 'application/json', headers: {
      'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'],
    }, body: JSON.stringify(fixture.rejectedResponse) });
  });
  const capabilities = await page.request.get('/api/v1/capabilities'); expect(capabilities.ok()).toBe(true);
  expect(await capabilities.json()).toMatchObject({ serverProfile: 'mock', mode: 'mock', story: { provider: 'fixture', model: 'fixture-v1', available: true } });

  await page.clock.install({ time: new Date('2026-12-25T04:30:00Z') });
  const first = await save(page, 'first'); expect(sent).toEqual([]);
  const firstRequest = await reviewPlace(page, first.entryId);
  expect(firstRequest).toEqual({ excerpt: fixture.inputs.first, style: 'fantasy', language: 'en-IN', context: { setting: fixture.world, requiredDetail: fixture.requiredDetail } });
  const firstStory = await generate(page, firstRequest);
  expect(firstStory.scene).toContain('Blue Door'); expect(firstStory.scene).toMatch(/passage|threshold|entrance/i);
  expect(firstStory.proposal?.detail).toMatchObject(fixture.requiredDetail);
  expect(firstStory.proposal?.detail?.fact).toMatch(/threshold|entrance|passage/i);
  expect((await rows(page)).chapters).toEqual([]); await capture(page, 'preview');
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
  let memory = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await expect(memory.getByRole('region', { name: 'Approved memory preview', exact: true })).toContainText(firstStory.proposal!.detail!.fact);
  await expect(memory.getByRole('checkbox', { name: 'Remember this detail', exact: true })).toBeChecked();
  expect(sent).toHaveLength(1); expect((await rows(page)).chapters).toEqual([]); await capture(page, 'memory');
  await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await expect(memory).not.toBeVisible();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(1);
  let data = await rows(page); const approved = data.chapters[0].memory; const firstBookRevision = data.diaries.find(diary => diary.purpose === 'personal')!.bookRevision;
  expect(approved.facts).toEqual([{ id: expect.any(String), ...firstStory.proposal!.detail }]); expect(sent).toHaveLength(1);
  await page.reload(); expect((await rows(page)).chapters).toHaveLength(1); expect(sent).toHaveLength(1);

  await page.clock.setSystemTime(new Date('2026-12-26T04:30:00Z'));
  const rejected = await save(page, 'rejected'); await page.goto(`/diary?entry=${rejected.entryId}&view=review&style=fantasy`);
  const towerRequest: StoryRequest = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  await generate(page, towerRequest); await expect(page.getByRole('heading', { name: fixture.rejectedResponse.title, exact: true })).toBeVisible();
  expect((await rows(page)).chapters).toHaveLength(1); expect((await rows(page)).chapters[0].memory).toEqual(approved); expect(towerFixtures).toBe(1);
  // Leaving the unaccepted preview rejects it as book history, while preserving its original entry.
  await page.clock.setSystemTime(new Date('2026-12-29T04:30:00Z'));
  const third = await save(page, 'continuation'); await page.reload();
  const continuationRequest = await reviewPlace(page, third.entryId);
  expect(continuationRequest.context).toEqual({ setting: fixture.world, alias: approved.alias, facts: approved.facts.map(({ kind, name, fact }) => ({ kind, name, fact })), recap: approved.recap, ...(approved.thread ? { thread: approved.thread } : {}), requiredDetail: fixture.requiredDetail });
  expect(JSON.stringify(continuationRequest)).not.toMatch(/red tower/i);
  expect(continuationRequest.excerpt).toBe(fixture.inputs.continuation);
  const continuation = await generate(page, continuationRequest);
  expect(continuation.scene).toContain(approved.alias); expect(continuation.scene).toContain('Blue Door'); expect(continuation.scene).not.toMatch(/red tower/i);
  expect(continuation.proposal?.detail).toMatchObject(fixture.requiredDetail); expect(continuation.proposal?.detail?.fact).toMatch(/threshold|entrance|passage/i);
  expect(continuation.proposal?.alias).toBeNull(); expect(continuation.proposal?.bookTitle).toBeNull();
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click(); memory = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).click({ clickCount: 2 }); await expect(memory).not.toBeVisible();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(2); await page.reload();
  data = await rows(page); expect(data.chapters.map(chapter => chapter.number)).toEqual([1, 2]); expect(data.chapters[1].memory.facts).toEqual(approved.facts);
  expect(data.entries.filter(entry => entry.originalText !== null).map(entry => entry.localDate).sort()).toEqual(['2026-12-25', '2026-12-26', '2026-12-29']);
  expect(sent).toHaveLength(3);

  await page.goto(`/diary?entry=${third.entryId}&view=review&style=comedy`);
  const comedyRequest = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(comedyRequest).toEqual({ excerpt: fixture.inputs.continuation, style: 'comedy', language: 'en-IN' });
  const beforeComedy = (await rows(page)).chapters;
  await generate(page, comedyRequest); const comedy = (await rows(page)).takes.find(take => take.style === 'comedy')!;
  expect(comedy.reviewedContext).toBeUndefined(); expect(comedy.proposal).toBeNull(); expect((await rows(page)).chapters).toEqual(beforeComedy);
  await page.goto(`/diary?entry=${third.entryId}&view=story&style=fantasy`); await expect(page.locator('.story-prose')).toHaveText(continuation.scene);

  await page.goto(`/diary?entry=${first.entryId}`); await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(fixture.inputs.correctedFirst);
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  let impact = page.getByRole('dialog', { name: 'Save changes and update your book?', exact: true });
  await expect(impact).toContainText(/2 chapters|chapters 1.*2/i); await impact.getByRole('button', { name: 'Cancel', exact: true }).click();
  data = await rows(page); expect(data.chapters).toHaveLength(2); expect(data.entries.find(entry => entry.entryId === first.entryId)?.originalText).toBe(fixture.inputs.first);
  await page.getByRole('button', { name: 'Save changes', exact: true }).click(); impact = page.getByRole('dialog', { name: 'Save changes and update your book?', exact: true });
  await expect(impact).toContainText(/2 chapters|chapters 1.*2/i); await impact.getByRole('button', { name: 'Save and remove chapters', exact: true }).click();
  await expect.poll(async () => (await rows(page)).chapters.length).toBe(0); await page.reload();
  data = await rows(page); expect(data.chapters).toEqual([]); expect(data.takes).toEqual([comedy]); expect(data.audio).toEqual([]);
  expect(data.entries.filter(entry => entry.originalText !== null)).toHaveLength(3);
  expect(data.entries.find(entry => entry.entryId === first.entryId)?.originalText).toBe(fixture.inputs.correctedFirst);
  expect(data.entries.find(entry => entry.entryId === rejected.entryId)?.originalText).toBe(fixture.inputs.rejected);
  expect(data.entries.find(entry => entry.entryId === third.entryId)?.originalText).toBe(fixture.inputs.continuation);
  const diary = data.diaries.find(item => item.purpose === 'personal')!; expect(diary.setting).toBe(fixture.world); expect(diary.latestChapterNumber).toBe(0); expect(diary.bookRevision).toBeGreaterThan(firstBookRevision);
  await page.goto('/book'); await expect(page.getByRole('heading', { name: 'Your first chapter can begin with any entry.', exact: true })).toBeVisible(); await capture(page, 'rollback');
  await page.goto(`/diary?entry=${third.entryId}&view=story&style=comedy`); await expect(page.locator('.story-prose')).toHaveText(comedy.scene); await capture(page, 'preserved-comedy');
  expect(sent).toHaveLength(4); expect(sent[3]).toEqual(comedyRequest); expect(towerFixtures).toBe(1); expect(external).toEqual([]);
});
