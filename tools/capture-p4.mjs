import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const application = new URL(process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:8087');
assert.ok(application.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(application.hostname), 'P4 captures require the loopback packaged mock application.');
const directory = new URL('../docs/progress/P4/', import.meta.url);
const screenshots = new URL('screenshots/', directory); await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
const evidence = []; const network = [];
const original = 'A fictional paper boat stayed by the window. I did not send the proposal.';
try {
  for (const [name, width, height] of [['narrow', 320, 720], ['mobile', 390, 844], ['wide-mobile', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage(); const requests = []; const errors = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() }));
    page.on('pageerror', error => errors.push(error.message));
    const capture = async surface => {
      await page.evaluate(() => document.fonts.ready); await page.evaluate(() => window.scrollTo(0, 0));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Overflow: ${name}/${surface}`);
      const filename = `${name}-${surface}.png`; await page.screenshot({ path: fileURLToPath(new URL(filename, screenshots)), fullPage: true });
      evidence.push({ viewport: { width, height }, surface, screenshot: `screenshots/${filename}`, horizontalOverflow: false });
    };
    await page.goto(new URL('/today', application).href);
    await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.goto(new URL('/operator', application).href);
    await page.getByRole('heading', { name: 'Operator access', exact: true }).waitFor();
    await page.getByText(/Operator sign-in is unavailable/).waitFor();
    assert.equal(await page.getByLabel('Password', { exact: true }).count(), 0); await capture('operator-unavailable');
    await page.goto(new URL('/diary', application).href);
    await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
    assert.ok((await page.getByRole('article', { name: 'Saved original', exact: true }).textContent()).includes(original));
    await capture('preserved-original');
    await page.goto(new URL('/sample', application).href);
    await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
    await page.getByText('Fictional sample', { exact: true }).waitFor(); await capture('public-sample');
    await page.goto(new URL('/diary', application).href);
    await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
    assert.ok((await page.getByRole('article', { name: 'Saved original', exact: true }).textContent()).includes(original));
    assert.deepEqual(errors, [], `Browser errors at ${name}`);
    assert.ok(requests.every(request => new URL(request.url).origin === application.origin));
    assert.deepEqual(requests.filter(request => request.method === 'POST'), [], `Unexpected processing at ${name}`);
    network.push({ viewport: name, providerPosts: 0, sessionPosts: 0, paidRequests: 0, externalRequests: 0, originalPreservedAfterSample: true });
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ browser: 'Playwright Chromium', browserVersion: browser.version(), application: 'packaged Spring Boot JAR',
  artifactSha256: createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex'),
  mode: 'mock', operatorLoginAvailable: false, physicalDevice: false, microphoneUsed: false, data: 'fictional isolated browser contexts', evidence, network }, null, 2) + '\n');
console.log(`Captured and checked ${evidence.length} fictional P4 screenshots.`);
