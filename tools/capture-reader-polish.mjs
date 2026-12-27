import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18147';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
assert.equal((await (await fetch(`${base}/api/v1/capabilities`)).json()).mode, 'mock');
const directory = new URL('../docs/progress/UX-C/', import.meta.url);
await mkdir(new URL('screenshots/', directory), { recursive: true });
const evidence = [], traffic = [];
const args = ['--disable-gpu'];
async function observe(page, name) {
  const record = { name, fixtureStoryPosts: 0, unexpectedPosts: 0, externalRequests: 0, errors: [] };
  traffic.push(record); page.on('pageerror', error => record.errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { record.externalRequests++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() === 'POST' && url.pathname === '/api/v1/stories') record.fixtureStoryPosts++;
      else { record.unexpectedPosts++; return route.abort(); }
    }
    return route.continue();
  });
}
async function preview(page, style = 'fantasy', language = 'en-IN') {
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional diary: I found a lantern by the Blue Door. मैंने प्रस्ताव नहीं भेजा।');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('combobox', { name: 'Story style', exact: true }).selectOption(style);
  await page.getByRole('combobox', { name: 'Story language', exact: true }).selectOption(language);
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.locator('.story-prose').waitFor();
}
async function capture(page, name, { nativeZoom = false, dialog = false, simulatedText = false } = {}) {
  if (!nativeZoom && !dialog) await page.evaluate(() => window.scrollTo(0, 0));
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
  } else await page.screenshot({ path: fileURLToPath(new URL(file, directory)), fullPage: !dialog });
  evidence.push({ file, scope: nativeZoom ? 'actual viewport at native 200% zoom' : dialog ? 'actual dialog viewport' : 'full page', simulatedText, ...layout });
}
const browser = await chromium.launch({ channel: 'chromium', headless: true, args });
const browserVersion = browser.version();
try {
  for (const width of [320, 390, 430, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(); await observe(page, `${width}px`); await preview(page);
      const add = page.getByRole('button', { name: 'Add to my book', exact: true });
      assert.equal(await page.locator('.story-prose + .chapter-acceptance').getByRole('button', { name: 'Add to my book', exact: true }).count(), 1);
      const bounds = await add.boundingBox(); assert.ok(bounds.height >= 44 && bounds.width >= 44);
      await capture(page, `${width}-fantasy-preview`);
      await page.locator('.story-source > summary').focus(); await page.keyboard.press('Enter');
      await page.getByRole('region', { name: 'Narration', exact: true }).locator('summary').focus(); await page.keyboard.press('Enter');
      await capture(page, `${width}-details-expanded`);
      await add.click();
      const review = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
      await review.getByRole('textbox', { name: /^Book title/ }).waitFor();
      await capture(page, `${width}-memory-review`, { dialog: true });
      await review.getByRole('button', { name: 'Confirm chapter', exact: true }).scrollIntoViewIfNeeded();
      await capture(page, `${width}-memory-review-actions`, { dialog: true });
      await review.getByRole('button', { name: 'Cancel', exact: true }).click();
      assert.equal(await add.evaluate(element => element === document.activeElement), true);
      await add.click(); await review.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
      await page.getByText('Chapter 1', { exact: true }).first().waitFor();
      assert.equal(await page.getByRole('button', { name: 'Add to my book', exact: true }).count(), 0);
      await capture(page, `${width}-accepted-chapter`);
      await page.getByRole('link', { name: 'Diary', exact: true }).click();
      await page.getByRole('link', { name: 'Read epic fantasy', exact: true }).click();
      await page.getByText('Saved as chapter 1.', { exact: false }).waitFor();
      await capture(page, `${width}-saved-preview`);
      await page.goto(`${base}/sample`);
      await page.getByRole('button', { name: 'Listen', exact: true }).waitFor();
      if (width === 320 || width === 1440) await capture(page, `${width}-sample-playback`);
    } finally { await context.close(); }
    const comedy = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
    try {
      const page = await comedy.newPage(); await observe(page, `${width}px-comedy`); await preview(page, 'comedy');
      assert.equal(await page.getByRole('button', { name: 'Add to my book', exact: true }).count(), 0);
      await capture(page, `${width}-comedy`);
    } finally { await comedy.close(); }
  }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage(); await observe(page, 'Hindi-long-text'); await preview(page, 'fantasy', 'hi-IN');
    await capture(page, '390-hindi');
    await page.locator('.story-prose').evaluate(element => element.textContent += '\n' + 'काल्पनिक लालटेन की रोशनी में उसने द्वार देखा। '.repeat(36) + 'LongFictionalName'.repeat(24));
    await capture(page, '390-long-fictional-text', { simulatedText: true });
    await page.getByRole('button', { name: 'Add to my book', exact: true }).scrollIntoViewIfNeeded();
    await capture(page, '390-long-text-action', { dialog: true, simulatedText: true });
  } finally { await context.close(); }
} finally { await browser.close(); }

const temporary = await mkdtemp('/private/tmp/days-retold-ux-c-zoom-');
const context = await chromium.launchPersistentContext(temporary, { channel: 'chromium', headless: true, args,
  viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
let zoom;
try {
  const page = context.pages()[0]; await observe(page, 'native-zoom-200'); await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  await preview(page);
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await page.getByRole('button', { name: 'Add to my book', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-primary-action', { nativeZoom: true });
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
  await page.getByRole('dialog', { name: 'What the book will remember', exact: true }).getByRole('textbox', { name: /^Book title/ }).waitFor();
  await capture(page, 'zoom-200-memory-review', { nativeZoom: true });
  await page.getByRole('dialog', { name: 'What the book will remember', exact: true }).getByRole('button', { name: 'Confirm chapter', exact: true }).scrollIntoViewIfNeeded();
  await capture(page, 'zoom-200-memory-review-actions', { nativeZoom: true });
  zoom = { nativeBrowserZoom: 200, before, after, disposableProfileRemoved: true };
} finally { await context.close(); await rm(temporary, { recursive: true, force: true }); }
for (const record of traffic) { assert.equal(record.unexpectedPosts, 0); assert.equal(record.externalRequests, 0); assert.deepEqual(record.errors, []); }
const artifact = await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ artifactSha256: createHash('sha256').update(artifact).digest('hex'),
  application: 'packaged Spring Boot JAR', browser: browserVersion, mode: 'mock', data: 'fictional isolated profiles only',
  evidence, traffic, zoom, physicalDevices: false, audiblePlayback: false, paidRequests: 0, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ screenshots: evidence.length, fixtureStoryPosts: traffic.reduce((n, item) => n + item.fixtureStoryPosts, 0), nativeZoom: 200, paidRequests: 0 }));
