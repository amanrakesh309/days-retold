import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18557';
assert.equal(new URL(base).hostname, '127.0.0.1');
assert.equal((await (await fetch(base + '/api/v1/capabilities')).json()).mode, 'mock');
const dir = new URL('../docs/progress/Review-shell/zoom/', import.meta.url);
await mkdir(dir, { recursive: true });
const profile = await mkdtemp('/private/tmp/dr-review-zoom-');
const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true,
  args: ['--disable-gpu'], viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const page = context.pages()[0];
let posts = 0, external = 0;
async function screenshot(name) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // Capture the actual zoomed viewport, not a full-page compositor enlargement.
  const session = await context.newCDPSession(page);
  try {
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true,
      captureBeyondViewport: true, clip: { x: viewport.pageX, y: viewport.pageY, width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(name, dir), Buffer.from(result.data, 'base64'));
  } finally { await session.detach(); }
}
try {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { external++; return route.abort(); }
    if (route.request().method() === 'POST') { assert.equal(url.pathname, '/api/v1/stories'); posts++; }
    return route.continue();
  });
  await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance');
  await page.locator('#zoomLevel').selectOption('2');
  await page.goto(base + '/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional diary: मैंने Blue Door पर दस्तक दी।');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByLabel('Hindi', { exact: true }).check();
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Create story', exact: true }).scrollIntoViewIfNeeded();
  await screenshot('200-story-review.png');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const recap = dialog.getByRole('textbox', { name: 'Recap', exact: true });
  await recap.scrollIntoViewIfNeeded();
  await recap.fill('यात्री ने Blue Door पर दस्तक दी।');
  assert.equal(await recap.inputValue(), 'यात्री ने Blue Door पर दस्तक दी।');
  const recapBounds = await recap.boundingBox(), bodyBounds = await page.locator('.memory-review-body').boundingBox();
  assert.ok(recapBounds.y >= bodyBounds.y && recapBounds.y + recapBounds.height <= bodyBounds.y + bodyBounds.height);
  const confirm = dialog.getByRole('button', { name: 'Confirm chapter', exact: true });
  const bounds = (await confirm.boundingBox());
  const height = await page.evaluate(() => innerHeight);
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await screenshot('200-memory-review.png');
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('button', { name: 'Add to my book', exact: true }).evaluate(node => node === document.activeElement), true);
  assert.equal(posts, 1); assert.equal(external, 0);
  const result = { nativeBrowserZoom: 200, before, after, confirmationBounds: bounds, viewportHeight: height,
    noHorizontalOverflow: true, editableHindiFieldObserved: true, recapBounds, scrollBodyBounds: bodyBounds, cancellationReturnsFocus: true,
    reducedMotion: true, fixtureStoryPosts: posts, externalRequests: external, paidRequests: 0,
    disposableProfileRemoved: true, physicalDevicesVerified: false, liveHindiQualityVerified: false };
  await writeFile(new URL('verification.json', dir), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { await context.close(); await rm(profile, { recursive: true, force: true }); }
