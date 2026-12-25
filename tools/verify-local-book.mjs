import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixture, world, rows, saveInput, review, generateReviewed, openMemory, confirmMemory } from './p5-book-flow.mjs';

const require = createRequire(new URL('../web/package.json', import.meta.url)); const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../', import.meta.url)); const jar = fileURLToPath(new URL('../server/build/libs/twisted-diary.jar', import.meta.url));
const java = process.argv[2] ?? '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java'; const base = 'http://127.0.0.1:18088';
const directory = new URL('../docs/progress/P5/', import.meta.url); const requests = []; const chapterCounts = []; const outgoing = []; const external = [];
const artifactSha256 = createHash('sha256').update(await readFile(jar)).digest('hex'); let model; let application; let appExit; let browser; let log = ''; let failure = null; let modelCalls = 0; let beforeThird; let afterThird;
const quality = { firstProposesBlueDoor: false, firstProposesUsableIdentity: false, firstProposesMeaningfulRecap: false, continuationMentionsApprovedDoor: false, continuationOmitsRejectedTower: false };

try {
  const tags = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(5000) }).then(response => response.json());
  model = tags.models?.find(item => item.name === 'qwen3:8b'); assert.ok(model, 'The exact installed qwen3:8b model is required. No generation was attempted.');
  assert.equal(await fetch(`${base}/api/v1/health`).then(() => true, () => false), false, 'The isolated local-book port must be unused.');
  application = spawn('/usr/bin/env', ['SARVAM_API_KEY=p5-fictional-not-a-real-key', 'SARVAM_ENABLED=true', 'TWISTEDDIARY_BULBUL_ENABLED=true', java, '-jar', jar, '--spring.profiles.active=local', '--server.port=18088', '--twisted-diary.ollama.base-url=http://127.0.0.1:11434', '--twisted-diary.ollama.model=qwen3:8b'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  appExit = once(application, 'exit'); application.stdout.on('data', value => { log += value.toString(); }); application.stderr.on('data', value => { log += value.toString(); });
  let ready = false;
  for (let attempt = 0; attempt < 160; attempt++) { assert.equal(application.exitCode, null, 'The isolated local application exited during startup.'); ready = await fetch(`${base}/api/v1/health`).then(response => response.ok, () => false); if (ready) break; await new Promise(resolve => setTimeout(resolve, 100)); }
  assert.ok(ready, 'The local packaged application did not become ready.');
  browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] }); const context = await browser.newContext({ reducedMotion: 'reduce' }); const page = await context.newPage(); page.setDefaultTimeout(65000);
  await page.route('**/*', route => {
    const request = route.request(); const url = new URL(request.url());
    if (url.origin !== base) { external.push(url.origin); return route.abort(); }
    if (request.method() === 'POST') {
      if (url.pathname !== '/api/v1/stories' || modelCalls >= 3) return route.abort();
      modelCalls++; outgoing.push(request.postDataJSON());
    }
    return route.continue();
  });
  await page.clock.install({ time: new Date('2026-12-25T04:30:00Z') });
  const generate = async key => {
    const started = Date.now(); const result = await generateReviewed(page); requests.push({ input: key, seconds: Math.round((Date.now() - started) / 10) / 100, ...result });
    assert.equal(result.status, 200, `The ${key} local response was unavailable; no automatic retry was attempted.`);
    assert.equal(result.provider, 'ollama'); assert.equal(result.model, 'qwen3:8b'); return result.response;
  };
  const first = await saveInput(page, base, 'first'); await review(page, base, first.entryId);
  await page.getByRole('textbox', { name: 'Optional name correction', exact: true }).fill('The Architect; use the exact place name Blue Door.');
  const firstResponse = await generate('first'); const proposal = firstResponse.proposal;
  quality.firstProposesBlueDoor = proposal?.detail?.kind === 'place' && proposal.detail.name === 'Blue Door';
  quality.firstProposesUsableIdentity = typeof proposal?.bookTitle === 'string' && Boolean(proposal.bookTitle.trim()) && typeof proposal?.alias === 'string' && Boolean(proposal.alias.trim());
  quality.firstProposesMeaningfulRecap=typeof proposal?.recap==='string' && /[\p{L}\p{N}]/u.test(proposal.recap);
  assert.ok(quality.firstProposesBlueDoor && quality.firstProposesUsableIdentity && quality.firstProposesMeaningfulRecap, 'The local first response did not propose the requested usable Blue Door identity/detail. No invented replacement or retake was used.');
  await confirmMemory(page, await openMemory(page)); let data = await rows(page); chapterCounts.push({ after: 'first-accepted', chapters: data.chapters.length }); assert.equal(data.chapters.length, 1);
  const approved = data.chapters[0].memory;
  const rejected = await saveInput(page, base, 'rejected'); await review(page, base, rejected.entryId); await generate('rejected');
  data = await rows(page); chapterCounts.push({ after: 'red-tower-unaccepted', chapters: data.chapters.length }); assert.equal(data.chapters.length, 1); assert.deepEqual(data.chapters[0].memory, approved);
  const third = await saveInput(page, base, 'continuation'); await page.reload(); await review(page, base, third.entryId);
  beforeThird = JSON.parse(await page.getByLabel('Outgoing story fields', { exact: true }).textContent());
  assert.equal(beforeThird.context.alias, approved.alias); assert.ok(beforeThird.context.facts.some(item => item.name === 'Blue Door')); assert.ok(!/red tower/iu.test(JSON.stringify(beforeThird.context))); assert.equal(beforeThird.context.setting, world);
  const thirdResponse = await generate('continuation'); quality.continuationMentionsApprovedDoor = /Blue Door/u.test(thirdResponse.scene); quality.continuationOmitsRejectedTower = !/red tower/iu.test(thirdResponse.scene);
  assert.ok(quality.continuationMentionsApprovedDoor && quality.continuationOmitsRejectedTower, 'The local continuation did not preserve the approved door without the rejected tower. No retake was used.');
  await confirmMemory(page, await openMemory(page)); await page.reload(); afterThird = await rows(page); chapterCounts.push({ after: 'continuation-accepted-and-reloaded', chapters: afterThird.chapters.length }); assert.equal(afterThird.chapters.length, 2);
  assert.equal(afterThird.entries.filter(item => item.originalText !== null).length, 3); assert.equal(modelCalls, 3); assert.deepEqual(external, []);
  await page.goto(`${base}/book`); await page.getByRole('heading', { name: approved.bookTitle, exact: true }).waitFor(); await context.close();
} catch (error) { failure = error instanceof Error ? error.message : 'The local-book workflow failed.'; }
finally {
  if (browser) await browser.close();
  if (application && application.exitCode === null) { application.kill('SIGTERM'); const timer = setTimeout(() => application.kill('SIGKILL'), 5000); try { await appExit; } finally { clearTimeout(timer); } }
}
const markersAbsent = [...Object.values(fixture.inputs), 'p5-fictional-not-a-real-key'].every(marker => !log.includes(marker));
if (!markersAbsent) failure = 'A synthetic request or credential marker appeared in application logs.';
await mkdir(directory, { recursive: true });
await writeFile(new URL('local-book-verification.json', directory), JSON.stringify({ pass: failure === null, failure, artifactSha256, model: model?.name ?? 'unavailable', digest: model?.digest ?? null, modelBytes: model?.size ?? null, fixture: false,
  transport: 'packaged local application at127.0.0.1:18088; exact Ollama qwen3:8b at127.0.0.1:11434', data: 'fictional isolated browser context', automaticRetries: 0, explicitStoryCalls: modelCalls, paidProviderRequests: 0, sarvamCredits: 0,
  quality, chapterCounts, reviewedContinuation: beforeThird ?? null, requests, finalMemory: afterThird?.chapters.at(-1)?.memory ?? null, finalOriginalCount: afterThird?.entries.filter(item => item.originalText !== null).length ?? null,
  syntheticSensitiveMarkersAbsentFromLogs: markersAbsent, temporaryApplicationStopped: !application || application.exitCode !== null,
  scope: 'Observed real local text generation and browser-owned acceptance only. JSON/schema success does not establish literary quality. No paid provider, physical microphone, audible narration or hosted-device verification.' }, null, 2) + '\n');
console.log(JSON.stringify({ pass: failure === null, failure, explicitStoryCalls: modelCalls, chapterCounts, quality, paidProviderRequests: 0, report: 'docs/progress/P5/local-book-verification.json' }, null, 2));
if (failure !== null) process.exitCode = 1;
