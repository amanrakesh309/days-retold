import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18137';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
assert.equal((await (await fetch(`${base}/api/v1/capabilities`)).json()).mode, 'mock');
const directory = new URL('../docs/progress/UX-B/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const original = 'Fictional diary: I found a lantern by the Blue Door.\nमैंने प्रस्ताव नहीं भेजा।';
const evidence = [], traffic = [];
let manualResize;
const args = ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const words = page => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });

async function observe(page, name) {
  const record = { name, fixtureTranscriptionPosts: 0, unexpectedPosts: 0, externalRequests: 0, errors: [] };
  traffic.push(record); page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() === 'POST' && url.pathname === '/api/v1/transcriptions') record.fixtureTranscriptionPosts++;
      else { record.unexpectedPosts++; return route.abort(); }
    }
    return route.continue();
  });
}
async function start(page) {
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await words(page).fill(original);
}
async function review(page) {
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('heading', { name: 'Saved entry', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).waitFor();
}
async function chooseDetail(page) {
  await page.getByText('Advanced story options', { exact: true }).click();
  await page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true }).check();
  await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill('Blue Door');
  await page.getByText('Advanced story options', { exact: true }).click();
  assert.match(await page.getByRole('region', { name: 'Sharing review' }).innerText(), /Keep place: Blue Door/);
}
async function capture(page, name, nativeZoom = false) {
  if (!nativeZoom) await page.evaluate(() => window.scrollTo(0, 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight,
    scrollWidth: document.documentElement.scrollWidth, devicePixelRatio,
    focus: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim().slice(0, 60) }));
  assert.ok(layout.scrollWidth <= layout.width, `${name}: horizontal overflow`);
  const file = `screenshots/${name}.png`;
  if (nativeZoom) {
    const session = await page.context().newCDPSession(page);
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true,
      clip: { x: viewport.pageX, y: viewport.pageY, width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(file, directory), Buffer.from(result.data, 'base64')); await session.detach();
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage: true });
  evidence.push({ file, scope: nativeZoom ? 'actual viewport at native 200% zoom' : 'full page', ...layout });
}

const browser = await chromium.launch({ channel: 'chromium', headless: true, args });
const browserVersion = browser.version();
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce', permissions: ['microphone'] });
    try {
      const page = await context.newPage(); await observe(page, `${width}px`); await start(page);
      const initial = await words(page).boundingBox(), save = await page.getByRole('button', { name: 'Save entry', exact: true }).boundingBox();
      assert.ok(initial.height < 220 && save.y + save.height <= (await page.viewportSize()).height, 'Short writing and Save must fit together.');
      await capture(page, `${width}-writing`);
      if (width === 1440) {
        const before = await words(page).boundingBox();
        await page.mouse.move(before.x + before.width - 4, before.y + before.height - 4);
        await page.mouse.down(); await page.mouse.move(before.x + before.width - 4, before.y + before.height + 68, { steps: 8 }); await page.mouse.up();
        const resized = await words(page).boundingBox(); assert.ok(resized.height >= before.height + 40, 'Manual textarea expansion must work.');
        await words(page).fill(`${original} `); await words(page).fill(original);
        const afterTyping = await words(page).boundingBox(); assert.ok(afterTyping.height >= resized.height, 'Typing must preserve manual expansion.');
        manualResize = { before: before.height, resized: resized.height, afterTyping: afterTyping.height, actualPointerDrag: true };
      }
      await page.getByRole('button', { name: 'Record', exact: true }).click();
      await page.getByRole('status').filter({ hasText: /^Recording · [1-9]/ }).waitFor();
      await capture(page, `${width}-recording`); await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
      await page.getByRole('button', { name: 'Transcribe', exact: true }).waitFor();
      assert.equal(await page.getByRole('combobox', { name: 'Speech language', exact: true }).inputValue(), 'codemix');
      await capture(page, `${width}-transcribe-ready`); await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
      await page.getByRole('textbox', { name: 'Transcript', exact: true }).waitFor(); await capture(page, `${width}-transcript`);
      await page.getByRole('button', { name: 'Discard transcript', exact: true }).click();
      assert.equal(await words(page).inputValue(), original);
      await review(page); await capture(page, `${width}-review`);
      const excerpt = page.getByRole('textbox', { name: 'Words to retell', exact: true });
      await page.getByRole('button', { name: 'Expand words to retell', exact: true }).click();
      assert.ok((await excerpt.boundingBox()).height >= 320);
      if (width === 320 || width === 1440) await capture(page, `${width}-review-expanded`);
      await page.getByRole('button', { name: 'Use compact words to retell', exact: true }).click();
      assert.ok((await excerpt.boundingBox()).height <= 240); assert.equal(await excerpt.inputValue(), original);
      await chooseDetail(page); await capture(page, `${width}-advanced-summary`);
      await page.getByText('Sharing details', { exact: true }).click(); await capture(page, `${width}-sharing-details`);
      await page.goto(`${base}/today`); await words(page).fill(`${original}\n${'A fictional lantern keeps every word.\n'.repeat(70)}${'LongFictionalName'.repeat(24)}`);
      await capture(page, `${width}-long-writing`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

const temporary = await mkdtemp('/private/tmp/days-retold-ux-b-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true, args,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
let zoom;
try {
  const page = context.pages()[0]; await observe(page, 'native-zoom-200'); await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  await start(page); const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await words(page).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-writing', true);
  await review(page); await page.getByRole('textbox', { name: 'Words to retell', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-review', true); await chooseDetail(page);
  await page.getByRole('region', { name: 'Sharing review' }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-sharing', true);
  await page.getByRole('button', { name: 'Create story', exact: true }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-actions', true);
  zoom = { nativeBrowserZoom: 200, before, after, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
for (const record of traffic) { assert.equal(record.unexpectedPosts, 0); assert.equal(record.externalRequests, 0); assert.deepEqual(record.errors, []); }
assert.equal(traffic.reduce((sum, record) => sum + record.fixtureTranscriptionPosts, 0), 5);
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ artifactSha256: createHash('sha256').update(artifact).digest('hex'),
  application: 'packaged Spring Boot JAR', browser: browserVersion, mode: 'mock', data: 'fictional isolated profiles only',
  evidence, traffic, zoom, manualResize, physicalMicrophone: false, physicalDevices: false, realTranscription: false, paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ screenshots: evidence.length, fixtureTranscriptionPosts: 5, nativeZoom: 200, paidRequests: 0 }));
