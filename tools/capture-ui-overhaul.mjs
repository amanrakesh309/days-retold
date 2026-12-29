import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { rows } from './p5-book-flow.mjs';

// Every context is disposable. This tool never opens the owner's browser profile.
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18507';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
assert.equal((await (await fetch(`${base}/api/v1/capabilities`)).json()).mode, 'mock');
const directory = new URL('../docs/progress/UI-overhaul/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const original = 'I finally let someone hear the story I wrote.';
const evidence = [], traffic = [];
const args = ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const editor = page => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
async function observe(page, name) {
  const record = { name, mockPosts: {}, externalRequests: 0, unexpectedPosts: 0, errors: [] };
  traffic.push(record); page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() === 'POST' && ['/api/v1/stories', '/api/v1/transcriptions', '/api/v1/translations'].includes(url.pathname)) {
        record.mockPosts[url.pathname] = (record.mockPosts[url.pathname] ?? 0) + 1;
      } else { record.unexpectedPosts++; return route.abort(); }
    }
    return route.continue();
  });
  return record;
}
async function capture(page, name, extra = {}) {
  const nativeZoom = name.startsWith('zoom-');
  const modal = await page.getByRole('dialog').count() > 0;
  if (!nativeZoom && !modal) await page.evaluate(() => scrollTo(0, 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight,
    scrollWidth: document.documentElement.scrollWidth, devicePixelRatio,
    focus: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim().slice(0, 80) }));
  assert.ok(layout.scrollWidth <= layout.width, `${name}: horizontal overflow`);
  const file = `screenshots/${name}.png`;
  if (nativeZoom) {
    const session = await page.context().newCDPSession(page);
    const { layoutViewport: v } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true,
      clip: { x: v.pageX, y: v.pageY, width: v.clientWidth, height: v.clientHeight, scale: 1 } });
    await writeFile(new URL(file, directory), Buffer.from(result.data, 'base64')); await session.detach();
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage: !modal });
  evidence.push({ file, screenshotScope: nativeZoom || modal ? 'actual viewport' : 'full page', ...layout, ...extra });
}
async function writing(page) {
  await page.goto(`${base}/today`); await button(page, 'Skip and start writing').click();
  await editor(page).fill(original); await page.getByText('Draft saved', { exact: true }).waitFor();
}
async function save(page) {
  await button(page, 'Save entry').click(); await page.getByText('Entry saved', { exact: true }).waitFor();
}
async function review(page) {
  await link(page, 'Twist this').click(); await page.getByRole('textbox', { name: 'Words to retell', exact: true }).waitFor();
}
async function generate(page) {
  await button(page, 'Create story').click(); await page.locator('.story-prose').waitFor();
}
async function originalIntact(page) {
  const data = await rows(page), personal = data.diaries.find(item => item.purpose === 'personal');
  assert.ok(personal);
  assert.equal(data.entries.find(item => item.diaryId === personal.diaryId && item.originalText)?.originalText, original);
  return data;
}
const browser = await chromium.launch({ channel: 'chromium', headless: true, args });
const browserVersion = browser.version();
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', permissions: ['microphone'] });
    try {
      const page = await context.newPage(); await observe(page, `${width}px`);
      await page.clock.setSystemTime(new Date('2026-12-26T10:00:00Z'));
      await page.goto(base); await link(page, 'Start my diary').waitFor(); await capture(page, `${width}-welcome`);
      await link(page, 'Start my diary').click(); await page.getByRole('textbox', { name: 'World setting', exact: true }).waitFor();
      await capture(page, `${width}-world-setup`); await button(page, 'Skip and start writing').click();
      if ([390, 1440].includes(width)) {
        await link(page, 'Diary').click(); await page.getByText('Your first saved entry will appear here. A draft stays on Today until you choose Save entry.', { exact: true }).waitFor();
        await capture(page, `${width}-empty-diary`); await link(page, 'My Book').click();
        await page.getByRole('heading', { name: 'Your first chapter can begin with any entry.', exact: true }).waitFor(); await capture(page, `${width}-empty-book`);
        await link(page, 'Today').click();
      }
      await editor(page).fill(original); await page.getByText('Draft saved', { exact: true }).waitFor(); await capture(page, `${width}-writing`);
      if ([390, 1440].includes(width)) {
        await button(page, 'Record').click(); await page.getByRole('status').filter({ hasText: /^Recording · [1-9]/ }).waitFor();
        await capture(page, `${width}-recording`, { simulated: 'Chromium fake microphone; not a physical recording test' });
        await button(page, 'Stop recording').click(); await button(page, 'Transcribe').waitFor();
        assert.equal(await page.getByRole('combobox', { name: 'Speech language', exact: true }).inputValue(), 'codemix');
        await capture(page, `${width}-transcribe-ready`); await button(page, 'Transcribe').click();
        await page.getByRole('textbox', { name: 'Transcript', exact: true }).waitFor(); await capture(page, `${width}-transcript`, { source: 'mock fixed transcript; no speech accuracy claim' });
        await button(page, 'Discard transcript').click(); assert.equal(await editor(page).inputValue(), original);
      }
      await save(page); await capture(page, `${width}-saved`);
      for (const name of ['Twist this', 'Done', 'Edit', 'New entry']) {
        const control = ['Twist this', 'Done'].includes(name) ? link(page, name) : button(page, name);
        const box = await control.boundingBox(); assert.ok(box && box.width >= 44 && box.height >= 44, `${name}: small target`);
      }
      await review(page); await capture(page, `${width}-story-review`);
      await page.getByRole('radio', { name: 'Dry comedy', exact: true }).check(); await page.waitForURL(/style=comedy/);
      assert.equal(await page.getByRole('textbox', { name: 'Words to retell', exact: true }).inputValue(), original);
      await page.getByRole('radio', { name: 'Epic fantasy', exact: true }).check(); await page.waitForURL(/style=fantasy/);
      await generate(page); await button(page, 'Add to my book').waitFor(); await capture(page, `${width}-fantasy-preview`);
      if ([390, 1440].includes(width)) {
        await button(page, 'Read in Hindi').click(); await button(page, 'Show original story').waitFor();
        await capture(page, `${width}-hindi-reader`, { source: 'mock translation fixture, not live language verification' });
        await button(page, 'Edit saved translation').click(); await page.getByRole('region', { name: 'Edit saved translation', exact: true }).waitFor();
        await capture(page, `${width}-translation-editor`);
        const hindi = page.getByRole('textbox', { name: 'Hindi translation', exact: true });
        await hindi.fill(`${await hindi.inputValue()}\nयह एक स्थानीय प्रति है।`);
        await button(page, 'Save local changes').click(); await page.getByRole('region', { name: 'Edit saved translation', exact: true }).waitFor({ state: 'hidden' });
        const data = await originalIntact(page); assert.ok(data.takes.some(take => take.translation?.editedLocally));
        await button(page, 'Show original story').click();
      }
      await button(page, 'Add to my book').click(); const memory = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
      await memory.getByRole('textbox', { name: 'Book title', exact: true }).waitFor(); await capture(page, `${width}-memory-review`);
      await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await memory.waitFor({ state: 'hidden' });
      await page.waitForURL(/chapter=1/); await page.getByText('Chapter 1', { exact: true }).waitFor(); await capture(page, `${width}-chapter-reader`);
      await link(page, 'My Book').click(); await page.locator('.book-cover h1').waitFor(); await capture(page, `${width}-my-book`);
      await link(page, 'Diary').click(); await button(page, 'Delete').waitFor(); await capture(page, `${width}-diary`);
      await originalIntact(page);
      if ([390, 1440].includes(width)) {
        await button(page, 'Delete').click(); await page.getByRole('dialog', { name: 'Delete this entry?', exact: true }).waitFor(); await capture(page, `${width}-delete-impact`);
        await page.keyboard.press('Escape'); assert.ok(await button(page, 'Delete').evaluate(node => node === document.activeElement));
        await page.getByText('Diary options', { exact: true }).click(); await button(page, 'Clear my diary').click();
        await page.getByRole('dialog', { name: 'Clear this diary?', exact: true }).waitFor(); await capture(page, `${width}-privacy-reset`); await page.keyboard.press('Escape');
        await link(page, 'Read epic fantasy').click(); await link(page, 'Try dry comedy').click(); await generate(page); await capture(page, `${width}-dry-comedy`);
        assert.equal((await originalIntact(page)).chapters.length, 1);
        await page.goto(`${base}/sample`); await button(page, 'Listen').waitFor(); await capture(page, `${width}-fictional-sample`);
        await button(page, 'Read in Hindi').click(); await button(page, 'Show original story').waitFor(); await capture(page, `${width}-sample-hindi`);
        await button(page, 'Show original story').click(); await page.getByRole('button', { name: /Narrator/ }).click();
        await page.getByRole('dialog', { name: 'Choose a narrator', exact: true }).waitFor(); await capture(page, `${width}-narrator`); await page.keyboard.press('Escape');
        assert.ok(await page.getByRole('button', { name: /Narrator/ }).evaluate(node => node === document.activeElement));
        let release, reached;
        const held = new Promise(resolve => { release = resolve; }), started = new Promise(resolve => { reached = resolve; });
        const audioPattern = '**/*knock-in-reply-fantasy-local-samantha-en-directed-0-*.wav';
        await page.route(audioPattern, async route => { const response = await route.fetch(); reached(); await held; await route.fulfill({ response }).catch(() => {}); });
        await button(page, 'Listen').click(); await started; await capture(page, `${width}-audio-loading`, { simulated: 'held bundled WAV response' });
        release(); await page.unroute(audioPattern); await button(page, 'Pause').waitFor(); await button(page, 'Pause').click();
        await page.reload(); await button(page, 'Replay').waitFor(); await context.setOffline(true);
        await button(page, 'Replay').click(); await button(page, 'Pause').waitFor(); await capture(page, `${width}-offline-replay`, { source: 'matching cached sample WAV in a loaded page; no reload-offline claim' });
        await button(page, 'Pause').click(); await context.setOffline(false);
        await page.getByRole('button', { name: /Narrator/ }).click(); await page.getByRole('radio', { name: /Daniel/ }).check(); await button(page, 'Done').click();
        const failurePattern = '**/*knock-in-reply-fantasy-local-daniel-en-directed-1-*.wav';
        await page.route(failurePattern, route => route.abort()); await button(page, 'Listen').click(); await button(page, 'Retry missing audio').waitFor();
        await capture(page, `${width}-partial-audio`, { simulated: 'one matching local WAV aborted; first part cached' }); await page.unroute(failurePattern);
        await page.goto(`${base}/book?workspace=sample`); await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor(); await capture(page, `${width}-sample-book`);
        const data = await originalIntact(page), sample = data.diaries.find(item => item.purpose === 'sample');
        assert.equal(data.chapters.filter(item => item.diaryId === sample.diaryId).length, 2);
        const first = data.chapters.find(item => item.diaryId === sample.diaryId && item.number === 1);
        await page.goto(`${base}/diary?workspace=sample&entry=${first.entryId}`); await button(page, 'Edit').click();
        const source = await editor(page).inputValue(); await editor(page).fill(`${source} A fictional correction.`);
        await button(page, 'Save changes').click(); await page.getByRole('dialog', { name: 'Save changes and update your book?', exact: true }).waitFor();
        await capture(page, `${width}-correction-impact`); await page.keyboard.press('Escape'); await button(page, 'Cancel edit').click();
        await button(page, 'Reset sample').click(); await page.getByRole('dialog', { name: 'Reset the sample?', exact: true }).waitFor();
        await capture(page, `${width}-sample-reset`); await page.keyboard.press('Escape');
        await page.goto(`${base}/operator`); await page.getByText('Operator sign-in is unavailable here. You can keep writing locally or open the fictional sample.', { exact: true }).waitFor(); await capture(page, `${width}-operator-unavailable`);
      }
    } finally { await context.close(); }
  }
  // Explicitly simulated failure states, kept separate from observed happy paths.
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage(); await observe(page, 'simulated-recovery'); await writing(page);
    await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'entries') throw new DOMException('Fictional quota failure', 'QuotaExceededError'); return put.apply(this, args);
    }; });
    await editor(page).fill(`${original} A fictional page remains here.`); await button(page, 'Save entry').click(); await page.getByRole('alert').waitFor();
    await capture(page, '390-save-recovery', { simulated: 'IndexedDB entry writes throw QuotaExceededError' });
    assert.equal(await editor(page).inputValue(), `${original} A fictional page remains here.`);
  } finally { await context.close(); }
  const service = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await service.newPage(); await observe(page, 'simulated-service'); await writing(page); await save(page); await review(page);
    await page.route('**/api/v1/stories', route => route.fulfill({ status: 503, contentType: 'application/json', json: {
      code: 'LOCAL_MODEL_UNAVAILABLE', message: 'Your entry is saved. Try the story again later.', retryable: true, operationId: 'fictional-ui-rehearsal' } }));
    await button(page, 'Create story').click(); await page.getByRole('alert').waitFor(); await capture(page, '390-story-unavailable', { simulated: 'browser-intercepted 503; no model invoked' }); await originalIntact(page);
    await page.route('**/api/v1/capabilities', async route => { const response = await route.fetch(), caps = await response.json();
      await route.fulfill({ response, json: { ...caps, access: { operatorLoginAvailable: true, authenticated: false } } }); });
    await page.goto(`${base}/operator`); await page.getByRole('textbox', { name: 'Operator name', exact: true }).waitFor();
    await capture(page, '390-operator-form', { simulated: 'access presentation only; no credentials entered or authentication request' });
    await page.goto(`${base}/book?chapter=99`); await page.getByRole('heading', { name: 'This chapter is no longer in your book.', exact: true }).waitFor();
    await capture(page, '390-missing-chapter', { source: 'real supported-route missing-chapter state; unknown server URLs retain safe JSON' });
  } finally { await service.close(); }
  const fallback = await browser.newContext({ viewport: { width: 320, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await fallback.newPage(); await observe(page, 'simulated-artwork');
    await page.route('**/*blue-door*.png', route => route.abort()); await page.goto(`${base}/sample`);
    await page.locator('.reader-illustration--fallback').waitFor(); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
    await capture(page, '320-artwork-unavailable', { simulated: 'approved PNG request aborted; story and back link remain usable' });
  } finally { await fallback.close(); }
} finally { await browser.close(); }

// Chromium's native 200% page zoom, not CSS scaling or a device-pixel-ratio shortcut.
const temporary = await mkdtemp('/private/tmp/days-retold-ui-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true, args,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
let zoom;
try {
  const page = context.pages()[0]; await observe(page, 'native-zoom-200'); await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  await writing(page); const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await editor(page).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-writing'); await save(page); await review(page);
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-review');
  await page.getByRole('radio', { name: 'Epic fantasy', exact: true }).focus(); await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => JSON.parse(document.querySelector('[aria-label="Outgoing story fields"]')?.textContent ?? '{}').style === 'comedy');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const focus = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { id: document.activeElement.id, top: r.top, bottom: r.bottom, height: innerHeight }; });
  assert.equal(focus.id, 'review-style-comedy'); assert.ok(focus.top >= 0 && focus.bottom <= focus.height);
  await capture(page, 'zoom-200-radio-focus', { keyboard: 'native ArrowRight; selected control stays focused and visible', focus });
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => JSON.parse(document.querySelector('[aria-label="Outgoing story fields"]')?.textContent ?? '{}').style === 'fantasy');
  await button(page, 'Create story').scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-create'); await generate(page);
  await button(page, 'Add to my book').scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-add'); await button(page, 'Add to my book').click();
  const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true }); await dialog.getByRole('textbox', { name: 'Book title', exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-memory'); await page.keyboard.press('Escape');
  await page.goto(`${base}/sample`); await button(page, 'Read in Hindi').click(); await page.locator('.story-prose[lang="hi"]').scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-hindi');
  zoom = { nativeBrowserZoom: 200, before, after, keyboardRadioFocusVisible: true, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
for (const record of traffic) { assert.equal(record.externalRequests, 0); assert.equal(record.unexpectedPosts, 0); assert.deepEqual(record.errors, []); }
const artifactSha256 = createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex');
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ artifactSha256, browser: browserVersion,
  application: 'packaged Spring Boot JAR', mode: 'mock', data: 'fictional isolated profiles only', evidence, traffic, zoom,
  microphone: 'simulated Chromium device', physicalDevices: false, audibleQualityVerified: false, liveHindiVerified: false,
  paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
await writeFile(new URL('index.html', directory), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Days Retold · UI overhaul evidence</title><style>body{margin:32px;background:#ded3c5;color:#2a221d;font:18px Georgia,serif}main{max-width:1440px;margin:auto}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px}figure{margin:0;padding:16px;background:#fff8ea;border-radius:8px}img{width:100%;height:300px;object-fit:contain;object-position:top}figcaption{margin-top:12px}a{color:#8a3d22}small{display:block;line-height:1.6}</style><main><h1>Days Retold · UI overhaul</h1><p>Rendered packaged mock build. Fictional disposable profiles; zero paid traffic. Click an image for full resolution.</p><div class="grid">${evidence.map(item => `<figure><a href="${item.file}"><img src="${item.file}" alt="${escape(item.file.split('/')[1])}" loading="lazy"></a><figcaption>${escape(item.file.split('/')[1])}</figcaption><small>${escape(item.simulated ?? item.source ?? item.screenshotScope)}</small></figure>`).join('')}</div></main></html>`);
console.log(JSON.stringify({ captures: evidence.length, nativeZoom: 200, paidRequests: 0, sarvamCredits: 0 }));
