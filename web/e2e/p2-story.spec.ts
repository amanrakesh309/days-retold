import { expect, test, type Page } from '@playwright/test';

const WORLD = 'A floating city where letters travel by kite.';
const ORIGINAL = 'I left a paper boat by the window. OMITTED_FICTIONAL_ZEPLIN_731 stayed behind.';
const EXCERPT = 'I left a paper boat by the window.';

interface Rows {
  entries: { diaryId: string; entryId: string; originalText: string | null }[];
  takes: { diaryId: string; entryId: string; takeId: string; style: string; language: string;
    reviewedExcerpt: string; title: string; scene: string; provider: string; model: string }[];
  chapters: unknown[];
  audio: unknown[];
}
async function rows(page: Page): Promise<Rows> {
  return page.evaluate(() => new Promise<Rows>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const names = ['entries', 'takes', 'chapters', 'audio'];
      const tx = db.transaction(names, 'readonly');
      const result: Record<string, unknown[]> = {};
      for (const name of names) {
        const request = tx.objectStore(name).getAll();
        request.onsuccess = () => { result[name] = request.result; };
      }
      tx.oncomplete = () => { db.close(); resolve(result as unknown as Rows); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function savedEntry(page: Page, text = ORIGINAL) {
  await page.goto('/today');
  await page.getByRole('textbox', { name: 'World setting', exact: true }).fill(WORLD);
  await page.getByRole('button', { name: 'Use my world', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(text);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor();
  return (await rows(page)).entries.find(entry => entry.originalText === text)!;
}
async function create(page: Page) {
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
}
async function review(page: Page, entryId: string, style = 'fantasy') {
  await page.goto(`/diary?entry=${entryId}&view=review&style=${style}`);
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toBeVisible();
}

test('T06/T07 creates separate styles using only the reviewed excerpt and preserves the original', async ({ page, baseURL }) => {
  const bodies: Record<string, unknown>[] = [];
  const external: string[] = [];
  page.on('request', request => {
    if (request.url().endsWith('/api/v1/stories')) bodies.push(request.postDataJSON());
    if (new URL(request.url()).origin !== new URL(baseURL!).origin) external.push(request.url());
  });
  const entry = await savedEntry(page);
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).fill(EXCERPT);
  await create(page);
  await expect.poll(async () => (await rows(page)).takes.length).toBe(1);
  const fantasy = (await rows(page)).takes[0];
  await expect(page.getByRole('heading', { name: fantasy.title, exact: true })).toBeVisible();
  await expect(page.getByText('Preview', { exact: true }).first()).toBeVisible();
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toEqual({ excerpt: EXCERPT, style: 'fantasy', language: 'en-IN', context: { setting: WORLD } });
  expect(JSON.stringify(bodies)).not.toContain('OMITTED_FICTIONAL_ZEPLIN_731');
  expect(fantasy).toMatchObject({ reviewedExcerpt: EXCERPT, provider: 'fixture', model: 'fixture-v1' });
  await review(page, entry.entryId, 'comedy');
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).fill(EXCERPT);
  await page.getByRole('radio', { name: 'Hindi', exact: true }).check();
  await create(page);
  await expect.poll(async () => (await rows(page)).takes.length).toBe(2);
  expect(bodies[1]).toEqual({ excerpt: EXCERPT, style: 'comedy', language: 'hi-IN' });
  const after = await rows(page);
  expect(after.entries.find(row => row.entryId === entry.entryId)?.originalText).toBe(ORIGINAL);
  expect(after.takes.find(take => take.style === 'fantasy')?.takeId).toBe(fantasy.takeId);
  expect(after.takes.find(take => take.style === 'comedy')?.scene).toMatch(/[\u0900-\u097f]/);
  expect(after.chapters).toEqual([]);
  expect(after.audio).toEqual([]);
  expect(external).toEqual([]);
  await page.reload();
  await expect(page.getByRole('heading', { name: after.takes.find(take => take.style === 'comedy')!.title, exact: true })).toBeVisible();
});

test('T14 a failed replacement retains the previous good take and exact original', async ({ page }) => {
  const entry = await savedEntry(page);
  await review(page, entry.entryId);
  await create(page);
  await expect.poll(async () => (await rows(page)).takes.length).toBe(1);
  const before = (await rows(page)).takes[0];
  await review(page, entry.entryId);
  await page.route('**/api/v1/stories', route => route.fulfill({ status: 502, contentType: 'application/json',
    body: JSON.stringify({ code: 'INVALID_STORY', message: 'The scene could not be read. Your saved version is still here.', retryable: true, operationId: 'fictional-failure' }) }));
  await create(page);
  await page.getByRole('dialog', { name: 'Replace this retelling?', exact: true })
    .getByRole('button', { name: 'Replace retelling', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  const after = await rows(page);
  expect(after.takes).toEqual([before]);
  expect(after.entries.find(row => row.entryId === entry.entryId)?.originalText).toBe(ORIGINAL);
  expect(after.chapters).toEqual([]);
  await page.unroute('**/api/v1/stories');
  await create(page);
  await page.getByRole('dialog', { name: 'Replace this retelling?', exact: true })
    .getByRole('button', { name: 'Replace retelling', exact: true }).click();
  await expect.poll(async () => (await rows(page)).takes[0]?.takeId).not.toBe(before.takeId);
  expect((await rows(page)).takes).toHaveLength(1);
  expect((await rows(page)).entries.find(row => row.entryId === entry.entryId)?.originalText).toBe(ORIGINAL);
});

test('T16 deleting in another tab while generation is pending cannot restore the entry', async ({ page, context }) => {
  const entry = await savedEntry(page);
  await review(page, entry.entryId);
  let release!: () => void;
  let received!: () => void;
  const receivedRequest = new Promise<void>(resolve => { received = resolve; });
  const releaseResponse = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/stories', async route => {
    received();
    await releaseResponse;
    try {
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] },
        body: JSON.stringify({ title: 'Late fictional scene', scene: 'The traveller watched a paper boat return.',
          proposal: { bookTitle: 'Paper Rivers', alias: 'The Traveller', detail: null, recap: 'A paper boat returned.', thread: null } }) });
    } catch { /* An aborted route is the expected alternative to rejecting the late database write. */ }
  });
  await create(page);
  await receivedRequest;
  const other = await context.newPage();
  await other.goto(`/diary?entry=${entry.entryId}`);
  await other.getByRole('button', { name: 'Delete', exact: true }).click();
  await other.getByRole('dialog', { name: 'Delete this entry?', exact: true })
    .getByRole('button', { name: 'Delete entry', exact: true }).click();
  release();
  await expect.poll(async () => (await rows(other)).entries.some(row => row.entryId === entry.entryId)).toBe(false);
  await expect(page.getByRole('heading', { name: 'Late fictional scene', exact: true })).toHaveCount(0);
  await page.reload();
  const after = await rows(other);
  expect(after.entries.some(row => row.entryId === entry.entryId)).toBe(false);
  expect(after.takes).toEqual([]);
  expect(after.chapters).toEqual([]);
  expect(after.audio).toEqual([]);
});

test('concurrent tabs cannot overwrite the first successfully stored take with a late response', async ({ page, context }) => {
  const entry = await savedEntry(page);
  await review(page, entry.entryId);
  const other = await context.newPage();
  await review(other, entry.entryId);
  const hold = async (target: Page, title: string) => {
    let release!: () => void;
    let received!: () => void;
    const receivedRequest = new Promise<void>(resolve => { received = resolve; });
    const releaseResponse = new Promise<void>(resolve => { release = resolve; });
    await target.route('**/api/v1/stories', async route => {
      received();
      await releaseResponse;
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] },
        body: JSON.stringify({ title, scene: 'The traveller watched a paper boat return.',
          proposal: { bookTitle: 'Paper Rivers', alias: 'The Traveller', detail: null, recap: 'A paper boat returned.', thread: null } }) });
    });
    return { receivedRequest, release: () => release() };
  };
  const slow = await hold(page, 'The late arrival');
  const fast = await hold(other, 'The first saved arrival');
  await create(page);
  await slow.receivedRequest;
  await create(other);
  await fast.receivedRequest;
  fast.release();
  await expect.poll(async () => (await rows(other)).takes[0]?.title).toBe('The first saved arrival');
  slow.release();
  await expect(page.getByRole('alert')).toBeVisible();
  const after = await rows(other);
  expect(after.takes).toHaveLength(1);
  expect(after.takes[0].title).toBe('The first saved arrival');
  expect(after.entries.find(row => row.entryId === entry.entryId)?.originalText).toBe(ORIGINAL);
  expect(after.chapters).toEqual([]);
});

test('T24 returns from a Hindi fantasy preview to the original, focus and scroll without accepting a chapter', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const original = `${ORIGINAL}\n\n`.repeat(18);
  const entry = await savedEntry(page, original);
  await page.goto(`/diary?entry=${entry.entryId}`);
  // The chapter action remains below the prose; Twist this is now in the heading.
  // Its stable opener ID survives the label changing to Add to my book after generation.
  const opener = page.locator('#book-opener');
  await opener.scrollIntoViewIfNeeded();
  const originalScroll = await page.evaluate(() => window.scrollY);
  expect(originalScroll).toBeGreaterThan(300);
  await opener.click();
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).fill(EXCERPT);
  await page.getByRole('radio', { name: 'Hindi', exact: true }).check();
  await create(page);
  await expect.poll(async () => (await rows(page)).takes.length).toBe(1);
  const take = (await rows(page)).takes[0];
  await expect(page.getByRole('heading', { name: take.title, exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
  await expect(opener).toBeFocused();
  await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - originalScroll)).toBeLessThan(4);
  const after = await rows(page);
  expect(after.entries.find(row => row.entryId === entry.entryId)?.originalText).toBe(original);
  expect(after.takes[0].takeId).toBe(take.takeId);
  expect(after.chapters).toEqual([]);
});
