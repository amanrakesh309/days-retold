// Read-only Chromium inspection of a fictional local reading artifact; no model calls.
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const [reportPath, htmlPath, outputPath, comparisonPath] = process.argv.slice(2);
assert(reportPath && htmlPath && outputPath, 'Pass the fictional report, rendered HTML and evidence directory.');
const report = JSON.parse(await readFile(resolve(reportPath), 'utf8'));
assert.equal(report.fictionalOnly, true);
const reports = [report];
if (comparisonPath) reports.push(JSON.parse(await readFile(resolve(comparisonPath), 'utf8')));
for (const item of reports) {
  assert.equal(item.fictionalOnly, true);
  assert(item.chapters.length > 0 && item.chapters.length <= 10);
  if (item.chapters.length < 10) assert.equal(item.allTenInputsAttempted, true);
}
const sceneCount = reports.reduce((total, item) => total + item.chapters.length, 0);
const displayedDays = comparisonPath ? 10 : report.chapters.length + (report.rejectedEntries?.length ?? 0);
const output = resolve(outputPath);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
const checks = [];
let networkRequests = 0;
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.route('**/*', route => {
    if (!route.request().url().startsWith('file:')) { networkRequests++; return route.abort(); }
    return route.continue();
  });
  await page.goto(pathToFileURL(resolve(htmlPath)).href);
  for (const width of [320, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.locator('article').count(), displayedDays);
    for (const item of reports) for (const chapter of item.chapters) {
      const model = comparisonPath ? `[data-model="${item.model}"]` : '';
      assert.equal(await page.locator(`#chapter-${chapter.number} .story${model} p`).textContent(), chapter.response.scene);
      assert.equal(await page.locator(`#chapter-${chapter.number} .diary p`).textContent(), chapter.request.excerpt);
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(output, `reading-start-${width}.png`) });
    await page.locator('nav a').last().click();
    await page.screenshot({ path: join(output, `reading-ending-${width}.png`) });
    checks.push({ width, exactScenes: sceneCount, displayedDays, noHorizontalOverflow: true });
  }
  assert.equal(await page.locator('.rejected').count(), reports.reduce((total, item) => total + (item.rejectedEntries?.length ?? 0), 0));
  if (comparisonPath) {
    await page.getByLabel('Muse only', { exact: true }).check();
    assert.equal(await page.locator('.version--sarvam').first().isVisible(), false);
    await page.getByLabel('Sarvam only', { exact: true }).check();
    assert.equal(await page.locator('.version--muse').first().isVisible(), false);
    await page.getByLabel('Both models', { exact: true }).check();
  }
  assert.equal(networkRequests, 0);
  await writeFile(join(output, 'reading-inspection.json'), JSON.stringify({
    method: 'Chromium on self-contained local HTML', report: reportPath, comparison: comparisonPath,
    checks, networkRequests, providerRequests: 0, independentHumanQualityReview: false,
  }, null, 2) + '\n');
  console.log(JSON.stringify({ widths: checks.length, exactScenes: sceneCount, displayedDays, networkRequests }));
} finally { await browser.close(); }
