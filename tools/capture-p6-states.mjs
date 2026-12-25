import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const root = new URL('../', import.meta.url), base = 'http://127.0.0.1:8087';
const directory = new URL('docs/progress/P6/', root);
const sample = JSON.parse(await readFile(new URL('fixtures/public-sample.json', root), 'utf8'));
const manifest = JSON.parse(await readFile(new URL('fixtures/approved-audio-manifest.json', root), 'utf8'));
const clip = manifest.clips.find(row => row.fixtureId === 'knock-in-reply-fantasy' && row.voiceId === 'local-samantha-en' && row.delivery === 'plain');
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
const states = [];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const page = await context.newPage(); let external = 0, simulatedStoryPosts = 0, simulatedNarrationPosts = 0;
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin !== base) { external++; return route.abort(); }
    return route.continue();
  });
  await page.route('**/api/v1/capabilities', async route => {
    const response = await route.fetch(), caps = await response.json();
    await route.fulfill({ response, json: { ...caps, allowedOperations: [...caps.allowedOperations, 'narrations'], narration: { ...caps.narration,
      provider: 'fixture', model: 'macos-system-speech', fixtureAvailable: true, directionEnabled: false, codec: 'wav',
      voices: [{ id: clip.voiceId, label: clip.voiceLabel, language: 'en-IN' }], defaults: { fantasy: clip.voiceId, comedy: clip.voiceId } } } });
  });
  await page.route('**/api/v1/stories', async route => {
    simulatedStoryPosts++;
    await route.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] },
      json: { title: 'A Sample Warning', scene: sample.chapters[1].scene, cues: [], proposal: { bookTitle: sample.bookTitle, alias: sample.alias, detail: null, recap: sample.chapters[1].recap, thread: null } } });
  });
  await page.route('**/api/v1/narrations', async route => {
    simulatedNarrationPosts++;
    await route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/wav', 'X-Provider': 'fixture', 'X-Model': 'macos-system-speech',
      'X-Operation-Id': route.request().headers()['idempotency-key'], 'X-TTS-Warning': 'incomplete-quality-checks' }, body: await readFile(new URL(clip.localPath, root)) });
  });
  await page.goto(`${base}/today`); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('A fictional scene for the warning-state rehearsal.');
  await page.getByText('Draft saved', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click(); await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await page.getByRole('button', { name: 'Listen', exact: true }).click(); await page.getByText('Audio quality checks were incomplete.', { exact: true }).waitFor();
  await page.locator('.reading-audio').scrollIntoViewIfNeeded();
  const file = 'screenshots/mobile-warning.png'; await page.screenshot({ path: fileURLToPath(new URL(file, directory)) });
  assert.equal(simulatedStoryPosts, 1); assert.equal(simulatedNarrationPosts, 1); assert.equal(external, 0);
  states.push({ file, state: 'warning', simulated: 'browser-intercepted fictional capabilities, story and narration responses; approved exact local WAV; safe warning header',
    forwardedProcessingPosts: 0, simulatedStoryPosts, simulatedNarrationPosts, paidRequests: 0 });
  await context.close();

  const fallback = await browser.newContext({ viewport: { width: 320, height: 900 } }), reader = await fallback.newPage();
  await reader.route('**/*blue-door*.svg', route => route.abort()); await reader.goto(`${base}/sample`);
  await reader.locator('.reader-illustration--fallback').waitFor(); await reader.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
  assert.ok(await reader.getByRole('link', { name: 'Back to diary', exact: true }).isVisible());
  assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await reader.evaluate(() => window.scrollTo(0, 0));
  const fallbackFile = 'screenshots/narrow-artwork-unavailable.png'; await reader.screenshot({ path: fileURLToPath(new URL(fallbackFile, directory)), fullPage: true });
  states.push({ file: fallbackFile, state: 'artwork unavailable', simulated: 'bundled SVG request aborted', storyReadable: true, controlsReachable: true });
  await fallback.close();
} finally { await browser.close(); }
const artifactSha256 = createHash('sha256').update(await readFile(new URL('server/build/libs/twisted-diary.jar', root))).digest('hex');
await writeFile(new URL('additional-reader-states.json', directory), JSON.stringify({ artifactSha256, states, privateDataInspected: false, sarvamCredits: 0 }, null, 2) + '\n');
console.log(JSON.stringify({ capturedStates: states.length, realProviderPosts: 0, sarvamCredits: 0 }));
