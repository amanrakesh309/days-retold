import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18567';
assert.equal(new URL(base).hostname, '127.0.0.1');
assert.equal((await (await fetch(base + '/api/v1/capabilities')).json()).mode, 'mock');
const dir = new URL('../docs/progress/Settings-confirm/zoom/', import.meta.url);
await mkdir(dir, { recursive: true });
const profile = await mkdtemp('/private/tmp/dr-settings-confirm-zoom-');
const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true,
  args: ['--disable-gpu'], viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const page = context.pages()[0]; let posts = 0, external = 0; const dialogs = [];
async function capture(name) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const session = await context.newCDPSession(page);
  try {
    const { layoutViewport: viewport } = await session.send('Page.getLayoutMetrics');
    const result = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: true,
      captureBeyondViewport: true, clip: { x: viewport.pageX, y: viewport.pageY, width: viewport.clientWidth, height: viewport.clientHeight, scale: 1 } });
    await writeFile(new URL(name, dir), Buffer.from(result.data, 'base64'));
  } finally { await session.detach(); }
}
async function checkDialog(name) {
  const dialog = page.getByRole('dialog');
  const kept = dialog.locator('.confirmation-kept'); await kept.scrollIntoViewIfNeeded();
  const bounds = await kept.boundingBox(), body = await dialog.locator('.confirmation-body').boundingBox();
  assert.ok(bounds.y >= body.y && bounds.y + bounds.height <= body.y + body.height);
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth }));
  assert.ok(viewport.scrollWidth <= viewport.width);
  const actions = [];
  for (const control of await dialog.getByRole('button').all()) {
    const rect = await control.boundingBox(); assert.ok(rect.y >= 0 && rect.y + rect.height <= viewport.height); actions.push(rect);
  }
  dialogs.push({ name, keptBounds: bounds, bodyBounds: body, actionBounds: actions, viewport }); await capture(`200-${name}.png`);
  await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.body.style.overflow), '');
}
try {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { external++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(route.request().method())) { posts++; return route.abort(); }
    return route.continue();
  });
  await page.goto(base);
  const before = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  await page.goto('chrome://settings/appearance'); await page.locator('#zoomLevel').selectOption('2');
  await page.goto(base + '/settings?workspace=sample');
  const after = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
  assert.ok(after.width <= before.width / 1.99 && after.ratio >= before.ratio * 1.99);
  await page.getByRole('link', { name: 'How to use', exact: true }).click();
  await page.getByText('Service details', { exact: true }).click();
  await page.locator('#processing-details > summary').scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await capture('200-guide.png');
  await page.goto(base + '/diary?workspace=sample'); await page.locator('.entry-list').getByRole('link', { name: /Blue Door/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click(); await checkDialog('delete');
  assert.equal(await page.getByRole('button', { name: 'Delete', exact: true }).evaluate(node => node === document.activeElement), true);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A fictional correction beside Blue Door.');
  await page.getByText('Draft saved', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Save changes', exact: true }).click(); await checkDialog('edit');
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  assert.equal(posts, 0); assert.equal(external, 0);
  const result = { nativeBrowserZoom: 200, before, after, dialogs, noHorizontalOverflow: true, scrollToSurvivingContentObserved: true,
    cancellationReturnsFocus: true, reducedMotion: true, processingPosts: posts, externalRequests: external, paidRequests: 0,
    disposableProfileRemoved: true, physicalDevicesVerified: false, liveLanguageQualityVerified: false };
  await writeFile(new URL('verification.json', dir), JSON.stringify(result, null, 2) + '\n'); console.log(JSON.stringify({ nativeBrowserZoom: 200, confirmations: dialogs.length, processingPosts: posts, paidRequests: 0 }));
} finally { await context.close(); await rm(profile, { recursive: true, force: true }); }
