import { expect, test, type Page } from '@playwright/test';

test.use({ launchOptions: { args: ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }, permissions: ['microphone'] });

async function start(page: Page) {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'What stayed with you today?', exact: true })).toBeVisible();
}
const editor = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
async function savedRows(page: Page) {
  return page.evaluate(() => new Promise<Record<string, Record<string, unknown>[]>>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const names = ['diaries', 'entries', 'takes', 'chapters', 'audio'];
      const tx = db.transaction(names, 'readonly'); const result: Record<string, Record<string, unknown>[]> = {};
      for (const name of names) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function save(page: Page, value: string) {
  await editor(page).fill(value); await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor();
}
async function readyRecording(page: Page) {
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
  await expect(page.getByText(/Recording ready/)).toBeVisible();
}

test('T03 denied microphone keeps typing available and sends no recording', async ({ page }) => {
  const posts: string[] = []; page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Synthetic denial', 'NotAllowedError'); }; });
  await start(page); await editor(page).fill('Typed fictional words stay available.');
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/microphone|record/i);
  await expect(editor(page)).toHaveValue('Typed fictional words stay available.');
  expect(posts).toEqual([]);
});

test.describe('virtual recording device, not a physical microphone', () => {

  test('T03/T04 prepares real WAV only after consent and inserts an editable fixture without overwriting the draft', async ({ page }) => {
    const writes: { path: string; mime: string }[] = [];
    page.on('request', request => { if (request.method() === 'POST') writes.push({ path: new URL(request.url()).pathname, mime: request.headers()['content-type'] }); });
    // Chromium's protocol omits Blob upload bytes; observe metadata at the real fetch boundary without replacing the request.
    await page.addInitScript(() => {
      const send = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        if (typeof input === 'string' && input.startsWith('/api/v1/transcriptions') && init?.body instanceof Blob) {
          const bytes = await init.body.arrayBuffer(); const view = new DataView(bytes);
          (window as unknown as { wavProbe: object }).wavProbe = { riff: String.fromCharCode(...new Uint8Array(bytes, 0, 4)), wave: String.fromCharCode(...new Uint8Array(bytes, 8, 4)), sampleRate: view.getUint32(24, true), channels: view.getUint16(22, true), bits: view.getUint16(34, true), bytes: bytes.byteLength };
        }
        return send(input, init);
      };
    });
    await start(page); const earlier = 'Earlier fictional words remain.'; await editor(page).fill(earlier);
    await page.getByRole('button', { name: 'Record', exact: true }).click();
    await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
    await page.waitForTimeout(650); // A complete virtual-device recording must contain actual encoded samples.
    await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
    await expect(page.getByText(/Recording ready/)).toBeVisible();
    expect(writes).toEqual([]);
    await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
    const transcript = page.getByRole('textbox', { name: 'Transcript', exact: true });
    await expect(transcript).toHaveValue('Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.');
    expect(writes).toHaveLength(1); expect(writes[0].path).toBe('/api/v1/transcriptions'); expect(writes[0].mime).toBe('audio/wav');
    const wav = await page.evaluate(() => (window as unknown as { wavProbe: { riff: string; wave: string; sampleRate: number; channels: number; bits: number; bytes: number } }).wavProbe);
    expect(wav).toMatchObject({ riff: 'RIFF', wave: 'WAVE', sampleRate: 16000, channels: 1, bits: 16 }); expect(wav.bytes).toBeLessThanOrEqual(960044); expect(wav.bytes).toBeGreaterThan(44);
    const corrected = 'Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua. FICTIONAL_REVIEWED_MARKER';
    await transcript.fill(corrected); await page.getByRole('button', { name: 'Insert transcript', exact: true }).click();
    await expect(editor(page)).toHaveValue(new RegExp(`^${earlier.replaceAll('.', '\\.')}`));
    await expect(editor(page)).toHaveValue(new RegExp(corrected.replaceAll('.', '\\.')));
    let rows = await savedRows(page); expect(rows.entries.filter(row => row.originalText !== null)).toEqual([]); expect(rows.audio).toEqual([]);
    await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.reload(); rows = await savedRows(page);
    expect(rows.entries.find(row => typeof row.originalText === 'string')?.originalText).toContain(corrected);
    expect(rows.entries.find(row => typeof row.originalText === 'string')?.originalText).toContain(earlier);
    expect(rows.audio).toEqual([]);
  });

  test('T03 cancelling capture before transcription sends nothing and preserves the typed words', async ({ page }) => {
    let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
    await start(page); await editor(page).fill('A fictional paragraph before cancellation.');
    await page.getByRole('button', { name: 'Record', exact: true }).click();
    await page.getByRole('button', { name: 'Cancel recording', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeVisible();
    await expect(editor(page)).toHaveValue('A fictional paragraph before cancellation.'); expect(posts).toBe(0);
    expect((await savedRows(page)).audio).toEqual([]);
  });

  test('a decoding failure keeps typing available without uploading a renamed recording', async ({ page }) => {
    let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
    await page.addInitScript(() => { AudioContext.prototype.decodeAudioData = async () => { throw new DOMException('Synthetic unsupported clip', 'EncodingError'); }; });
    await start(page); await editor(page).fill('Words remain after a fictional decoding failure.');
    await page.getByRole('button', { name: 'Record', exact: true }).click();
    await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor(); await page.waitForTimeout(650);
    await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible(); await expect(editor(page)).toHaveValue('Words remain after a fictional decoding failure.');
    expect(posts).toBe(0); expect((await savedRows(page)).audio).toEqual([]);
  });

  test('the recording cap permits thirty seconds and stops the virtual device at two minutes', async ({ page }) => {
    let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
    await start(page); await page.clock.install();
    await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
    await page.waitForTimeout(300); await page.clock.fastForward(30100);
    await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toBeVisible();
    await page.clock.fastForward(90000);
    await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toHaveCount(0);
    await expect(page.getByText(/Recording ready/)).toBeVisible(); expect(posts).toBe(0);
  });

  test('a changed processing mode prevents a previously recorded clip from being uploaded', async ({ page }) => {
    let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
    await start(page); await readyRecording(page);
    await page.route('**/api/v1/capabilities', async route => {
      const response = await route.fetch(); const caps = await response.json();
      await route.fulfill({ response, json: { ...caps, mode: 'restricted', allowedOperations: [] } });
    });
    await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible(); expect(posts).toBe(0); expect((await savedRows(page)).audio).toEqual([]);
  });
});

test('translation preserves the original scene and returns to it without repeated requests', async ({ page }) => {
  const sent: Record<string, unknown>[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/translations') sent.push(request.postDataJSON()); });
  await start(page); await save(page, 'ORIGINAL_ONLY_MARKER: I left a fictional paper boat beside the window.');
  await page.getByRole('link', { name: 'Twist this', exact: true }).click(); await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect.poll(async () => (await savedRows(page)).takes.length).toBe(1);
  const before = (await savedRows(page)).takes[0];
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Show original story', exact: true })).toBeVisible();
  expect(sent).toEqual([{ title: before.title, text: before.scene, preserveNames: ['The Traveller'], sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' }]);
  expect(JSON.stringify(sent)).not.toContain('ORIGINAL_ONLY_MARKER');
  await expect(page.getByRole('heading', { name: 'सफ़र की शुरुआत', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Show original story', exact: true }).click();
  await expect(page.locator('.story-prose')).toHaveText(before.scene as string);
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); expect(sent).toHaveLength(1);
  await page.reload(); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); expect(sent).toHaveLength(1);
  const after = await savedRows(page); expect(after.takes[0].takeId).toBe(before.takeId); expect(after.takes[0].scene).toBe(before.scene); expect(after.chapters).toEqual([]); expect(after.audio).toEqual([]);
  expect(after.entries[0].originalText).toBe('ORIGINAL_ONLY_MARKER: I left a fictional paper boat beside the window.');
  await expect(page.getByText(/unavailable|not available/i).first()).toBeVisible();
});

test('T16 deleting the source during translation cannot restore a take or its alternate text', async ({ page, context }) => {
  await start(page); await save(page, 'A fictional source waiting for translation.');
  await page.getByRole('link', { name: 'Twist this', exact: true }).click(); await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect.poll(async () => (await savedRows(page)).takes.length).toBe(1); const take = (await savedRows(page)).takes[0];
  let release!: () => void; let received!: () => void;
  const pending = new Promise<void>(resolve => { received = resolve; }); const finish = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/translations', async route => {
    received(); await finish;
    try { await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] }, body: JSON.stringify({ text: 'यात्री ने प्रस्ताव नहीं भेजा।' }) }); } catch { /* A cancelled response is safely ignored. */ }
  });
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); await pending;
  const other = await context.newPage(); await other.goto(`/diary?entry=${take.entryId}`);
  await other.getByRole('button', { name: 'Delete', exact: true }).click(); await other.getByRole('dialog', { name: 'Delete this entry?', exact: true }).getByRole('button', { name: 'Delete entry', exact: true }).click();
  release(); await page.reload();
  const after = await savedRows(other); expect(after.entries.filter(entry => entry.entryId === take.entryId)).toEqual([]); expect(after.takes).toEqual([]); expect(after.audio).toEqual([]); expect(after.chapters).toEqual([]);
});
