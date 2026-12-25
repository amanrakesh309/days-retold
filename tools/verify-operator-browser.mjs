import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const require = createRequire(new URL('../web/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const jar = join(root, 'server/build/libs/twisted-diary.jar');
const java = process.argv[2] ?? '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java';
const base = 'http://127.0.0.1:18089';
const username = 'fictional-browser-operator';
const password = 'fictional-browser-password';
const original = 'A fictional paper boat stayed beside the window during the operator check.';
const directory = new URL('../docs/progress/P4/', import.meta.url);
const screenshots = new URL('screenshots/', directory);
const artifactSha256 = createHash('sha256').update(await readFile(jar)).digest('hex');
const temporary = await mkdtemp(join(tmpdir(), 'days-retold-p4-operator-'));
let application; let browser; let output = ''; let credentialHash = ''; let appExit;
const evidence = []; const network = [];

async function cachedCryptoJar() {
  const cache = join(homedir(), '.gradle/caches/modules-2/files-2.1/org.springframework.security/spring-security-crypto');
  for (const version of (await readdir(cache)).sort().reverse()) {
    for (const digest of await readdir(join(cache, version))) {
      const files = await readdir(join(cache, version, digest));
      const filename = files.find(name => name.endsWith('.jar') && !name.endsWith('-sources.jar') && !name.endsWith('-javadoc.jar'));
      if (filename) return join(cache, version, digest, filename);
    }
  }
  throw new Error('A cached Spring Security crypto JAR is required; this check never downloads dependencies.');
}
async function workspace(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result; const tx = db.transaction(['diaries', 'entries'], 'readonly'); let diaries; let entries;
      const owners = tx.objectStore('diaries').getAll(); owners.onsuccess = () => { diaries = owners.result; };
      const originals = tx.objectStore('entries').getAll(); originals.onsuccess = () => { entries = originals.result; };
      tx.oncomplete = () => { db.close(); const diary = diaries.find(item => item.workspaceKey === 'sarvam:personal'); resolve({ diaryId: diary?.diaryId, profile: diary?.profile, entryIds: entries.filter(item => item.diaryId === diary?.diaryId).map(item => item.entryId) }); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function capabilities(page, authenticated) {
  const value = await page.evaluate(() => fetch('/api/v1/capabilities', { cache: 'no-store', credentials: 'same-origin' }).then(response => response.json()));
  assert.equal(value.serverProfile, 'sarvam'); assert.equal(value.mode, 'restricted');
  assert.equal(value.access.operatorLoginAvailable, true); assert.equal(value.access.authenticated, authenticated);
  assert.equal(typeof value.csrfToken, 'string'); assert.ok(value.csrfToken.length > 0);
  assert.deepEqual(value.allowedOperations, []); assert.equal(value.story.available, false);
  assert.equal(value.narration.paidAvailable, false); assert.deepEqual(value.narration.voices, []);
}

try {
  const occupied = await fetch(`${base}/api/v1/health`).then(() => true, () => false);
  assert.equal(occupied, false, 'The isolated operator port must be unused.');
  const source = join(temporary, 'FictionalOperatorHash.java');
  await writeFile(source, 'import org.springframework.security.crypto.bcrypt.BCrypt;\nclass FictionalOperatorHash { public static void main(String[] args) { System.out.print("{bcrypt}" + BCrypt.hashpw("fictional-browser-password", BCrypt.gensalt(10))); } }\n');
  credentialHash = (await run(java, ['-cp', await cachedCryptoJar(), source])).stdout.trim();
  assert.ok(/^\{bcrypt\}\$2[aby]\$10\$[./A-Za-z0-9]{53}$/u.test(credentialHash), 'Only a newly generated fictional BCrypt hash is accepted.');
  application = spawn('/usr/bin/env', ['SARVAM_API_KEY=p4-fictional-not-a-real-key', 'SARVAM_ENABLED=true', 'TWISTEDDIARY_BULBUL_ENABLED=true', java, '-jar', jar,
    '--server.port=18089', '--spring.profiles.active=sarvam', `--twisted-diary.operator.username=${username}`, `--twisted-diary.operator.password-hash=${credentialHash}`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  appExit = once(application, 'exit');
  application.stdout.on('data', value => { output += value.toString(); }); application.stderr.on('data', value => { output += value.toString(); });
  let ready = false;
  for (let attempt = 0; attempt < 160; attempt++) {
    assert.equal(application.exitCode, null, 'The isolated packaged application exited during startup.');
    ready = await fetch(`${base}/api/v1/health`).then(response => response.ok, () => false);
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(ready, 'The isolated packaged application did not become ready.');
  await mkdir(screenshots, { recursive: true });
  browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
  for (const [name, width, height] of [['narrow', 320, 720], ['mobile', 390, 844], ['wide-mobile', 430, 932], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage(); const posts = []; const external = []; const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const request = route.request(); const url = new URL(request.url());
      if (url.origin !== base) { external.push(url.origin); return route.abort(); }
      if (request.method() === 'POST') posts.push(url.pathname);
      return route.continue();
    });
    const capture = async surface => {
      await page.evaluate(() => document.fonts.ready); await page.evaluate(() => window.scrollTo(0, 0));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${name}/${surface}`);
      const filename = `${name}-operator-${surface}.png`;
      await page.screenshot({ path: fileURLToPath(new URL(filename, screenshots)), fullPage: true });
      evidence.push({ viewport: { width, height }, surface: `operator-${surface}`, screenshot: `screenshots/${filename}`, horizontalOverflow: false });
    };
    await page.goto(`${base}/today`); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original); await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
    const before = await workspace(page); assert.equal(before.profile, 'sarvam'); assert.equal(before.entryIds.length, 1);
    await page.goto(`${base}/operator`); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
    await capabilities(page, false); await capture('login-form');
    const cookie = (await context.cookies(base)).find(item => item.name === 'JSESSIONID');
    assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite === 'Strict', 'Expected protected operator cookie attributes.');
    await page.getByLabel('Operator name', { exact: true }).fill(username); await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.getByText(/Signed in as the operator/).waitFor();
    assert.equal(await page.getByLabel('Password', { exact: true }).count(), 0);
    await capabilities(page, true); await capture('signed-in'); assert.deepEqual(await workspace(page), before);
    await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
    assert.equal(await page.getByLabel('Password', { exact: true }).inputValue(), ''); await capabilities(page, false);
    await page.goto(`${base}/diary`); await page.getByRole('article', { name: 'Saved original', exact: true }).waitFor();
    assert.ok((await page.getByRole('article', { name: 'Saved original', exact: true }).textContent()).includes(original));
    assert.deepEqual(await workspace(page), before); assert.deepEqual(posts, ['/session/login', '/session/logout']);
    assert.deepEqual(external, []); assert.deepEqual(errors, []);
    network.push({ viewport: name, loginPosts: 1, logoutPosts: 1, aiPosts: 0, paidRequests: 0, externalRequests: 0, originalAndWorkspacePreserved: true, authenticatedStillRestricted: true, csrfAfterLoginAndLogout: true, cookieHttpOnly: true, cookieSecure: true, cookieSameSite: 'Strict' });
    await context.close();
  }
} finally {
  if (browser) await browser.close();
  if (application && application.exitCode === null) {
    application.kill('SIGTERM');
    const timer = setTimeout(() => application.kill('SIGKILL'), 5000);
    try { await appExit; } finally { clearTimeout(timer); }
  }
  await rm(temporary, { recursive: true, force: true });
}
for (const marker of [password, credentialHash, original, 'p4-fictional-not-a-real-key']) assert.ok(!output.includes(marker), 'A synthetic sensitive marker appeared in application logs.');
assert.equal(createHash('sha256').update(await readFile(jar)).digest('hex'), artifactSha256, 'The packaged artifact changed during verification.');
await writeFile(new URL('operator-browser-verification.json', directory), JSON.stringify({ application: 'isolated packaged Spring Boot JAR', artifactSha256,
  browser: 'Playwright Chromium', browserVersion: browser.version(), profile: 'sarvam', mode: 'restricted', data: 'fictional isolated browser contexts', physicalDevice: false,
  transport: 'loopback HTTP; Chromium accepted and sent the Secure loopback cookie. Hosted HTTPS, proxy settings and other browsers remain untested.',
  credentialSource: 'new fictional BCrypt hash generated locally using Java 21 and the cached Spring Security crypto dependency; no real configuration read',
  temporaryApplicationStopped: true, syntheticSensitiveMarkersAbsentFromLogs: true, evidence, network, paidProviderRequests: 0 }, null, 2) + '\n');
console.log(`Verified operator login/logout and captured ${evidence.length} fictional layouts across ${network.length} widths; paid requests: zero.`);
