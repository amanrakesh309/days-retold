import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import { rows } from './p5-book-flow.mjs';

const base = 'http://127.0.0.1:8087';
const directory = new URL('../docs/progress/P6/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const evidence = [], network = [];
if (process.argv.includes('--zoom-only')) {
  const previous = JSON.parse(await readFile(new URL('browser-capture.json', directory), 'utf8'));
  evidence.push(...previous.evidence.filter(row => !row.file.includes('/zoom-')));
  network.push(...previous.network);
}
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
async function observe(page, record) {
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== base) { record.external++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) { record.providerPosts++; return route.abort(); }
    return route.continue();
  });
  page.on('pageerror', error => record.errors.push(error.message));
}
async function capture(page, name, state, extra = {}) {
  const fullPage = !name.startsWith('zoom-') && !['narrator-focus', 'correction-impact', 'focus-return', 'warning'].includes(state);
  if (fullPage) await page.evaluate(() => window.scrollTo(0, 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
    height: innerHeight, devicePixelRatio, focus: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim().slice(0, 100) }));
  assert.ok(layout.scrollWidth <= layout.width, `${name}/${state} has horizontal overflow`);
  const file = `screenshots/${name}-${state}.png`;
  if (name.startsWith('zoom-')) {
    const session = await page.context().newCDPSession(page);
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true,
      clip: { x: viewport.pageX, y: viewport.pageY, width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(file, directory), Buffer.from(result.data, 'base64'));
    await session.detach();
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage });
  evidence.push({ file, state, screenshotScope: fullPage ? 'full page at scroll zero' : 'actual viewport', ...layout, ...extra });
}
try {
  for (const [name, width] of process.argv.includes('--zoom-only') ? [] : [['narrow', 320], ['mobile', 390], ['wide-mobile', 430], ['desktop', 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage(), record = { viewport: name, providerPosts: 0, external: 0, errors: [] };
    await observe(page, record);
    await page.goto(`${base}/sample`); await page.getByRole('button', { name: 'Listen', exact: true }).waitFor();
    await capture(page, name, 'sample-english');
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    await page.getByRole('button', { name: /Narrator.*Lekha/ }).waitFor(); await capture(page, name, 'sample-hindi');
    await page.getByRole('button', { name: 'Show original story', exact: true }).click();
    await page.getByRole('button', { name: /Narrator/ }).click(); await page.getByRole('dialog', { name: 'Choose a narrator', exact: true }).waitFor();
    await capture(page, name, 'narrator-focus'); await page.keyboard.press('Escape');
    assert.ok(await page.getByRole('button', { name: /Narrator/ }).evaluate(node => node === document.activeElement));
    let release, reached;
    const held = new Promise(resolve => { release = resolve; }), started = new Promise(resolve => { reached = resolve; });
    const pattern = '**/*knock-in-reply-fantasy-local-samantha-en-directed-0-*.wav';
    await page.route(pattern, async route => { const response = await route.fetch(); reached(); await held; await route.fulfill({ response }); });
    await page.getByRole('button', { name: 'Listen', exact: true }).click(); await started;
    await capture(page, name, 'audio-loading'); release(); await page.unroute(pattern);
    await page.getByRole('button', { name: 'Pause', exact: true }).waitFor(); await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.reload(); await page.getByRole('button', { name: 'Replay', exact: true }).waitFor();
    await context.setOffline(true); await page.getByRole('button', { name: 'Replay', exact: true }).click();
    await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
    await capture(page, name, 'offline-replay', { loadedPageOffline: true }); await page.getByRole('button', { name: 'Pause', exact: true }).click(); await context.setOffline(false);
    await page.getByRole('button', { name: /Narrator/ }).click(); await page.getByRole('radio', { name: /Daniel/ }).check(); await page.getByRole('button', { name: 'Done', exact: true }).click();
    const failPattern = '**/*knock-in-reply-fantasy-local-daniel-en-directed-1-*.wav';
    await page.route(failPattern, route => route.abort()); await page.getByRole('button', { name: 'Listen', exact: true }).click();
    await page.getByRole('button', { name: 'Retry missing audio', exact: true }).waitFor(); await capture(page, name, 'partial-failure', { simulated: 'one bundled file unavailable; real matching first clip cached' });
    await page.unroute(failPattern);
    await page.goto(`${base}/book?workspace=sample`); await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor(); await capture(page, name, 'sample-book');
    const data = await rows(page), sample = data.diaries.find(row => row.purpose === 'sample'), first = data.chapters.find(row => row.diaryId === sample.diaryId && row.number === 1);
    await page.goto(`${base}/diary?workspace=sample&entry=${first.entryId}`); await page.getByRole('button', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete this entry?', exact: true }); await dialog.waitFor(); await capture(page, name, 'correction-impact');
    await page.keyboard.press('Escape'); assert.ok(await page.getByRole('button', { name: 'Delete', exact: true }).evaluate(node => node === document.activeElement));
    await capture(page, name, 'focus-return');
    assert.equal(record.providerPosts, 0); assert.equal(record.external, 0); assert.deepEqual(record.errors, []); network.push(record);
    await context.close();
  }
} finally { await browser.close(); }

// Real Chromium page zoom in a disposable profile, not CSS scaling or device emulation.
const temporary = await mkdtemp('/private/tmp/days-retold-p6-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', args: ['--disable-gpu'] });
let zoom;
try {
  const page = context.pages()[0];
  await page.goto(`${base}/sample`); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  assert.equal(await page.locator('#zoomLevel').inputValue(), '2');
  await page.goto(`${base}/sample`); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.ratio >= before.ratio * 1.99); assert.ok(after.width <= before.width / 1.99);
  await page.locator('.story-prose[lang="hi"]').scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200', 'hindi-reader', { zoom: 'Chromium page zoom 200%; selected in native settings', before, after });
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click(); await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog', { name: 'Delete this entry?', exact: true }).waitFor();
  const controls = await page.getByRole('dialog').getByRole('button').evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect(); return { text: node.textContent, x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, visible: rect.x >= 0 && rect.y >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight };
  }));
  assert.ok(controls.every(control => control.visible));
  await capture(page, 'zoom-200', 'correction-impact', { controls });
  await page.keyboard.press('Escape'); zoom = { nativeBrowserZoom: 200, before, after, hindiAndCorrectionUsable: true, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ application: 'packaged Spring Boot JAR', artifactSha256: createHash('sha256').update(artifact).digest('hex'),
  browser: 'Playwright Chromium', mode: 'mock', data: 'fictional isolated profiles only', evidence, network, zoom,
  actualMicrophone: false, physicalSpeakerAudition: false, paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ captures: evidence.length, nativeZoom: zoom.nativeBrowserZoom, providerPosts: 0, sarvamCredits: 0 }));
