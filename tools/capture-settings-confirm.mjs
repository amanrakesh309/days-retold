import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const stage = process.env.CAPTURE_STAGE === 'before' ? 'before' : 'after';
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18567';
assert.equal(new URL(base).hostname, '127.0.0.1');
assert.equal((await (await fetch(base + '/api/v1/capabilities')).json()).mode, 'mock');
const dir = new URL(`../docs/progress/Settings-confirm/${stage}/`, import.meta.url);
await mkdir(dir, { recursive: true });
const evidence = [], traffic = { processingPosts: 0, external: 0, errors: [] };
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
const page = await context.newPage();
const button = name => page.getByRole('button', { name, exact: true });
const link = name => page.getByRole('link', { name, exact: true });
page.on('pageerror', error => traffic.errors.push(error.message));
await page.route('**/*', route => {
  const request = route.request(), url = new URL(request.url());
  if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
  if (url.origin !== base) { traffic.external++; return route.abort(); }
  if (!['GET', 'HEAD'].includes(request.method())) { traffic.processingPosts++; return route.abort(); }
  return route.continue();
});
async function capture(name, width, { modal = false, keepScroll = false, viewport = false } = {}) {
  await page.setViewportSize({ width, height: 1000 });
  if (modal) await page.getByRole('dialog').waitFor();
  await page.mouse.move(0, 0);
  if (!modal && !keepScroll) await page.evaluate(() => scrollTo(0, 0));
  if (modal && !keepScroll && await page.locator('.confirmation-body').count()) await page.locator('.confirmation-body').evaluate(node => { node.scrollTop = 0; });
  await page.locator('img').evaluateAll(nodes => Promise.all(nodes.map(node => node.decode().catch(() => undefined))));
  const metrics = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector)?.getBoundingClientRect().toJSON() ?? null;
    const title = document.querySelector('[role="dialog"] h2, h1');
    return { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth,
      frame: rect('.journal'), dialog: rect('.confirm-dialog'), actions: rect('.confirm-dialog > .dialog-actions'),
      bodyLocked: document.body.style.overflow === 'hidden', titleWeight: title && getComputedStyle(title).fontWeight };
  });
  assert.ok(metrics.scrollWidth <= metrics.width, `${name}-${width}: horizontal overflow`);
  if (stage === 'after' && modal) { assert.ok(metrics.actions.top >= 0 && metrics.actions.bottom <= metrics.height, `${name}: actions outside viewport`); assert.ok(metrics.bodyLocked); }
  const file = `${width}-${name}.png`;
  await page.screenshot({ path: fileURLToPath(new URL(file, dir)), fullPage: !modal && !viewport });
  evidence.push({ file, state: name, scope: modal || viewport ? 'actual viewport' : 'full page', ...metrics });
}
async function pair(name, options) { for (const width of [1440, 390]) await capture(name, width, options); }
async function reviewWidths(name) { for (const width of stage === 'after' ? [320, 390, 430, 768, 1024, 1440, 1920] : [1440, 390]) await capture(name, width, { modal: true }); }
try {
  await page.goto(base + '/today');
  await page.getByRole('textbox', { name: 'World setting', exact: true }).fill(Array.from('A fictional city of lanterns where paper kites carry letters. '.repeat(12)).slice(0, 500).join(''));
  await button('Use my world').click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A fictional paper lantern waited beside Blue Door.');
  await page.getByText('Draft saved', { exact: true }).waitFor();
  if (stage === 'after') await pair('writing-copy');
  await link('Settings').click(); await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  for (const width of stage === 'after' ? [320, 390, 430, 768, 1024, 1440, 1920] : [1440, 390]) await capture('settings', width);
  await button('Clear my diary').click(); await pair('clear-confirmation', { modal: true }); await button('Cancel').click();
  if (stage === 'after') {
    await link('How to use').click(); await page.getByRole('heading', { name: 'How to use Days Retold', exact: true }).waitFor(); await pair('how-to-use');
    await page.getByText('Service details', { exact: true }).click();
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.locator('#processing-details').scrollIntoViewIfNeeded(); await capture('service-details', width, { keepScroll: true, viewport: true });
    }
    await page.route('**/api/v1/capabilities', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'FICTIONAL_UNAVAILABLE', message: 'Service unavailable.', retryable: false, operationId: 'fictional-test' }) }));
    await page.getByRole('navigation', { name: 'Your diary' }).getByRole('link', { name: 'Today', exact: true }).click();
    await link('Settings').click(); await button('Clear my diary').waitFor(); await capture('service-unavailable-settings', 390);
    await link('How to use').click(); await page.getByText('Service details', { exact: true }).click();
    await page.getByText('Service details are unavailable. Your saved writing stays in this browser.', { exact: true }).waitFor();
    await page.locator('#processing-details').scrollIntoViewIfNeeded(); await capture('service-unavailable-guide', 1440, { keepScroll: true, viewport: true });
    await page.unroute('**/api/v1/capabilities');
    await page.goto(base + '/settings?workspace=sample'); await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor(); await pair('sample-settings');
    await button('Reset sample').click(); await pair('reset-confirmation', { modal: true }); await button('Cancel').click();
  }
  await page.goto(base + '/diary?workspace=sample'); await page.locator('.entry-list').getByRole('link', { name: /Blue Door/ }).click();
  await button('Delete').click(); await reviewWidths('delete-confirmation');
  if (stage === 'after') {
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.locator('.confirmation-body').evaluate(node => { node.scrollTop = node.scrollHeight; });
    await capture('delete-what-stays', 390, { modal: true, keepScroll: true });
  }
  await button('Cancel').click(); await button('Edit').click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A reviewed fictional correction beside Blue Door.');
  await page.getByText('Draft saved', { exact: true }).waitFor(); await button('Save changes').click(); await reviewWidths('edit-confirmation');
  await button('Cancel').click(); await button('Cancel edit').click();
  if (stage === 'after') {
    await page.goto(base + '/sample'); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
    await page.locator('.story-source > summary').click(); await pair('reader-copy');
    await page.goto(base + '/today'); await button('Save entry').click(); await link('Twist this').click(); await button('Create story').waitFor(); await pair('story-review-copy');
  }
  assert.equal(traffic.processingPosts, 0); assert.equal(traffic.external, 0); assert.deepEqual(traffic.errors, []);
  const artifact = stage === 'after' ? createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex') : 'retained previous mock artifact';
  const report = { stage, artifactSha256: artifact, mode: 'mock', browser: browser.version(), evidence, traffic,
    fixtures: 'Disposable fictional browser profile; 500-character world, local draft and prepared two-chapter sample. All confirmations cancelled.',
    paidRequests: 0, sarvamCredits: 0, physicalDeviceVerification: false, liveLanguageVerification: false };
  await writeFile(new URL('captures.json', dir), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ stage, captures: evidence.length, processingPosts: traffic.processingPosts, paidRequests: 0 }));
} finally { await context.close(); await browser.close(); }
