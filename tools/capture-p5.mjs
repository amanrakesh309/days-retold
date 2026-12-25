import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixture, rows, saveInput, review, generateReviewed, openMemory, confirmMemory, assertMemory } from './p5-book-flow.mjs';

const require = createRequire(new URL('../web/package.json', import.meta.url)); const { chromium } = require('playwright');
const base = 'http://127.0.0.1:8087'; const directory = new URL('../docs/progress/P5/', import.meta.url); const screenshots = new URL('screenshots/', directory); await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] }); const evidence = []; const network = [];
try {
  for (const [name, width, height] of [['narrow', 320, 720], ['mobile', 390, 844], ['wide-mobile', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }); const page = await context.newPage(); const requests = []; const errors = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() })); page.on('pageerror', error => errors.push(error.message));
    await page.clock.install({ time: new Date('2026-12-25T04:30:00Z') });
    const capture = async surface => {
      await page.evaluate(() => document.fonts.ready);
      const dialogControls = await page.evaluate(memoryReview => {
        const dialog = document.querySelector('[role="dialog"]'); if (!dialog) return null;
        const heading = dialog.querySelector('h2'); const headingBox = heading?.getBoundingClientRect(); const initialHeadingFocused = document.activeElement === heading; const initialHeadingVisible = Boolean(headingBox && headingBox.top >= 0 && headingBox.bottom <= innerHeight);
        const buttons = [...dialog.querySelectorAll('button:not(:disabled)')]; const reachable = buttons.every(button => { document.activeElement?.blur(); button.focus(); const box = button.getBoundingClientRect(); return box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth; });
        document.activeElement?.blur(); const panels = [dialog, ...dialog.querySelectorAll('*')].filter(element => element.scrollHeight > element.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(element).overflowY)); panels.forEach(element => { element.scrollTop = 0; });
        if (memoryReview) heading?.focus({ preventScroll: true });
        return { buttons: buttons.length, reachableWithFocusAndScroll: reachable, scrollablePanels: panels.length, ...(memoryReview ? { initialHeadingFocused, initialHeadingVisible, headingFocusRestoredForCapture: document.activeElement === heading } : {}) };
      }, surface === 'memory-review');
      if (surface === 'memory-review') assert.ok(dialogControls?.initialHeadingFocused && dialogControls.initialHeadingVisible && dialogControls.headingFocusRestoredForCapture, `Initial memory heading focus is not visible at ${name}`);
      if (dialogControls) assert.ok(dialogControls.reachableWithFocusAndScroll, `Unreachable dialog controls at ${name}/${surface}`);
      await page.evaluate(() => document.fonts.ready); await page.evaluate(() => window.scrollTo(0, 0)); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${name}/${surface}`);
      const filename = `${name}-${surface}.png`; await page.screenshot({ path: fileURLToPath(new URL(filename, screenshots)), fullPage: true }); evidence.push({ viewport: { width, height }, surface, screenshot: `screenshots/${filename}`, horizontalOverflow: false, ...(dialogControls ? { dialogControls } : {}) });
    };
    const first = await saveInput(page, base, 'first'); await review(page, base, first.entryId); assert.equal((await generateReviewed(page)).status, 200);
    const memory = await openMemory(page); await capture('memory-review'); const posts = requests.filter(item => item.method === 'POST').length; await confirmMemory(page, memory); assert.equal(requests.filter(item => item.method === 'POST').length, posts); await assertMemory(page, 1);
    const rejected = await saveInput(page, base, 'rejected'); await review(page, base, rejected.entryId); assert.equal((await generateReviewed(page)).status, 200); await assertMemory(page, 1);
    const third = await saveInput(page, base, 'continuation'); await page.reload(); await review(page, base, third.entryId);
    const outgoing = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent()); assert.equal(outgoing.context.alias, 'The Architect'); assert.ok(JSON.stringify(outgoing.context).includes('Blue Door')); assert.ok(!/red tower/iu.test(JSON.stringify(outgoing.context))); await capture('approved-context');
    assert.equal((await generateReviewed(page)).status, 200); await confirmMemory(page, await openMemory(page)); await assertMemory(page, 2);
    await page.goto(`${base}/book`); await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor(); await capture('accepted-book');
    await page.goto(`${base}/diary?entry=${first.entryId}`); await page.getByRole('button', { name: 'Edit', exact: true }).click(); await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A corrected fictional first memory.'); await page.getByRole('button', { name: 'Save changes', exact: true }).click(); const impact = page.getByRole('dialog'); await impact.waitFor(); await capture('correction-impact'); await impact.getByRole('button', { name: 'Cancel', exact: true }).click(); await assertMemory(page, 2);
    await review(page, base, rejected.entryId); await page.getByRole('radio', { name: 'Hindi', exact: true }).check(); assert.equal((await generateReviewed(page)).status, 200); await page.locator('.story-prose[lang="hi"]').waitFor(); await capture('hindi-preview');
    assert.deepEqual(errors, []); assert.ok(requests.every(item => new URL(item.url).origin === base)); const writes = requests.filter(item => item.method === 'POST'); assert.equal(writes.length, 4); assert.ok(writes.every(item => new URL(item.url).pathname === '/api/v1/stories')); const final = await rows(page); assert.equal(final.chapters.length, 2); assert.equal(final.entries.filter(item => item.originalText !== null).length, 3);
    network.push({ viewport: name, fixtureStoryPosts: 4, acceptancePosts: 0, audioRequests: 0, paidRequests: 0, externalRequests: 0, chapters: 2, originals: 3, rejectedTowerInMemory: false }); await context.close();
  }
} finally { await browser.close(); }
await writeFile(new URL('browser-capture.json', directory), JSON.stringify({ browser: 'Playwright Chromium', browserVersion: browser.version(), application: 'packaged Spring Boot JAR', artifactSha256: createHash('sha256').update(await readFile(new URL('../server/build/libs/twisted-diary.jar', import.meta.url))).digest('hex'), mode: 'mock', data: 'fictional isolated browser contexts', actualMicrophone: false, audiblePlayback: false, evidence, network }, null, 2) + '\n');
console.log(`Captured and checked ${evidence.length} fictional P5 layouts.`);
