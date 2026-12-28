import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18257';
const target = new URL(base);
assert.ok(['127.0.0.1', 'localhost'].includes(target.hostname) && target.port === '18257' && target.protocol === 'http:' && target.origin === base);
const capabilities = await fetch(`${base}/api/v1/capabilities`).then(response => response.json());
assert.equal(capabilities.serverProfile, 'mock'); assert.equal(capabilities.mode, 'mock');
assert.equal(capabilities.story.provider, 'fixture'); assert.equal(capabilities.narration.paidAvailable, false);
const verifyOnly = process.argv.includes('--verify-only');
const directory = path.join(root, 'docs/progress/P8');
const runtime = path.join(root, 'runtime/p8-demo');
if (!verifyOnly) {
  const existing = await lstat(path.join(runtime, 'Days-Retold-P8-rehearsal.webm')).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  assert.equal(existing, null, 'The recording destination already exists; preserve the existing owner artifact.');
}
await mkdir(path.join(directory, 'screenshots'), { recursive: true });
await mkdir(path.join(runtime, 'raw'), { recursive: true });
const release = JSON.parse(await readFile(path.join(directory, 'release-manifest.json'), 'utf8'));
const artifactPath = release.artifactPath ?? 'server/build/libs/twisted-diary.jar';
assert.ok(['server/build/libs/twisted-diary.jar', 'runtime/p8-demo/twisted-diary.jar'].includes(artifactPath));
assert.ok(!(await lstat(path.join(root, artifactPath))).isSymbolicLink());
const jar = await readFile(path.join(root, artifactPath));
const artifactSha256 = createHash('sha256').update(jar).digest('hex');
assert.equal(artifactSha256, release.artifactSha256);
const fixture = JSON.parse(await readFile(path.join(root, 'fixtures/book-sequence.json'), 'utf8'));
const sample = JSON.parse(await readFile(path.join(root, 'fixtures/public-sample.json'), 'utf8'));
const writes = [], preparationWrites = [], unexpected = [], external = [], errors = [], playback = [], stages = [];
let browser, context, page, video, preparationVideo, failure = null, stage = 'startup', started;
let recordingStage = false, unrelatedEntryPreserved = false, sampleBookPreserved = false;
let originalsPreserved = false, finalChapterCount = 0, acceptanceClicks = 0;

async function rows(current) {
  return current.evaluate(() => new Promise((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, tx = db.transaction(['diaries', 'entries', 'takes', 'chapters', 'audio'], 'readonly'), result = {};
      for (const name of ['diaries', 'entries', 'takes', 'chapters', 'audio']) {
        const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; };
      }
      tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function at(seconds) {
  if (!verifyOnly) await new Promise(resolve => setTimeout(resolve, Math.max(0, seconds * 1000 - (performance.now() - started))));
}
async function capture(name) {
  await page.screenshot({ path: path.join(directory, 'screenshots', `${name}.png`), fullPage: false });
  stages.push({ name, elapsedSeconds: Math.round((performance.now() - started) / 10) / 100 });
}
async function generate(style) {
  const responsePromise = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/stories' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  const response = await responsePromise;
  assert.equal(response.status(), 200); assert.equal(response.headers()['x-provider'], 'fixture');
  await page.locator('.story-prose').waitFor();
  assert.equal(writes.at(-1).style, style);
}
async function voice(name) {
  await page.getByRole('button', { name: /Narrator/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose a narrator', exact: true });
  await dialog.getByRole('radio', { name: new RegExp(name) }).check();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
}
async function play(arm, voiceId, delivery) {
  const begin = performance.now();
  await page.getByRole('button', { name: /^(Listen|Replay)$/ }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
  await page.waitForFunction(() => window.p8Players.some(player => player.currentTime > 0 && !player.paused && !player.ended));
  const loadToPlayingMs = Math.round(performance.now() - begin);
  await page.getByRole('button', { name: 'Replay', exact: true }).waitFor();
  assert.equal(await page.locator('.story-prose').innerText(), sample.chapters[0].scene);
  playback.push({ arm, voiceId, delivery, provider: 'fixture', model: 'macos-system-speech',
    textUnchanged: true, playbackTimeAdvanced: true, wholePassageCompleted: true,
    browserLoadToPlayingMs: loadToPlayingMs, providerColdLatencyMs: null });
}

try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce',
    ...(verifyOnly ? {} : { recordVideo: { dir: path.join(runtime, 'raw'), size: { width: 1280, height: 900 } } }) });
  await context.addInitScript(() => {
    const NativeAudio = window.Audio; window.p8Players = [];
    window.Audio = function(src) { const player = new NativeAudio(src); window.p8Players.push(player); return player; };
    window.Audio.prototype = NativeAudio.prototype;
  });
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    if (url.origin !== base) { external.push(url.origin); return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (request.method() !== 'POST' || url.pathname !== '/api/v1/stories'
          || (recordingStage ? writes.length >= 2 : preparationWrites.length >= 1)) {
        unexpected.push(`${request.method()} ${url.pathname}`); return route.abort();
      }
      const data = request.postDataJSON();
      if (!recordingStage) {
        assert.equal(data.excerpt, fixture.inputs.first); assert.equal(data.language, 'en-IN');
        assert.equal(data.style, 'fantasy');
        preparationWrites.push({ style: data.style, provider: 'fixture', excerptMatched: true });
        return route.continue();
      }
      assert.equal(data.excerpt, fixture.inputs.continuation); assert.equal(data.language, 'en-IN');
      assert.equal(data.style, writes.length ? 'comedy' : 'fantasy');
      if (data.style === 'fantasy') {
        assert.equal(data.context.alias, 'The Architect');
        assert.ok(data.context.facts.some(fact => fact.name === 'Blue Door'));
        assert.ok(!JSON.stringify(data.context).includes('Red Tower'));
      } else assert.equal(data.context, undefined);
      writes.push({ style: data.style, mode: request.headers()['x-expected-mode'], provider: 'fixture', excerptMatched: true });
    }
    return route.continue();
  });
  context.on('page', current => current.on('pageerror', error => errors.push(error.name)));
  stage = 'fictional preparation';
  const preparation = await context.newPage();
  await preparation.goto(`${base}/today`);
  await preparation.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await preparation.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional packaging sentinel: keep this original separate.');
  await preparation.getByRole('button', { name: 'Save entry', exact: true }).click();
  await preparation.getByText('Entry saved', { exact: true }).waitFor();
  const sentinelRows = await rows(preparation);
  const sentinel = sentinelRows.entries.find(row => row.originalText === 'Fictional packaging sentinel: keep this original separate.');
  await preparation.getByRole('button', { name: 'New entry', exact: true }).click();
  await preparation.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(fixture.inputs.first);
  await preparation.getByRole('button', { name: 'Save entry', exact: true }).click();
  await preparation.getByText('Entry saved', { exact: true }).waitFor();
  await preparation.getByRole('link', { name: 'Twist this', exact: true }).click();
  await preparation.getByRole('textbox', { name: 'Words to retell', exact: true }).waitFor();
  await preparation.locator('#review-language').selectOption('en-IN');
  await preparation.getByRole('button', { name: 'Create story', exact: true }).click();
  await preparation.locator('.story-prose').waitFor();
  assert.equal(await preparation.locator('.story-prose').innerText(), fixture.responses.first.scene);
  await preparation.getByRole('button', { name: 'Add to my book', exact: true }).click();
  const preparationMemory = preparation.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await preparationMemory.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await preparationMemory.waitFor({ state: 'hidden' });
  await preparation.goto(`${base}/sample?chapter=1`);
  await preparation.getByRole('heading', { name: 'The Door Chosen', exact: true }).waitFor();
  const before = await rows(preparation), sampleDiary = before.diaries.find(row => row.purpose === 'sample');
  const personalDiary = before.diaries.find(row => row.purpose === 'personal');
  assert.equal(before.chapters.filter(row => row.diaryId === sampleDiary.diaryId).length, 2);
  assert.equal(before.chapters.filter(row => row.diaryId === personalDiary.diaryId).length, 1);
  preparationVideo = preparation.video(); await preparation.close();
  recordingStage = true;
  started = performance.now(); page = await context.newPage(); video = page.video();
  stage = 'sample opening';
  await page.goto(`${base}/sample?chapter=1`);
  await page.getByRole('heading', { name: 'The Door Chosen', exact: true }).waitFor();
  assert.equal(await page.locator('.story-prose').innerText(), sample.chapters[0].scene);
  await capture('01-saved-sample'); await at(6);
  await page.goto(`${base}/book`);
  await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor();
  await capture('02-established-book'); await at(12);
  stage = 'new fictional memory';
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  const newEntry = page.getByRole('button', { name: 'New entry', exact: true });
  await input.or(newEntry).waitFor();
  if (await newEntry.isVisible()) await newEntry.click();
  await input.fill(fixture.inputs.continuation); await at(19);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor(); await capture('03-saved-original');
  const saved = await rows(page), entry = saved.entries.find(row => row.diaryId === personalDiary.diaryId && row.originalText === fixture.inputs.continuation);
  assert.ok(entry); await at(23);
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).waitFor();
  await page.locator('#review-language').selectOption('en-IN');
  await page.locator('summary').filter({ hasText: 'Sharing details' }).click();
  const outgoing = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent());
  assert.equal(outgoing.context.alias, 'The Architect'); assert.ok(outgoing.context.facts.some(row => row.name === 'Blue Door'));
  await capture('04-sharing-review'); await at(30);
  stage = 'fantasy callback'; await generate('fantasy');
  assert.equal(await page.locator('.story-prose').innerText(), fixture.responses.continuation.scene);
  const fantasyURL = page.url(); await capture('05-unaccepted-callback');
  assert.equal((await rows(page)).chapters.filter(row => row.diaryId === personalDiary.diaryId).length, 1);
  await at(50);
  stage = 'saved local comparison';
  await page.goto(`${base}/sample?chapter=1`);
  await page.getByRole('heading', { name: 'The Door Chosen', exact: true }).waitFor();
  await voice('Samantha'); await page.getByRole('radio', { name: 'Plain', exact: true }).check();
  await play('A', 'local-samantha-en', 'plain');
  await page.getByRole('radio', { name: 'Directed', exact: true }).check(); await play('B', 'local-samantha-en', 'directed');
  await voice('Daniel'); await play('C', 'local-daniel-en', 'directed');
  await capture('06-recorded-local-voices'); await at(65);
  stage = 'voluntary comedy';
  await page.goto(fantasyURL); await page.getByRole('link', { name: 'Try dry comedy', exact: true }).click();
  await page.getByRole('textbox', { name: 'Words to retell', exact: true }).waitFor();
  await generate('comedy'); assert.equal(await page.getByRole('button', { name: 'Add to my book', exact: true }).count(), 0);
  await capture('07-standalone-comedy'); await at(75);
  await page.goto(fantasyURL); await page.locator('.story-prose').waitFor(); await at(80);
  stage = 'one local chapter acceptance';
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click();
  const memory = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).waitFor(); await capture('08-memory-review');
  await at(82);
  await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).scrollIntoViewIfNeeded();
  await at(84);
  acceptanceClicks++; await memory.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await memory.waitFor({ state: 'hidden' });
  await page.getByRole('link', { name: 'My Book', exact: true }).click();
  await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor(); await capture('09-two-chapters');
  await page.reload(); await page.getByRole('heading', { name: 'The City of Doors', exact: true }).waitFor();
  const after = await rows(page);
  finalChapterCount = after.chapters.filter(row => row.diaryId === personalDiary.diaryId).length; assert.equal(finalChapterCount, 2);
  originalsPreserved = before.entries.every(row => after.entries.some(next => next.diaryId === row.diaryId && next.entryId === row.entryId && next.originalText === row.originalText));
  assert.ok(originalsPreserved);
  unrelatedEntryPreserved = JSON.stringify(after.entries.find(row => row.entryId === sentinel.entryId)) === JSON.stringify(sentinel);
  sampleBookPreserved = JSON.stringify(after.chapters.filter(row => row.diaryId === sampleDiary.diaryId)) === JSON.stringify(before.chapters.filter(row => row.diaryId === sampleDiary.diaryId));
  assert.ok(unrelatedEntryPreserved); assert.ok(sampleBookPreserved);
  await at(86);
  await page.goto(`${base}/diary?entry=${entry.entryId}`);
  await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
  assert.ok((await page.getByRole('article', { name: 'Saved original', exact: true }).innerText()).includes(fixture.inputs.continuation));
  await capture('10-original-preserved'); await at(90);
  assert.equal(writes.length, 2); assert.equal(acceptanceClicks, 1);
  assert.deepEqual(unexpected, []); assert.deepEqual(external, []); assert.deepEqual(errors, []);
} catch (error) {
  failure = { stage, name: error instanceof Error ? error.name : 'UNKNOWN', message: error instanceof Error ? error.message.slice(0, 1600) : 'Rehearsal failed' };
  if (page) await page.screenshot({ path: path.join(directory, 'screenshots', 'rehearsal-failure.png') }).catch(() => {});
} finally {
  if (context) await context.close();
  if (browser) await browser.close();
}

let videoProof = {};
if (!verifyOnly && !failure) {
  const destination = path.join(runtime, 'Days-Retold-P8-rehearsal.webm');
  await rename(await video.path(), destination);
  if (preparationVideo) await unlink(await preparationVideo.path());
  const browsers = process.env.PLAYWRIGHT_BROWSERS_PATH ?? path.join(root, 'web/.browsers');
  const ffmpegFolder = (await readdir(browsers)).filter(name => name.startsWith('ffmpeg-')).sort().at(-1);
  const executable = process.platform === 'darwin' ? 'ffmpeg-mac' : process.platform === 'win32' ? 'ffmpeg-win64.exe' : 'ffmpeg-linux';
  const info = spawnSync(path.join(browsers, ffmpegFolder, executable), ['-hide_banner', '-i', destination], { encoding: 'utf8' });
  const details = info.stdout + info.stderr, time = details.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  assert.ok(time, 'Recorded WebM metadata unavailable.');
  const durationSeconds = Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3]);
  assert.ok(durationSeconds >= 89 && durationSeconds <= 91); assert.ok(details.includes('1280x900')); assert.ok(!details.includes('Audio:'));
  videoProof = { videoFile: 'runtime/p8-demo/Days-Retold-P8-rehearsal.webm', videoSha256: createHash('sha256').update(await readFile(destination)).digest('hex'),
    durationSeconds, width: 1280, height: 900, codec: 'vp9', hasAudio: false,
    audioDisclosure: 'Silent UI recording. Approved recorded local A/B/C WAV files are supplied separately.' };
}
const report = { pass: failure === null, failure, verificationOnly: verifyOnly, fictionalOnly: true, artifactSha256,
  serverProfile: 'mock', paidProviderRequests: 0, fixtureStoryRequests: writes.length, requests: writes,
  unexpectedWrites: unexpected, externalRequests: external, browserErrors: errors,
  initialChapterCount: 1, finalChapterCount, acceptanceClicks, originalsPreserved, unrelatedEntryPreserved, sampleBookPreserved,
  preparationFixtureStoryRequests: preparationWrites.length,
  physicalMicrophoneUsed: false, transcriptionClaim: 'NONE; fictional text was typed',
  liveProviderClaim: 'NONE; mock scenes and recorded local voices only',
  playback, stages, ...videoProof };
const filename = verifyOnly ? 'rehearsal-smoke.json' : 'rehearsal-verification.json';
await writeFile(path.join(directory, filename), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ pass: report.pass, failure, verificationOnly: verifyOnly, fixtureStoryRequests: writes.length,
  finalChapterCount, acceptanceClicks, originalsPreserved, unrelatedEntryPreserved, sampleBookPreserved, ...videoProof, paidProviderRequests: 0 }, null, 2));
if (failure) process.exitCode = 1;
