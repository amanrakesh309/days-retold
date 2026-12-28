import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '../web/node_modules/playwright/index.mjs';

// Release verification only: the real, keyless restricted app, never a paid session.
const root = fileURLToPath(new URL('../', import.meta.url));
const base = process.env.P9_RESTRICTED_BASE_URL ?? 'http://127.0.0.1:18358';
assert.equal(base, 'http://127.0.0.1:18358');
const caps = await fetch(`${base}/api/v1/capabilities`).then(response => response.json());
assert.equal(caps.serverProfile, 'sarvam'); assert.equal(caps.mode, 'restricted');
assert.equal(caps.access.authenticated, false); assert.equal(caps.access.operatorLoginAvailable, false);
assert.deepEqual(caps.allowedOperations, []); assert.equal(caps.narration.paidAvailable, false);
assert.deepEqual(caps.narration.voices, []);
const release = JSON.parse(await readFile(path.join(root, 'docs/progress/P8/release-manifest.json'), 'utf8'));
const jar = await readFile(path.join(root, 'runtime/p8-demo/twisted-diary.jar'));
const artifactSha256 = createHash('sha256').update(jar).digest('hex');
assert.equal(artifactSha256, release.artifactSha256);
const sample = JSON.parse(await readFile(path.join(root, 'fixtures/public-sample.json'), 'utf8'));
const directory = path.join(root, 'docs/progress/P9');
await mkdir(path.join(directory, 'screenshots'), { recursive: true });
const traffic = { writes: [], externalRequests: [], audioAssetGets: 0, browserErrors: [] };
const playback = [], screenshots = [];
let browser, context, page, browserVersion, failure = null;
let personalOriginalPreserved = false, sampleChaptersPreserved = false, offlineReplayAssetGets = null;

async function rows() {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, tx = db.transaction(['diaries', 'entries', 'chapters', 'audio'], 'readonly'), result = {};
      for (const name of ['diaries', 'entries', 'chapters', 'audio']) {
        const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; };
      }
      tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function capture(name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  assert.ok(await page.locator('.skip-link').evaluate(element => element.getBoundingClientRect().bottom <= 0));
  const layout = await page.evaluate(() => ({ width: innerWidth, height: innerHeight,
    scrollWidth: document.documentElement.scrollWidth, devicePixelRatio, scrollY }));
  assert.ok(layout.scrollWidth <= layout.width, `${name}: horizontal overflow`);
  const file = `screenshots/${name}.png`;
  await page.screenshot({ path: path.join(directory, file), fullPage: true });
  screenshots.push({ file, ...layout, fictionalOnly: true });
}
async function chooseVoice(name) {
  const opener = page.getByRole('button', { name: /Narrator/ }); await opener.click();
  const sheet = page.getByRole('dialog', { name: 'Choose a narrator', exact: true });
  await sheet.getByRole('radio', { name: new RegExp(name) }).check();
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  assert.ok(await opener.evaluate(element => element === document.activeElement));
}
async function play(arm, voiceId, language, text) {
  const before = performance.now();
  await page.getByRole('button', { name: /^(Listen|Replay)$/ }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
  await page.waitForFunction(() => window.p9Players.some(player => player.currentTime > 0 && !player.paused && !player.ended));
  const browserLoadToPlayingMs = Math.round(performance.now() - before);
  await page.getByRole('button', { name: 'Replay', exact: true }).waitFor();
  assert.equal(await page.locator('.story-prose').innerText(), text);
  playback.push({ arm, voiceId, language, model: 'macos-system-speech', provider: 'fixture',
    wholePassageCompleted: true, browserLoadToPlayingMs, providerColdLatencyMs: null, audibleQualityClaim: false });
}

try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
  browserVersion = browser.version();
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    const NativeAudio = window.Audio; window.p9Players = [];
    window.Audio = function(src) { const player = new NativeAudio(src); window.p9Players.push(player); return player; };
    window.Audio.prototype = NativeAudio.prototype;
  });
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { traffic.externalRequests.push(url.origin); return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) { traffic.writes.push(`${request.method()} ${url.pathname}`); return route.abort(); }
    if (url.pathname.endsWith('.wav')) traffic.audioAssetGets++;
    return route.continue();
  });
  page = await context.newPage(); page.on('pageerror', error => traffic.browserErrors.push(error.message));
  await page.goto(`${base}/sample?chapter=1`);
  await page.getByRole('heading', { name: sample.chapters[0].title, exact: true }).waitFor();
  await page.getByRole('radio', { name: 'Plain', exact: true }).check();
  await play('A saved plain', 'local-samantha-en', 'en-IN', sample.chapters[0].scene);
  await page.getByRole('radio', { name: 'Directed', exact: true }).check();
  await play('B saved directed', 'local-samantha-en', 'en-IN', sample.chapters[0].scene);
  await chooseVoice('Daniel');
  await play('C saved directed', 'local-daniel-en', 'en-IN', sample.chapters[0].scene);
  await capture('restricted-saved-english');
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await page.getByRole('heading', { name: sample.chapters[0].hindiTitle, exact: true }).waitFor();
  await play('saved Hindi', 'local-lekha-hi', 'hi-IN', sample.chapters[0].hindi);
  await capture('restricted-saved-hindi');
  await page.getByRole('button', { name: 'Show original story', exact: true }).click();
  await chooseVoice('Samantha'); await page.getByRole('radio', { name: 'Plain', exact: true }).check();
  await page.reload(); await page.getByRole('button', { name: 'Replay', exact: true }).waitFor();
  const beforeOffline = traffic.audioAssetGets;
  await context.setOffline(true);
  try {
    await play('cached offline after reload', 'local-samantha-en', 'en-IN', sample.chapters[0].scene);
    offlineReplayAssetGets = traffic.audioAssetGets - beforeOffline; assert.equal(offlineReplayAssetGets, 0);
  } finally { await context.setOffline(false); }
  const saved = await rows();
  assert.ok(saved.audio.length >= 4);
  assert.ok(saved.audio.every(clip => clip.provider === 'fixture' && clip.model === 'macos-system-speech'));
  for (const width of [320, 390, 430, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    await page.goto(`${base}/sample?chapter=2`);
    await page.getByRole('heading', { name: sample.chapters[1].title, exact: true }).waitFor();
    await capture(`restricted-${width}-english`);
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    await page.getByRole('heading', { name: sample.chapters[1].hindiTitle, exact: true }).waitFor();
    await capture(`restricted-${width}-hindi`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/today`);
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  const original = 'Fictional P9 note: the proposal was not sent.';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Entry saved' }).waitFor();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
  await page.reload(); await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
  assert.ok((await page.getByRole('article', { name: 'Saved original', exact: true }).innerText()).includes(original));
  const after = await rows(), personal = after.diaries.find(diary => diary.purpose === 'personal');
  assert.equal(personal.profile, 'sarvam');
  personalOriginalPreserved = after.entries.filter(entry => entry.diaryId === personal.diaryId).some(entry => entry.originalText === original);
  sampleChaptersPreserved = after.chapters.length === 2 && after.chapters.every(chapter => chapter.diaryId !== personal.diaryId);
  assert.ok(personalOriginalPreserved && sampleChaptersPreserved);
  await capture('restricted-local-original');
  assert.deepEqual(traffic.writes, []); assert.deepEqual(traffic.externalRequests, []); assert.deepEqual(traffic.browserErrors, []);
} catch (error) {
  failure = { name: error.name, message: error.message.slice(0, 1400) };
} finally {
  if (context) await context.close(); if (browser) await browser.close();
}
const report = { pass: failure === null, failure, artifactSha256, browserVersion,
  serverProfile: 'sarvam', effectiveMode: 'restricted', authenticated: false, realKeysUsed: false,
  physicalDevices: false, independentListeningClaim: false, paidProviderRequests: 0,
  freshTranscriptionOrTranslationClaim: false, privateBrowserProfilesUsed: false,
  personalOriginalPreserved, sampleChaptersPreserved, offlineReplayAssetGets, playback, screenshots, traffic };
await writeFile(path.join(directory, 'signed-out-browser.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ pass: report.pass, failure, browserVersion, playbackChecks: playback.length,
  screenshots: screenshots.length, personalOriginalPreserved, sampleChaptersPreserved,
  offlineReplayAssetGets, processingPosts: traffic.writes.length, externalRequests: traffic.externalRequests.length,
  paidProviderRequests: 0 }, null, 2));
if (failure) process.exitCode = 1;
