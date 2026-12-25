import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const directory = new URL('../docs/progress/P3/', import.meta.url);
const screenshots = new URL('screenshots/', directory); await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const evidence = []; const network = [];
try {
  for (const [name, width, height] of [['narrow', 320, 720], ['mobile', 390, 844], ['wide-mobile', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', permissions: ['microphone'] });
    const page = await context.newPage(); const requests = []; const errors = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() })); page.on('pageerror', error => errors.push(error.message));
    const capture = async surface => {
      await page.evaluate(() => document.fonts.ready);
      // Full-page capture otherwise paints an off-viewport fixed skip link at the prior scroll offset.
      await page.evaluate(() => window.scrollTo(0, 0));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Overflow: ${name}/${surface}`);
      const filename = `${name}-${surface}.png`; await page.screenshot({ path: fileURLToPath(new URL(filename, screenshots)), fullPage: true });
      evidence.push({ viewport: { width, height }, surface, screenshot: `screenshots/${filename}`, horizontalOverflow: false });
    };
    await page.goto('http://127.0.0.1:8087/today');
    await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('I did not send the fictional proposal. A paper boat stayed by the window.');
    await page.getByText('Draft saved', { exact: true }).waitFor(); await capture('today');
    await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
    await page.waitForTimeout(650); // Complete encoded samples from Chromium's virtual device, never the user's microphone.
    await page.getByRole('button', { name: 'Stop recording', exact: true }).click(); await page.getByText(/Recording ready/).waitFor(); await capture('recording-consent');
    await page.getByRole('button', { name: 'Transcribe', exact: true }).click(); await page.getByRole('textbox', { name: 'Transcript', exact: true }).waitFor(); await capture('transcript-review');
    await page.getByRole('button', { name: 'Insert transcript', exact: true }).click(); await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Twist this', exact: true }).click(); await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('view') === 'story');
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); await page.getByRole('button', { name: 'Show original story', exact: true }).waitFor(); await capture('translated-reader');
    assert.deepEqual(errors, [], `Browser errors at ${name}`);
    assert.ok(requests.every(request => new URL(request.url).origin === 'http://127.0.0.1:8087'));
    const posts = requests.filter(request => request.method === 'POST').map(request => new URL(request.url).pathname);
    assert.deepEqual(posts, ['/api/v1/transcriptions', '/api/v1/stories', '/api/v1/translations']);
    network.push({ viewport: name, fixtureTranscriptions: 1, fixtureStories: 1, pairedFixtureTranslations: 1, audioRequests: 0, paidRequests: 0, externalRequests: 0 });
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ browser: 'Playwright Chromium', browserVersion: browser.version(),
  application: 'packaged Spring Boot JAR', artifactSha256: createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex'),
  mode: 'mock', physicalDevice: false, microphone: 'Chromium virtual recording device; no physical microphone used', data: 'fictional isolated browser contexts', evidence, network }, null, 2) + '\n');
console.log(`Captured and checked ${evidence.length} fictional P3 screenshots.`);
