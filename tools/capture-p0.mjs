import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const reportDirectory = process.argv[2]
  ? pathToFileURL(resolve(process.argv[2]) + '/')
  : new URL('../docs/progress/P0/', import.meta.url);
const destination = new URL('screenshots/', reportDirectory);
await mkdir(destination, { recursive: true });
// Full Chromium avoids a headless-shell compositor hang on this Mac.
const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--disable-gpu'] });
const browserVersion = browser.version();
const results = [];
try {
  for (const [name, width, height] of [['mobile', 390, 844], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() }));
    page.on('pageerror', error => errors.push(error.message));
    for (const [surface, route] of [['today', '/'], ['sample', '/sample']]) {
      await page.goto(`http://127.0.0.1:8087${route}`);
      await page.locator('h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(scrollWidth <= width, `Horizontal overflow at ${name}/${surface}`);
      const filename = `${name}-${surface}.png`;
      await page.screenshot({ path: fileURLToPath(new URL(filename, destination)), fullPage: true });
      results.push({ viewport: { width, height }, surface, route, title: await page.title(), horizontalOverflow: false,
                     screenshot: `screenshots/${filename}`, capture: 'Chromium viewport emulation, full page' });
    }
    assert.deepEqual(errors, [], `Browser errors at ${name}`);
    assert.ok(requests.every(request => request.method === 'GET' && new URL(request.url).origin === 'http://127.0.0.1:8087'));
    assert.ok(requests.every(request => !new URL(request.url).pathname.startsWith('/api')));
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(new URL('browser-capture.json', reportDirectory), JSON.stringify({
  browser: 'Playwright Chromium', browserVersion, application: 'packaged Spring Boot JAR',
  physicalDevice: false, externalRequests: 0, apiRequests: 0, results,
}, null, 2) + '\n');
console.log(`Captured ${results.length} fictional screenshots from the packaged application.`);
