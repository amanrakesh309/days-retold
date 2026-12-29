// Requires an isolated sarvam-profile fixture server with NO live grant or provider key.
// These credentials are public fictional test data, never the owner's operator password.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from '../web/node_modules/playwright/index.mjs';
const base = 'http://days-retold-01a2b834.localhost:18656';
const protectedHosts = ['http://localhost:18157', 'http://127.0.0.1:18357',
  ...['ui-overhaul:18507', 'type-settings:18517', 'entry-limits:18527', 'diary-desktop:18537',
    'book-reader:18547', 'review-shell:18557', 'settings-confirm:18567'].map(value => {
      const [host, port] = value.split(':'); return `http://${host}-01a2b834.localhost:${port}`;
    })];
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
try {
  const context = await browser.newContext(); const page = await context.newPage(); let external = 0, processingPosts = 0, sessionPosts = 0;
  await context.addCookies(protectedHosts.map((url, index) => ({ name: 'JSESSIONID', value: `fictional-isolated-session-${index}`, url, sameSite: 'Strict', httpOnly: true })));
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== base) { external++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (!['/session/login', '/session/logout'].includes(url.pathname)) { processingPosts++; return route.abort(); }
      sessionPosts++;
    }
    return route.continue();
  });
  await page.goto(base + '/operator'); await page.getByLabel('Operator name', { exact: true }).fill('fictional-live-host');
  await page.getByLabel('Password', { exact: true }).fill('Fictional live host 2026!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByText('Signed in as the operator. Processing availability still follows the service controls.', { exact: true }).waitFor();
  const caps = await (await page.request.get(base + '/api/v1/capabilities')).json();
  assert.equal(caps.access.authenticated, true); assert.equal(caps.mode, 'restricted'); assert.deepEqual(caps.allowedOperations, []);
  const cookie = (await context.cookies(base)).find(value => value.name === 'JSESSIONID');
  assert.equal(cookie.domain, 'days-retold-01a2b834.localhost'); assert.equal(cookie.secure, true); assert.equal(cookie.httpOnly, true); assert.equal(cookie.sameSite, 'Strict');
  await page.reload(); await page.getByRole('button', { name: 'Sign out', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
  for (const [index, url] of protectedHosts.entries()) assert.equal((await context.cookies(url)).find(value => value.name === 'JSESSIONID').value, `fictional-isolated-session-${index}`);
  assert.equal(external, 0); assert.equal(processingPosts, 0); assert.equal(sessionPosts, 2);
  const result = { pass: true, origin: base, chromiumLocalhostResolutionObserved: true, fictionalOperatorLoginReloadLogoutObserved: true,
    secureHttpOnlyStrictHostOnlyCookieObserved: true, protectedSyntheticHostCookiesPreserved: protectedHosts.length,
    ownerCookiesInspectedOrChanged: false, liveGrant: false, realKeyRead: false, processingPosts, sessionPosts, externalRequests: external, paidRequests: 0 };
  if (process.env.LIVE_HOST_REPORT) await writeFile(process.env.LIVE_HOST_REPORT, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result)); await context.close();
} finally { await browser.close(); }
