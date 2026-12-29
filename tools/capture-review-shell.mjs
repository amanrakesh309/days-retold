import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const stage = process.env.CAPTURE_STAGE === 'before' ? 'before' : 'after';
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18557';
assert.equal(new URL(base).hostname, '127.0.0.1');
assert.equal((await (await fetch(base + '/api/v1/capabilities')).json()).mode, 'mock');
const dir = new URL(`../docs/progress/Review-shell/${stage}/`, import.meta.url);
await mkdir(dir, { recursive: true });
const evidence = [], traffic = { fixtureStoryPosts: 0, otherPosts: 0, external: 0, errors: [] };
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
  if (request.method() === 'POST') {
    if (url.pathname === '/api/v1/stories') traffic.fixtureStoryPosts++;
    else { traffic.otherPosts++; return route.abort(); }
  }
  return route.continue();
});
async function capture(name, width, modal = false, keepPosition = false) {
  await page.setViewportSize({ width, height: 1000 });
  await page.mouse.move(0, 0);
  if (!modal) await page.evaluate(() => scrollTo(0, 0));
  const body = page.locator('.memory-review-body');
  if (modal && !keepPosition && await body.count()) await body.evaluate(node => { node.scrollTop = 0; });
  await page.locator('img').evaluateAll(nodes => Promise.all(nodes.map(node => node.decode().catch(() => undefined))));
  const metrics = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector)?.getBoundingClientRect().toJSON() ?? null;
    const title = document.querySelector('[role="dialog"] h2, h1');
    return { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth,
      frame: rect('.journal'), dialog: rect('.memory-review-dialog'), footer: rect('.memory-review-footer'),
      titleWeight: title && getComputedStyle(title).fontWeight,
      bodyLocked: document.body.style.overflow === 'hidden' };
  });
  assert.ok(metrics.scrollWidth <= metrics.width, `${name}-${width}: horizontal overflow`);
  if (stage === 'after') assert.ok(metrics.frame.height >= metrics.height, `${name}: short frame`);
  if (stage === 'after' && modal) {
    assert.ok(metrics.footer.top >= 0 && metrics.footer.bottom <= metrics.height, `${name}: footer outside viewport`);
    assert.ok(metrics.bodyLocked);
  }
  const file = `${width}-${name}.png`;
  await page.screenshot({ path: fileURLToPath(new URL(file, dir)), fullPage: !modal });
  evidence.push({ file, state: name, viewport: modal ? 'actual viewport' : 'full page', ...metrics });
}
async function pair(name, modal = false) { for (const width of [1440, 390]) await capture(name, width, modal); }
try {
  await page.goto(base + '/'); await page.getByRole('heading', { level: 1 }).waitFor(); await pair('welcome');
  await link('Start my diary').click();
  if (stage === 'after') await pair('world-setup');
  await button('Skip and start writing').click();
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  await editor.waitFor(); await pair('today');
  if (stage === 'after') {
    await editor.fill(Array.from('A fictional lantern waited beside Blue Door.\n'.repeat(60)).slice(0, 2000).join(''));
    await pair('long-entry');
  }
  await editor.fill('A fictional paper lantern waited beside Blue Door.');
  await button('Save entry').click(); await link('Twist this').waitFor();
  if (stage === 'after') await pair('saved-entry');
  await link('Twist this').click(); await button('Create story').waitFor();
  for (const width of stage === 'after' ? [320, 390, 430, 768, 1024, 1440, 1920] : [390, 1440]) await capture('story-review', width);
  if (stage === 'after') {
    await page.getByLabel('Dry comedy', { exact: true }).check(); await pair('comedy-review');
    await page.getByLabel('Epic fantasy', { exact: true }).check();
    await page.locator('.continuity-review > summary').click();
    await page.locator('.advanced-story-options > summary').click();
    await page.getByRole('checkbox', { name: 'Keep a named detail in this story', exact: true }).check();
    await page.getByRole('textbox', { name: 'Name to keep', exact: true }).fill('Blue Door');
    await page.locator('.sharing-details > summary').click();
    await pair('expanded-review');
  }
  await button('Create story').click(); await button('Add to my book').waitFor();
  const preview = page.url();
  if (stage === 'after') await pair('fantasy-preview');
  await button('Add to my book').click();
  const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await dialog.getByRole('textbox', { name: 'Book title', exact: true }).waitFor();
  for (const width of stage === 'after' ? [320, 390, 430, 768, 1024, 1440, 1920] : [390, 1440]) await capture('memory-review', width, true);
  if (stage === 'after') {
    await dialog.getByText('Review complete memory', { exact: true }).click();
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.locator('.memory-review-body').evaluate(node => { node.scrollTop = node.scrollHeight; });
      await capture('complete-memory', width, true, true);
    }
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal(await button('Add to my book').evaluate(node => node === document.activeElement), true);
    await button('Add to my book').click();
    await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('chapter') === '1');
    await page.goto(base + '/book'); await page.getByRole('heading', { level: 1 }).waitFor(); await pair('my-book');
    await page.goto(base + '/diary'); await page.locator('.original-prose').waitFor(); await pair('diary');
    await page.goto(base + '/sample'); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor(); await pair('sample-reader');
    await page.goto(base + '/settings'); await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor(); await pair('settings');
    await page.route('**/assets/*.png', route => route.abort());
    const review = new URL(preview); review.searchParams.set('view', 'review');
    await page.goto(review.toString()); await button('Create story').waitFor(); await pair('illustration-unavailable');
  }
  assert.equal(traffic.fixtureStoryPosts, 1); assert.equal(traffic.otherPosts, 0); assert.equal(traffic.external, 0); assert.deepEqual(traffic.errors, []);
  const artifact = stage === 'after' ? createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex') : 'retained previous mock artifact';
  const report = { stage, artifactSha256: artifact, mode: 'mock', browser: browser.version(), evidence, traffic,
    fixtures: 'Disposable fictional browser workspace; approved illustrations; optional named detail Blue Door.',
    paidRequests: 0, sarvamCredits: 0, physicalDeviceVerification: false, liveLanguageVerification: false };
  await writeFile(new URL('captures.json', dir), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ stage, captures: evidence.length, fixtureStoryPosts: traffic.fixtureStoryPosts, paidRequests: 0 }));
} finally { await context.close(); await browser.close(); }
