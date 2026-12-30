import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import fixture from '../../fixtures/ten-day-book.json' with { type: 'json' };
import sample from '../../fixtures/public-sample.json' with { type: 'json' };
import type { Chapter, Entry } from '../src/storage/models';
import { sceneEnding } from '../src/domain/story/context';
import type { StoryRequest } from '../../contracts/api';

const evidence = process.env.BETA_CONTINUITY_EVIDENCE_DIR;
async function rows(page: Page) {
  return page.evaluate(() => new Promise<{ entries: Entry[]; chapters: Chapter[] }>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, tx = db.transaction(['entries', 'chapters'], 'readonly');
      const entries = tx.objectStore('entries').getAll(), chapters = tx.objectStore('chapters').getAll();
      tx.oncomplete = () => { db.close(); resolve({ entries: entries.result, chapters: chapters.result }); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}

test('ten dated originals produce ten explicitly confirmed fixture chapters with bounded, reviewed continuity', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  expect(new URL(baseURL!).hostname).toBe('127.0.0.1');
  const sent: StoryRequest[] = [];
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== baseURL) return route.abort();
    if (url.pathname === '/api/v1/stories' && request.method() === 'POST') {
      const body: StoryRequest = request.postDataJSON();
      const index = fixture.entries.findIndex(row => row.original === body.excerpt);
      expect(index).toBe(sent.length); sent.push(body);
      const row = fixture.entries[index];
      return route.fulfill({ status: 200, contentType: 'application/json', headers: {
        'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': request.headers()['idempotency-key'],
      }, body: JSON.stringify({ title: row.title, scene: row.scene, proposal: {
        bookTitle: index ? null : fixture.bookTitle, alias: index ? null : fixture.alias,
        detail: row.detail, recap: row.recap, thread: row.thread,
        resolvesPreviousThread: index === 9,
      } }) });
    }
    if (!['GET', 'HEAD'].includes(request.method())) return route.abort();
    return route.continue();
  });
  await page.clock.install({ time: new Date(`${fixture.entries[0].date}T04:30:00Z`) });
  const measurements: { chapter: number; requestBytes: number; facts: number; sourceDate: string }[] = [];
  for (const [index, row] of fixture.entries.entries()) {
    await page.clock.setSystemTime(new Date(`${row.date}T04:30:00Z`));
    await page.goto('/today?new=1');
    if (!index) {
      await page.getByRole('textbox', { name: 'World setting', exact: true }).fill(fixture.world);
      await page.getByRole('button', { name: 'Use my world', exact: true }).click();
    }
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(row.original);
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click();
    await page.getByText('Entry saved', { exact: true }).waitFor();
    const entry = (await rows(page)).entries.find(entry => entry.originalText === row.original)!;
    expect(entry.localDate).toBe(row.date);
    expect(sent).toHaveLength(index);
    await page.goto(`/diary?entry=${entry.entryId}&view=review&style=fantasy`);
    await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toBeVisible();
    const request: StoryRequest = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
    expect(request.style).toBe('fantasy');
    if (request.style !== 'fantasy') throw new Error('Expected fantasy.');
    expect(request.context.setting).toBe(fixture.world);
    expect(request.context.recap).toBe(index ? fixture.entries[index - 1].recap : undefined);
    expect(request.context.facts?.length ?? 0).toBeLessThanOrEqual(3);
    expect(request.context.recentChapters?.length ?? 0).toBe(Math.min(index, 3));
    if (index) {
      expect(request.context.alias).toBe(fixture.alias);
      expect(request.context.lastSceneEnding).toBe(sceneEnding(fixture.entries[index - 1].scene));
    }
    if (index === 9) {
      await page.locator('.continuity-review > summary').click();
      for (const width of [320, 390, 430, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.getByText('Recent accepted openings', { exact: true }).scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (evidence) { mkdirSync(evidence, { recursive: true }); await page.screenshot({ path: join(evidence, `continuity-review-${width}.png`), fullPage: true }); }
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await expect(page.locator('.story-prose')).toHaveText(row.scene);
    expect(sent.at(-1)).toEqual(request);
    expect((await rows(page)).chapters).toHaveLength(index);
    await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
    if (index === 9) {
      const resolution = dialog.getByRole('checkbox', { name: 'Resolve previous thread', exact: true });
      await expect(resolution).toBeChecked();
      await resolution.uncheck(); await expect(resolution).not.toBeChecked();
      await resolution.check();
      await dialog.getByText('Review complete memory', { exact: true }).click();
      await expect(dialog.getByText('Resolved threads', { exact: true })).toBeVisible();
      for (const width of [320, 390, 430, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await resolution.scrollIntoViewIfNeeded();
        await expect(resolution).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (evidence) await page.screenshot({ path: join(evidence, `resolution-review-${width}.png`), fullPage: true });
      }
    }
    if (row.replaceName) await dialog.getByRole('combobox', { name: 'Replace an approved detail', exact: true }).selectOption({ label: row.replaceName });
    await dialog.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/book\\?chapter=${index + 1}$`));
    await page.reload(); await expect(page.locator('.story-prose')).toHaveText(row.scene);
    const data = await rows(page);
    expect(data.chapters).toHaveLength(index + 1);
    expect(data.chapters.at(-1)!.entryId).toBe(entry.entryId);
    measurements.push({ chapter: index + 1, requestBytes: Buffer.byteLength(JSON.stringify(request)), facts: request.context.facts?.length ?? 0, sourceDate: entry.localDate });
    await page.getByRole('link', { name: 'View original diary entry', exact: true }).click();
    await expect(page.locator('.original-prose')).toHaveText(row.original);
    await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeFocused();
    await page.getByRole('link', { name: `Read chapter ${index + 1}`, exact: true }).click();
    await expect(page.locator('.story-prose')).toHaveText(row.scene);
  }
  const final = await rows(page);
  expect(final.entries.filter(entry => entry.originalText !== null)).toHaveLength(10);
  expect(final.chapters.at(-1)!.memory.thread).toBeNull();
  expect(final.chapters.at(-1)!.memory.resolvedThreads).toEqual([fixture.entries[8].thread]);
  expect(final.chapters.at(-1)!.memory.facts.map(fact => fact.name)).toEqual(['Blue Door', 'Lantern', 'Bell Tower']);
  // An extra unaccepted fictional entry verifies the NEXT review, not an eleventh story.
  await page.clock.setSystemTime(new Date('2026-12-26T04:30:00Z'));
  await page.goto('/today?new=1');
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A fictional page for reviewing remembered questions.');
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor();
  const followup = (await rows(page)).entries.find(entry => entry.originalText === 'A fictional page for reviewing remembered questions.')!;
  await page.goto(`/diary?entry=${followup.entryId}&view=review&style=fantasy`);
  await page.locator('.continuity-review > summary').click();
  await expect(page.getByText('Resolved threads', { exact: true })).toBeVisible();
  const withClosed: StoryRequest = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(withClosed).toMatchObject({ context: { resolvedThreads: [fixture.entries[8].thread] } });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByText('Resolved threads', { exact: true }).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (evidence) await page.screenshot({ path: join(evidence, 'resolved-thread-review-390.png'), fullPage: true });
  await expect(page.getByText('Last accepted scene ending', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Leave scene ending out', exact: true }).click();
  const withoutEnding = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(withoutEnding).not.toHaveProperty('context.lastSceneEnding');
  await page.getByRole('button', { name: 'Leave resolved threads out', exact: true }).click();
  const withoutClosed: StoryRequest = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent() ?? '{}');
  expect(withoutClosed).not.toHaveProperty('context.resolvedThreads');
  expect((await rows(page)).chapters.at(-1)!.memory.resolvedThreads).toEqual([fixture.entries[8].thread]);
  expect(sent).toHaveLength(10);
  await page.goto('/diary?date=2026-12-16');
  await expect(page.locator('.diary-day-empty').getByText('No saved entries on this date.', { exact: true })).toBeVisible();
  if (evidence) {
    mkdirSync(evidence, { recursive: true });
    writeFileSync(join(evidence, 'ten-day-flow.json'), JSON.stringify({ mode: 'authored fixtures', modelQualityVerified: false, providerRequests: 0, chapters: 10, additionalReviewOnlyEntries: 1, resolvedThreadOmissionVerified: true, measurements }, null, 2) + '\n');
  }
});

test.describe('public sample navigation', () => {
  test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: 'reduce' });
  test.beforeEach(async ({ page, baseURL }) => {
    await page.route('**/*', async route => {
      if (new URL(route.request().url()).origin !== baseURL || !['GET', 'HEAD'].includes(route.request().method())) {
        await route.abort(); throw new Error('Sample browsing must not process or send content.');
      }
      await route.continue();
    });
  });
  test('beta feedback and exact source links work across responsive layouts, Hindi and zoom', async ({ page }) => {
    test.setTimeout(90_000);
    for (const width of [320, 390, 430, 768, 1000, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/book?workspace=sample&chapter=2');
      await expect(page.getByRole('heading', { name: sample.chapters[1].title, exact: true })).toBeVisible();
      const source = page.getByRole('link', { name: 'View original diary entry', exact: true });
      await source.scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect((await source.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (evidence) { mkdirSync(evidence, { recursive: true }); await page.screenshot({ path: join(evidence, `chapter-source-${width}.png`), fullPage: true }); }
      const target = new URL((await source.getAttribute('href'))!, 'http://localhost');
      expect(target.searchParams.get('workspace')).toBe('sample');
      await source.click();
      await expect(page).toHaveURL(new RegExp(`entry=${target.searchParams.get('entry')}`));
      await expect(page.locator('.original-prose')).toHaveText(sample.chapters[1].original);
      await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeFocused();
      const feedback = page.getByRole('navigation', { name: 'Your diary', exact: true }).getByRole('link', { name: 'Share feedback Beta', exact: true });
      await feedback.scrollIntoViewIfNeeded();
      await feedback.focus(); await page.mouse.move(0, 0);
      expect((await feedback.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (evidence) await page.screenshot({ path: join(evidence, `beta-feedback-${width}.png`), fullPage: true });
      await feedback.click();
      await expect(page).toHaveURL('/feedback');
      await expect(page.getByRole('heading', { name: 'Help improve Days Retold.', exact: true })).toBeVisible();
    }
    await page.goto('/sample?chapter=2');
    await page.getByRole('link', { name: 'View original diary entry', exact: true }).click();
    await expect(page.locator('.original-prose')).toHaveText(sample.chapters[1].original);
    await page.getByRole('link', { name: /Read the prepared sample scene/ }).click();
    await expect(page.locator('.story-prose')).toHaveText(sample.chapters[1].scene);
    await page.getByLabel('Interface language', { exact: true }).selectOption('hi');
    const hindiSource = page.getByRole('link', { name: 'मूल डायरी प्रविष्टि देखें', exact: true });
    await expect(hindiSource).toBeVisible();
    await expect(page.getByRole('link', { name: 'अपनी राय दें बीटा', exact: true }).first()).toBeVisible();
    await page.setViewportSize({ width: 768, height: 900 });
    await page.evaluate(() => { document.body.style.zoom = '2'; });
    await hindiSource.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (evidence) await page.screenshot({ path: join(evidence, 'chapter-source-hindi-css-zoom.png'), fullPage: true });
  });
});
