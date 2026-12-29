import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from '../web/node_modules/playwright/index.mjs';
const base = 'http://settings-confirm-01a2b834.localhost:18567';
const protectedHosts = ['http://localhost:18157','http://127.0.0.1:18357','http://ui-overhaul-01a2b834.localhost:18507','http://type-settings-01a2b834.localhost:18517','http://entry-limits-01a2b834.localhost:18527','http://diary-desktop-01a2b834.localhost:18537','http://book-reader-01a2b834.localhost:18547','http://review-shell-01a2b834.localhost:18557'];
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--disable-gpu'] });
try {
  const context = await browser.newContext();
  await context.addCookies(protectedHosts.map((url, index) => ({ name: 'JSESSIONID', value: `fictional-protected-session-${index}`, url, sameSite: 'Strict', httpOnly: true })));
  const page = await context.newPage(); let external = 0, posts = 0;
  await page.route('**/*', route => { const request = route.request(); if (new URL(request.url()).origin !== base) { external++; return route.abort(); } if (!['GET', 'HEAD'].includes(request.method())) { posts++; return route.abort(); } return route.continue(); });
  await page.goto(base + '/settings?workspace=sample'); await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Reset sample', exact: true }).click(); await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('link', { name: 'How to use', exact: true }).click();
  await page.getByRole('heading', { name: 'How to use Days Retold', exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('workspace'), 'sample');
  for (const [index, url] of protectedHosts.entries()) assert.equal((await context.cookies(url)).find(cookie => cookie.name === 'JSESSIONID').value, `fictional-protected-session-${index}`);
  assert.equal((await context.cookies(base)).find(cookie => cookie.name === 'JSESSIONID').domain, 'settings-confirm-01a2b834.localhost');
  assert.equal(posts, 0); assert.equal(external, 0);
  const result = { browserPreviewUrl: base, loopbackOnly: true, chromiumLocalhostSubdomainResolution: 'observed', simulatedOtherHostSessionCookiesPreserved: true,
    protectedHostCount: protectedHosts.length, previewCookieHostOnly: true, settingsGuideSampleScopeObserved: true,
    confirmationsCancelled: true, ownerCookiesInspectedOrChanged: false, processingPosts: 0, externalRequests: 0, paidRequests: 0, sarvamCredits: 0 };
  await writeFile(new URL('../docs/progress/Settings-confirm/preview-host-proof.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result)); await context.close();
} finally { await browser.close(); }
