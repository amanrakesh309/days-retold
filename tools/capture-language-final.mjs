import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18457';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
assert.equal((await (await fetch(`${base}/api/v1/capabilities`)).json()).mode, 'mock');
const directory = new URL('../docs/progress/UX-H/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const evidence = [], traffic = [], original = 'Fictional test: someone heard the story for the first time.';
const args = ['--disable-gpu'];

async function languagePreview(page, name) {
  const record = { name, fixtureStoryPosts: 0, fixtureTranslationPosts: 0, unexpectedPosts: 0, externalRequests: 0, errors: [] };
  traffic.push(record); page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() === 'POST' && url.pathname === '/api/v1/stories') record.fixtureStoryPosts++;
      else if (request.method() === 'POST' && url.pathname === '/api/v1/translations') record.fixtureTranslationPosts++;
      else { record.unexpectedPosts++; return route.abort(); }
    }
    return route.continue();
  });
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.locator('.story-prose').waitFor();
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await page.getByRole('button', { name: 'Show original story', exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'सफ़र की शुरुआत');
  assert.match(await page.locator('.story-prose').innerText(), /The Traveller/);
  return record;
}

async function capture(page, name, nativeZoom = false) {
  if (!nativeZoom) await page.evaluate(() => window.scrollTo(0, 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
  assert.ok(layout.scrollWidth <= layout.width, `${name}: horizontal overflow`);
  const file = `screenshots/${name}.png`;
  const dialog = await page.getByRole('dialog').isVisible();
  if (nativeZoom) {
    const session = await page.context().newCDPSession(page);
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true,
      clip: { x: viewport.pageX, y: viewport.pageY, width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(file, directory), Buffer.from(result.data, 'base64')); await session.detach();
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage: !dialog });
  evidence.push({ file, scope: nativeZoom ? 'actual viewport at native 200% zoom' : dialog ? 'actual dialog viewport' : 'full page', ...layout });
}

const browser = await chromium.launch({ channel: 'chromium', headless: true, args });
const browserVersion = browser.version();
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(); await languagePreview(page, `${width}px`);
      await capture(page, `${width}-hindi-title`);
      await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
      await page.getByRole('textbox', { name: 'Translated title', exact: true }).waitFor();
      await capture(page, `${width}-title-editor`);
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      await page.getByRole('button', { name: 'Translate title and story again', exact: true }).click();
      await page.getByRole('dialog', { name: 'Replace saved translation?', exact: true }).waitFor();
      await capture(page, `${width}-refresh-review`);
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

const temporary = await mkdtemp('/private/tmp/days-retold-language-final-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true, args,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
let zoom;
try {
  const page = context.pages()[0]; await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  await languagePreview(page, 'native-zoom-200');
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-hindi-title', true);
  await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
  await page.getByRole('textbox', { name: 'Translated title', exact: true }).scrollIntoViewIfNeeded(); await capture(page, 'zoom-200-title-editor', true);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Translate title and story again', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace saved translation?', exact: true }).waitFor(); await capture(page, 'zoom-200-refresh-review', true);
  zoom = { nativeBrowserZoom: 200, before, after, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
for (const record of traffic) { assert.equal(record.fixtureStoryPosts, 1); assert.equal(record.fixtureTranslationPosts, 1); assert.equal(record.unexpectedPosts, 0); assert.equal(record.externalRequests, 0); assert.deepEqual(record.errors, []); }
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ artifactSha256: createHash('sha256').update(artifact).digest('hex'),
  application: 'packaged Spring Boot JAR', browser: browserVersion, mode: 'mock', data: 'fictional isolated profiles only', evidence, traffic, zoom,
  physicalDevices: false, audiblePlayback: false, paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ screenshots: evidence.length, fixtureStoryPosts: 6, fixtureTranslationPosts: 6, nativeZoom: 200, paidRequests: 0 }));
