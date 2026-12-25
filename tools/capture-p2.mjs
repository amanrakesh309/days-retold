import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const directory = new URL('../docs/progress/P2/', import.meta.url);
const screenshots = new URL('screenshots/', directory);
await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
const evidence = [];
const network = [];
try {
  for (const [name, width, height] of [['narrow', 320, 720], ['mobile', 390, 844], ['wide-mobile', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() }));
    page.on('pageerror', error => errors.push(error.message));
    const capture = async surface => {
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Overflow: ${name}/${surface}`);
      const filename = `${name}-${surface}.png`;
      await page.screenshot({ path: fileURLToPath(new URL(filename, screenshots)), fullPage: true });
      evidence.push({ viewport: { width, height }, surface, screenshot: `screenshots/${filename}`, horizontalOverflow: false });
    };
    await page.goto('http://127.0.0.1:8087/today');
    await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A floating city where letters travel by kite.');
    await page.getByRole('button', { name: 'Use my world', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('I left a paper boat beside the window. A fictional secret stayed on the page.');
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click();
    await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Twist this', exact: true }).click();
    const reviewUrl = page.url();
    await page.getByRole('textbox', { name: 'Story excerpt', exact: true }).fill('I left a paper boat beside the window.');
    await page.getByRole('radio', { name: 'Hindi', exact: true }).check();
    await capture('review');
    await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('view') === 'story');
    await page.getByText('Preview', { exact: true }).first().waitFor();
    await capture('fantasy-hindi');
    const comedyReview = new URL(reviewUrl);
    comedyReview.searchParams.set('style', 'comedy');
    await page.goto(comedyReview.href);
    await page.getByRole('textbox', { name: 'Story excerpt', exact: true }).fill('I left a paper boat beside the window.');
    await page.getByRole('radio', { name: 'English', exact: true }).check();
    await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('view') === 'story');
    await page.locator('.story-prose').waitFor();
    await capture('comedy-english');
    assert.deepEqual(errors, [], `Browser errors at ${name}`);
    assert.ok(requests.every(request => new URL(request.url).origin === 'http://127.0.0.1:8087'));
    const writes = requests.filter(request => !['GET', 'HEAD'].includes(request.method));
    assert.equal(writes.length, 2);
    assert.ok(writes.every(request => request.method === 'POST' && new URL(request.url).pathname === '/api/v1/stories'));
    network.push({ viewport: name, mockStoryRequests: 2, audioRequests: 0, paidRequests: 0, externalRequests: 0 });
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({
  browser: 'Playwright Chromium', browserVersion: browser.version(), application: 'packaged Spring Boot JAR',
  artifactSha256: createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex'),
  mode: 'mock', physicalDevice: false, data: 'fictional, isolated browser contexts', evidence, network,
}, null, 2) + '\n');
console.log(`Captured and checked ${evidence.length} fictional P2 screenshots.`);
