import { expect, test, type Page } from '@playwright/test';
import { writerStorage } from './writer-storage';

const WORLD = 'A floating city where letters travel by kite.';
const ORIGINAL = '  I did not send the proposal.\n<whisper> is literal, as is [SIGH].\nमैंने प्रस्ताव नहीं भेजा।  ';

interface DiaryRow {
  diaryId: string;
  workspaceKey: string;
  profile: string;
  purpose: string;
  setting: string | null;
  setupComplete: boolean;
  latestChapterNumber: number;
  bookRevision: number;
}
interface EntryRow {
  diaryId: string;
  entryId: string;
  localDate: string;
  originalText: string | null;
  draftText: string | null;
  revision: number;
  draftRevision: number;
}
interface StoredRows {
  diaries: DiaryRow[];
  entries: EntryRow[];
  takes: { diaryId: string; takeId: string }[];
  chapters: { diaryId: string; number: number }[];
  audio: { diaryId: string; cacheKey: string }[];
}

/** Observe the real application boundary; abort any forbidden dispatch before it leaves the browser. */
const observations = new WeakMap<Page, { writes: string[]; external: string[]; errors: string[] }>();
async function observeLocalTraffic(page: Page) {
  const result = { writes: [] as string[], external: [] as string[], errors: [] as string[] };
  observations.set(page, result);
  page.on('pageerror', (error) => result.errors.push(error.message));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
      result.external.push(url.origin);
      await route.abort();
    } else if (!['GET', 'HEAD'].includes(request.method())
      || (url.pathname.startsWith('/api/') && url.pathname !== '/api/v1/capabilities')) {
      result.writes.push(`${request.method()} ${url.pathname}`);
      await route.abort();
    } else {
      await route.continue();
    }
  });
  return result;
}
test.beforeEach(async ({ page }) => {
  await observeLocalTraffic(page);
});
test.afterEach(async ({ page }) => {
  const result = observations.get(page)!;
  expect(result.writes, 'Local diary actions must not dispatch provider operations').toEqual([]);
  expect(result.external, 'The diary must not contact external services').toEqual([]);
  expect(result.errors, 'Storage failures must be handled without unhandled browser errors').toEqual([]);
});

async function storedRows(page: Page): Promise<StoredRows> {
  return page.evaluate(async () => {
    const databases = await indexedDB.databases();
    if (!databases.some((database) => database.name === 'twisted-diary')) {
      return { diaries: [], entries: [], takes: [], chapters: [], audio: [] };
    }
    return new Promise<StoredRows>((resolve, reject) => {
      const opening = indexedDB.open('twisted-diary');
      opening.onerror = () => reject(opening.error);
      opening.onsuccess = () => {
        const db = opening.result;
        const names = ['diaries', 'entries', 'takes', 'chapters', 'audio'] as const;
        const transaction = db.transaction([...names], 'readonly');
        const result: Record<string, unknown[]> = {};
        names.forEach((name) => {
          const request = transaction.objectStore(name).getAll();
          request.onsuccess = () => { result[name] = request.result; };
        });
        transaction.oncomplete = () => { db.close(); resolve(result as unknown as StoredRows); };
        transaction.onerror = () => { db.close(); reject(transaction.error); };
      };
    });
  });
}

function personal(rows: StoredRows) {
  const diary = rows.diaries.find((row) => row.profile === 'mock' && row.purpose === 'personal' && row.workspaceKey.includes(':writer:'));
  expect(diary, 'The personal diary belongs to its server profile').toBeDefined();
  return diary!;
}

function editor(page: Page) {
  return page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
}

async function startDiary(page: Page, setting: string | null = WORLD) {
  // The legacy direct route still supports an explicit world setup. The landing-to-writer journey is covered in journal-workspace.
  await page.goto('/today');
  await expect(page.getByRole('textbox', { name: 'World setting', exact: true })).toBeVisible();
  if (setting === null) {
    await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  } else {
    await page.getByRole('textbox', { name: 'World setting', exact: true }).fill(setting);
    await page.getByRole('button', { name: 'Use my world', exact: true }).click();
  }
  await expect(editor(page)).toBeVisible();
}

async function save(page: Page, text: string) {
  await editor(page).fill(text);
  await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Entry saved' })).toBeVisible();
}

test('T02 saves the original exactly across reload without interpreting control-like text', async ({ page }) => {
  await startDiary(page);
  await save(page, ORIGINAL);
  await page.reload();
  const rows = await storedRows(page);
  const own = personal(rows);
  const saved = rows.entries.filter((row) => row.diaryId === own.diaryId && row.originalText !== null);
  expect(saved).toHaveLength(1);
  expect(saved[0].originalText).toBe(ORIGINAL);
  expect(saved[0].draftText).toBeNull();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('link', { name: /I did not send the proposal/ }).click();
  await expect(page.getByText(/<whisper> is literal, as is \[SIGH\]/)).toBeVisible();
  expect((await storedRows(page)).takes).toEqual([]);
  expect((await storedRows(page)).audio).toEqual([]);
});

test('an unfinished draft survives reload without becoming a saved original', async ({ page }) => {
  await startDiary(page);
  await editor(page).fill('The fictional lantern is still being mended.');
  await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
  const before = await storedRows(page);
  const own = personal(before);
  expect(before.entries.filter((row) => row.diaryId === own.diaryId && row.originalText !== null)).toEqual([]);
  await page.reload();
  await expect(editor(page)).toHaveValue('The fictional lantern is still being mended.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Entry saved' })).toBeVisible();
  expect((await storedRows(page)).entries.filter((row) => row.originalText !== null)).toHaveLength(1);
});

test('an immediate reload after typing either recovers the draft or protects the unsaved page', async ({ page }) => {
  await startDiary(page);
  const text = 'INTERRUPTED_DRAFT_MARKER: The fictional sentence was just written.';
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.type());
    await dialog.dismiss();
  });
  await editor(page).fill(text);
  try {
    await page.reload({ timeout: 5000 });
  } catch (error) {
    // A cancelled beforeunload is the permitted alternative to committing before reload.
    if (!dialogs.includes('beforeunload')) throw error;
  }
  expect(dialogs.every((type) => type === 'beforeunload')).toBe(true);
  await expect(editor(page)).toHaveValue(text);
  expect((await storedRows(page)).entries.filter((row) => row.originalText !== null)).toEqual([]);
});

test('T22 remembers a chosen world, resumes writing, and leaves the book empty', async ({ page }) => {
  await startDiary(page);
  const own = personal(await storedRows(page));
  expect(own.setting).toBe(WORLD);
  expect(own.setupComplete).toBe(true);
  expect(own.latestChapterNumber).toBe(0);
  expect(own.bookRevision).toBe(0);
  await page.goto('/');
  await page.getByRole('link', { name: 'Open my diary', exact: true }).click();
  await page.getByRole('link', { name: 'Open today’s diary', exact: true }).click();
  await expect(editor(page)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'World setting', exact: true })).toHaveCount(0);
  expect(personal(await storedRows(page)).diaryId).toBe(own.diaryId);
  await page.getByRole('link', { name: 'My Book', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Your first chapter can begin with any entry/ })).toBeVisible();
  expect((await storedRows(page)).chapters).toEqual([]);
});

for (const choice of ['skip', 'blank'] as const) {
  test(`T23 ${choice} chooses the default world locally and remembers setup`, async ({ page }) => {
    await startDiary(page, choice === 'skip' ? null : '');
    expect(personal(await storedRows(page)).setting).toBe('A city where hidden doors appear at dusk.');
    await save(page, `A fictional ${choice} entry, with no story generation.`);
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'World setting', exact: true })).toHaveCount(0);
    const rows = await storedRows(page);
    expect(personal(rows).setupComplete).toBe(true);
    expect(rows.chapters).toEqual([]);
    expect(rows.takes).toEqual([]);
  });
}

test('multiple entries on one date survive as separate saved originals', async ({ page }) => {
  await startDiary(page);
  await save(page, 'ENTRY_ONE: A fictional paper lantern stayed lit.');
  await page.getByRole('button', { name: 'New entry', exact: true }).click();
  await save(page, 'ENTRY_TWO: A fictional kite found its way home.');
  const rows = await storedRows(page);
  const own = personal(rows);
  const originals = rows.entries.filter((row) => row.diaryId === own.diaryId && row.originalText !== null);
  expect(originals).toHaveLength(2);
  expect(new Set(originals.map((row) => row.localDate)).size).toBe(1);
  await page.reload();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await expect(page.getByRole('link', { name: /ENTRY_ONE:/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /ENTRY_TWO:/ })).toBeVisible();
});

test('staged edits preserve the saved original until confirmation and Cancel discards the edit', async ({ page }) => {
  await startDiary(page);
  await save(page, 'ENTRY_ONE: A fictional paper lantern stayed lit.');
  const originals = (await storedRows(page)).entries.filter((row) => row.originalText !== null);
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('link', { name: /ENTRY_ONE:/ }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await editor(page).fill('ENTRY_ONE: The fictional lantern is now blue.');
  await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
  const rows = await storedRows(page);
  // Locate by the saved text rather than relying on IndexedDB key ordering.
  const originalFirst = originals.find((row) => row.originalText!.startsWith('ENTRY_ONE:'))!;
  const first = rows.entries.find((row) => row.entryId === originalFirst.entryId)!;
  expect(first.originalText).toBe('ENTRY_ONE: A fictional paper lantern stayed lit.');
  expect(first.draftText).toBe('ENTRY_ONE: The fictional lantern is now blue.');
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  expect((await storedRows(page)).entries.find((row) => row.entryId === first.entryId)!.draftText).toBeNull();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await editor(page).fill('ENTRY_ONE: The fictional lantern is now green.');
  await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect.poll(async () => (await storedRows(page)).entries.find((row) => row.entryId === first.entryId)?.originalText)
    .toBe('ENTRY_ONE: The fictional lantern is now green.');
});

test('cancelled deletion preserves both entries and confirmation removes only the selected original', async ({ page }) => {
  await startDiary(page);
  await save(page, 'ENTRY_ONE: A fictional paper lantern stayed lit.');
  await page.getByRole('button', { name: 'New entry', exact: true }).click();
  await save(page, 'ENTRY_TWO: A fictional kite found its way home.');
  const rows = await storedRows(page);
  const own = personal(rows);
  const first = rows.entries.find((row) => row.originalText?.startsWith('ENTRY_ONE:'))!;
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('link', { name: /ENTRY_ONE:/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Delete this entry?', exact: true });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await storedRows(page)).entries.some((row) => row.entryId === first.entryId)).toBe(true);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Delete this entry?', exact: true });
  await dialog.getByRole('button', { name: 'Delete entry', exact: true }).click();
  await expect.poll(async () => (await storedRows(page)).entries.some((row) => row.entryId === first.entryId)).toBe(false);
  expect((await storedRows(page)).entries.filter((row) => row.diaryId === own.diaryId && row.originalText !== null))
    .toEqual([expect.objectContaining({ originalText: 'ENTRY_TWO: A fictional kite found its way home.' })]);
});

test('T17 sample writing and reset never change personal data or a clean browser profile', async ({ page, browser, baseURL }) => {
  await startDiary(page);
  await save(page, 'PERSONAL_MARKER: The fictional garden kept its rain.');
  const own = personal(await storedRows(page));
  await page.goto('/sample');
  await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await expect(page.getByText('Fictional sample', { exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await save(page, 'SAMPLE_MARKER: A fictional blue envelope drifted past.');
  const before = await storedRows(page);
  const sample = before.diaries.find((row) => row.workspaceKey === 'mock:sample')!;
  expect(sample.diaryId).not.toBe(own.diaryId);
  expect(before.entries.some((row) => row.diaryId === sample.diaryId && row.originalText?.startsWith('SAMPLE_MARKER:'))).toBe(true);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset sample', exact: true }).click();
  await page.getByRole('dialog', { name: 'Reset the sample?', exact: true })
    .getByRole('button', { name: 'Reset sample', exact: true }).click();
  await expect.poll(async () => (await storedRows(page)).diaries.find((row) => row.workspaceKey === 'mock:sample')?.diaryId)
    .not.toBe(sample.diaryId);
  const after = await storedRows(page);
  expect(personal(after).diaryId).toBe(own.diaryId);
  expect(after.diaries.some((row) => row.diaryId === sample.diaryId)).toBe(false);
  for (const records of [after.entries, after.takes, after.chapters, after.audio]) {
    expect(records.filter((record) => record.diaryId === sample.diaryId)).toEqual([]);
  }
  expect(after.entries.find((row) => row.diaryId === own.diaryId && row.originalText?.startsWith('PERSONAL_MARKER:')))
    .toMatchObject({ originalText: 'PERSONAL_MARKER: The fictional garden kept its rain.' });
  expect(after.entries.some((row) => row.originalText?.startsWith('SAMPLE_MARKER:'))).toBe(false);
  await page.getByRole('link', { name: 'Leave sample', exact: true }).click();
  await page.getByRole('link', { name: 'Open my diary', exact: true }).click();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await expect(page.getByRole('link', { name: /PERSONAL_MARKER:/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /SAMPLE_MARKER:/ })).toHaveCount(0);
  const clean = await browser.newContext({ storageState: writerStorage });
  try {
    const other = await clean.newPage();
    const traffic = await observeLocalTraffic(other);
    await other.goto(baseURL ?? 'http://127.0.0.1:8087/');
    await expect(other.getByRole('link', { name: 'Start my diary', exact: true })).toBeVisible();
    expect((await storedRows(other)).entries.filter((row) => row.originalText !== null)).toEqual([]);
    expect(traffic.writes).toEqual([]);
    expect(traffic.external).toEqual([]);
    expect(traffic.errors).toEqual([]);
  } finally {
    await clean.close();
  }
});

test('opening the sample first leaves personal setup and book history untouched', async ({ page }) => {
  await page.goto('/sample');
  await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Leave sample', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Start my diary', exact: true })).toBeVisible();
  const rows = await storedRows(page);
  const own = rows.diaries.find((row) => row.profile === 'mock' && row.purpose === 'personal' && row.workspaceKey.includes(':writer:'));
  if (own) {
    expect(own.setupComplete).toBe(false);
    expect(own.setting).toBeNull();
    expect(rows.entries.filter((row) => row.diaryId === own.diaryId && row.originalText !== null)).toEqual([]);
  }
  expect(rows.chapters.filter(row => row.diaryId === own?.diaryId)).toEqual([]);
});

/** Seed only inert fictional derived records to exercise the full clear boundary before those UIs exist. */
async function seedDerivedRecords(page: Page, diaryId: string, entryId: string) {
  await page.evaluate(async ({ diaryId, entryId }) => new Promise<void>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction(['diaries', 'takes', 'chapters', 'audio'], 'readwrite');
      transaction.objectStore('takes').put({
        diaryId, entryId, takeId: 'synthetic-take', style: 'fantasy', sourceRevision: 1,
        baseBookRevision: 0, language: 'en-IN', reviewedExcerpt: 'A fictional paper door waited.',
        title: 'A Paper Door', scene: 'A fictional paper door waited.', cues: [], proposal: null,
        provider: 'fixture', model: 'fixture-v1',
        translation: { text: 'एक काल्पनिक कागज़ का दरवाज़ा इंतज़ार कर रहा था।', language: 'hi-IN' },
      });
      transaction.objectStore('chapters').put({
        diaryId, entryId, number: 1, takeId: 'synthetic-take', acceptedAt: '2026-12-25T00:00:00Z',
        memory: { bookTitle: 'The Paper City', alias: 'The Messenger', facts: [], recap: 'A paper door waited.', thread: null },
      });
      transaction.objectStore('audio').put({
        diaryId, takeId: 'synthetic-take', cacheKey: 'synthetic-cache', text: 'A fictional paper door waited.',
        language: 'en-IN', provider: 'fixture', model: 'fixture-v1', voiceId: 'unplayed-fixture',
        format: 'fixture', delivery: 'plain', rulesVersion: 1, partIndex: 0,
        finalScript: 'A fictional paper door waited.', size: 19, lastPlayedAt: null,
        // Not audio: deliberately unplayable bytes, solely an IndexedDB purge fixture.
        blob: new Blob(['inert purge fixture'], { type: 'application/octet-stream' }),
      });
      const diary = transaction.objectStore('diaries').get(diaryId);
      diary.onsuccess = () => transaction.objectStore('diaries').put({ ...diary.result, latestChapterNumber: 1, bookRevision: 1 });
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }), { diaryId, entryId });
}

test('T18 clear rotates the personal workspace and purges all its stores while preserving the sample', async ({ page }) => {
  await startDiary(page);
  await save(page, 'CLEAR_MARKER: A fictional chapter waits to be removed.');
  const before = await storedRows(page);
  const own = personal(before);
  const entry = before.entries.find((row) => row.diaryId === own.diaryId && row.originalText !== null)!;
  await seedDerivedRecords(page, own.diaryId, entry.entryId);
  await page.goto('/sample');
  await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  const sample = (await storedRows(page)).diaries.find((row) => row.workspaceKey === 'mock:sample')!;
  await page.goto('/diary');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Clear my diary', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Clear this diary?', exact: true });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(personal(await storedRows(page)).diaryId).toBe(own.diaryId);
  await page.getByRole('button', { name: 'Clear my diary', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Clear this diary?', exact: true });
  await dialog.getByRole('button', { name: 'Clear diary', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Start my diary', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Start my diary', exact: true })).toBeVisible();
  const after = await storedRows(page);
  const replacement = personal(after);
  expect(replacement.diaryId).not.toBe(own.diaryId);
  expect(replacement.setting).toBeNull();
  expect(replacement.setupComplete).toBe(false);
  expect(replacement.latestChapterNumber).toBe(0);
  expect(after.diaries.some((row) => row.diaryId === own.diaryId)).toBe(false);
  for (const records of [after.entries, after.takes, after.chapters, after.audio]) {
    expect(records.filter((record) => record.diaryId === own.diaryId)).toEqual([]);
  }
  expect(after.diaries.find((row) => row.workspaceKey === 'mock:sample')?.diaryId).toBe(sample.diaryId);
  expect(after.entries.some((row) => row.diaryId === sample.diaryId && row.originalText !== null)).toBe(true);
});

test('T20 a failed IndexedDB write keeps the text onscreen and never reports a saved entry', async ({ page }) => {
  await startDiary(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === 'entries') throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });
  const text = 'UNSAVED_MARKER: The fictional river has not been sent anywhere.';
  await editor(page).fill(text);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/hasn.t been saved|could not be saved|unable to save|storage is unavailable/i);
  await expect(editor(page)).toHaveValue(text);
  await expect(page.getByRole('status').filter({ hasText: 'Entry saved' })).toHaveCount(0);
  expect((await storedRows(page)).entries.filter((row) => row.originalText !== null)).toEqual([]);
});

test('denied browser storage offers a volatile writing path without a false saved state', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(indexedDB, 'open', {
      configurable: true,
      value() { throw new DOMException('Synthetic storage denial', 'SecurityError'); },
    });
  });
  await page.goto('/today');
  await expect(page.getByRole('alert')).toContainText('Storage is unavailable. Your words are only on this page.');
  await editor(page).fill('VOLATILE_MARKER: A fictional memory remains on this page.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(editor(page)).toHaveValue('VOLATILE_MARKER: A fictional memory remains on this page.');
  await expect(page.getByRole('status').filter({ hasText: 'Entry saved' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry storage', exact: true })).toBeVisible();
});

test('denied-storage volatile text remains isolated when switching personal and sample workspaces', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(indexedDB, 'open', {
      configurable: true,
      value() { throw new DOMException('Synthetic storage denial', 'SecurityError'); },
    });
  });
  await page.goto('/today');
  await expect(editor(page)).toBeVisible();
  await editor(page).fill('PRIVATE_VOLATILE_MARKER: A fictional private garden.');
  await page.getByRole('link', { name: 'Try a sample', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await expect(page.getByText(/PRIVATE_VOLATILE_MARKER/)).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await expect(editor(page)).toHaveValue('');
  await editor(page).fill('SAMPLE_VOLATILE_MARKER: A fictional public paper boat.');
  await page.getByRole('link', { name: 'Leave sample', exact: true }).click();
  await page.getByRole('link', { name: 'Start my diary', exact: true }).click();
  await expect(editor(page)).toHaveValue('PRIVATE_VOLATILE_MARKER: A fictional private garden.');
  await expect(page.getByRole('status').filter({ hasText: 'Entry saved' })).toHaveCount(0);
});

test.describe('device-local calendar date', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });
  test('a late UTC evening belongs to the next local diary date', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-24T21:00:00Z') });
    await startDiary(page, null);
    await save(page, 'LOCAL_DATE_MARKER: The fictional day follows the device calendar.');
    const row = (await storedRows(page)).entries.find((entry) => entry.originalText?.startsWith('LOCAL_DATE_MARKER:'))!;
    expect(row.localDate).toBe('2026-12-25');
  });
});
