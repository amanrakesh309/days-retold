import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18207';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
assert.equal((await (await fetch(`${base}/api/v1/capabilities`)).json()).mode, 'mock');
const directory = new URL('../docs/progress/UX-D/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const evidence = [], traffic = [], original = 'Fictional test: someone heard the story for the first time.';
const args = ['--disable-gpu'];

async function rejectedReplacement(page, name) {
  const record = { name, fixtureStoryPosts: 0, unexpectedPosts: 0, externalRequests: 0, errors: [] };
  traffic.push(record); page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() !== 'POST' || url.pathname !== '/api/v1/stories') { record.unexpectedPosts++; return route.abort(); }
      record.fixtureStoryPosts++;
      if (record.fixtureStoryPosts === 2) return route.fulfill({ status: 200, contentType: 'application/json', headers: {
        'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': request.headers()['idempotency-key'],
      }, body: JSON.stringify({ title: 'An unusable replacement', scene: 'The fictional writer gave a SIGH.', proposal: null, cues: [] }) });
    }
    return route.continue();
  });
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('combobox', { name: 'Story style', exact: true }).selectOption('comedy');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.locator('.story-prose').waitFor();
  const scene = await page.locator('.story-prose').innerText();
  const title = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByRole('link', { name: 'Review and regenerate', exact: true }).click();
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace this retelling?', exact: true }).getByRole('button', { name: 'Replace retelling', exact: true }).click();
  const alert = page.getByRole('alert'); await alert.waitFor();
  assert.match(await alert.innerText(), /Voice directions appeared/);
  assert.equal(await page.getByRole('textbox', { name: 'Words to retell', exact: true }).inputValue(), original);
  return async () => {
    await page.getByRole('link', { name: title, exact: true }).click();
    await page.locator('.story-prose').waitFor();
    assert.equal(await page.locator('.story-prose').innerText(), scene);
    await page.reload(); await page.locator('.story-prose').waitFor();
    assert.equal(await page.locator('.story-prose').innerText(), scene);
    assert.equal(record.fixtureStoryPosts, 2);
  };
}

async function capture(page, name, nativeZoom = false) {
  if (!nativeZoom) await page.evaluate(() => window.scrollTo(0, 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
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
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(); const recover = await rejectedReplacement(page, `${width}px`);
      await capture(page, `${width}-quality-error`); await recover(); await capture(page, `${width}-preserved-take`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

const temporary = await mkdtemp('/private/tmp/days-retold-quality-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true, args,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
let zoom;
try {
  const page = context.pages()[0]; await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  const recover = await rejectedReplacement(page, 'native-zoom-200');
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await page.getByRole('alert').scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-quality-error', true);
  await recover(); await page.locator('.story-prose').scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-preserved-take', true);
  zoom = { nativeBrowserZoom: 200, before, after, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
for (const record of traffic) { assert.equal(record.fixtureStoryPosts, 2); assert.equal(record.unexpectedPosts, 0); assert.equal(record.externalRequests, 0); assert.deepEqual(record.errors, []); }
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ artifactSha256: createHash('sha256').update(artifact).digest('hex'),
  application: 'packaged Spring Boot JAR', browser: browserVersion, mode: 'mock', data: 'fictional isolated profiles only', evidence, traffic, zoom,
  physicalDevices: false, audiblePlayback: false, paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ screenshots: evidence.length, fixtureStoryPosts: 12, nativeZoom: 200, paidRequests: 0 }));
