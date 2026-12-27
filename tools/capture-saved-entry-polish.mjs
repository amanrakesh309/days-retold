import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:8087';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Capture is loopback-only.');
const capabilities = await (await fetch(`${base}/api/v1/capabilities`)).json();
assert.equal(capabilities.mode, 'mock', 'Capture uses only mock mode.');
const directory = new URL('../docs/progress/UX-A/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const evidence = [], traffic = [];
const original = 'Fictional diary: I found a paper lantern beside the Blue Door.\nमैंने प्रस्ताव नहीं भेजा।';

async function observe(page, name) {
  const record = { name, processingRequests: 0, externalRequests: 0, errors: [] };
  traffic.push(record);
  page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) { record.processingRequests++; return route.abort(); }
    return route.continue();
  });
}

async function save(page) {
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('heading', { name: 'Saved entry', exact: true }).waitFor();
}

async function capture(page, name, nativeZoom = false) {
  const viewportOnly = nativeZoom || name.endsWith('clear-confirmation');
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight,
    scrollWidth: document.documentElement.scrollWidth, devicePixelRatio,
    focusedControl: document.activeElement?.textContent?.trim().slice(0, 60) }));
  assert.ok(layout.scrollWidth <= layout.width, `${name} has horizontal overflow.`);
  const file = `screenshots/${name}.png`;
  if (nativeZoom) {
    const session = await page.context().newCDPSession(page);
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true,
      captureBeyondViewport: true, clip: { x: viewport.pageX, y: viewport.pageY,
        width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(file, directory), Buffer.from(result.data, 'base64'));
    await session.detach();
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage: !viewportOnly });
  evidence.push({ file, scope: nativeZoom ? 'actual viewport at native 200% page zoom' : viewportOnly ? 'actual viewport' : 'full page', ...layout });
}

const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
const browserVersion = browser.version();
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(); await observe(page, `${width}px`);
      await save(page); await capture(page, `${width}-saved`);
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      assert.equal(await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).inputValue(), original);
      await capture(page, `${width}-editing`);
      await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
      await page.getByRole('link', { name: 'Done', exact: true }).click();
      await page.getByRole('article', { name: 'Saved original' }).waitFor(); await capture(page, `${width}-diary`);
      await page.getByText('Diary options', { exact: true }).click();
      await page.getByRole('button', { name: 'Clear my diary', exact: true }).click();
      await page.getByRole('dialog', { name: 'Clear this diary?', exact: true }).waitFor();
      await capture(page, `${width}-clear-confirmation`); await page.keyboard.press('Escape');
      assert.ok(await page.getByRole('button', { name: 'Clear my diary', exact: true }).evaluate(node => node === document.activeElement));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

const temporary = await mkdtemp('/private/tmp/days-retold-ux-a-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', args: ['--disable-gpu'] });
let zoom;
try {
  const page = context.pages()[0]; await observe(page, 'native-zoom-200');
  await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  assert.equal(await page.locator('#zoomLevel').inputValue(), '2');
  await save(page);
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.ratio >= before.ratio * 1.99 && after.width <= before.width / 1.99);
  await page.evaluate(() => window.scrollTo(0, 0)); await capture(page, 'zoom-200-saved-heading', true);
  await page.getByRole('link', { name: 'Twist this', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-saved-actions', true);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-editing', true);
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await page.getByText('Diary options', { exact: true }).click();
  await page.getByRole('button', { name: 'Clear my diary', exact: true }).click();
  await page.getByRole('dialog', { name: 'Clear this diary?', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Clear diary', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-clear-confirmation', true);
  await page.keyboard.press('Escape');
  zoom = { nativeBrowserZoom: 200, before, after, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }

for (const record of traffic) {
  assert.equal(record.processingRequests, 0); assert.equal(record.externalRequests, 0); assert.deepEqual(record.errors, []);
}
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({
  artifactSha256: createHash('sha256').update(artifact).digest('hex'), browser: browserVersion,
  application: 'packaged Spring Boot JAR', mode: 'mock', data: 'fictional isolated profiles only',
  evidence, traffic, zoom, paidRequests: 0, sarvamCredits: 0,
  physicalDevices: false, realTranscription: false, audioQuality: false,
}, null, 2) + '\n');
console.log(JSON.stringify({ captures: evidence.length, browserVersion, nativeZoom: 200, processingRequests: 0, sarvamCredits: 0 }));
