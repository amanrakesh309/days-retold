import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const directory = new URL('../docs/progress/P1/', import.meta.url);
const screenshots = new URL('screenshots/', directory);
await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
const evidence = [];
const network = [];
try {
  for (const [name, width, height] of [['mobile', 390, 844], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    // A fresh context contains only this script's fictional diary, never the user's diary.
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
      evidence.push({ viewport: { width, height }, surface, title: await page.title(), screenshot: `screenshots/${filename}`, horizontalOverflow: false });
    };
    await page.goto('http://127.0.0.1:8087/');
    await page.getByRole('link', { name: 'Start my diary', exact: true }).click();
    await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A floating city where letters travel by kite.');
    await capture('setup');
    await page.getByRole('button', { name: 'Use my world', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('I left a paper boat beside the window.\nIt carried one small wish.');
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await capture('today');
    await page.getByRole('button', { name: 'Save entry', exact: true }).click();
    await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('navigation', { name: 'Your diary' }).getByRole('link', { name: 'Diary', exact: true }).click();
    await page.getByRole('link', { name: /I left a paper boat beside the window/ }).click();
    await capture('diary');
    await page.goto('http://127.0.0.1:8087/sample');
    await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
    await capture('sample');
    assert.deepEqual(errors, [], `Browser errors at ${name}`);
    assert.ok(requests.every(request => request.method === 'GET' && new URL(request.url).origin === 'http://127.0.0.1:8087'));
    const apiRequests = requests.filter(request => new URL(request.url).pathname.startsWith('/api'));
    assert.ok(apiRequests.every(request => new URL(request.url).pathname === '/api/v1/capabilities'));
    network.push({ viewport: name, metadataReads: apiRequests.length, providerRequests: 0, writesToServer: 0, externalRequests: 0 });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({
  browser: 'Playwright Chromium', browserVersion: browser.version(), application: 'packaged Spring Boot JAR',
  physicalDevice: false, data: 'fictional, isolated browser contexts', evidence, network,
}, null, 2) + '\n');
console.log(`Captured and checked ${evidence.length} fictional P1 screenshots.`);
