import { expect, test, type Page } from '@playwright/test';

test.use({ launchOptions: { args: ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }, permissions: ['microphone'] });

const original = 'A fictional paper boat stayed by the window. I did not send the proposal.';
async function saveOriginal(page: Page) {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByText('Entry saved', { exact: true }).waitFor();
}
function wav() {
  const bytes = Buffer.alloc(46); bytes.write('RIFF'); bytes.writeUInt32LE(38, 4); bytes.write('WAVEfmt ', 8); bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22); bytes.writeUInt32LE(16000, 24); bytes.writeUInt32LE(32000, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(2, 40); return bytes;
}

test('P4 default operator access leaves the saved diary and public sample usable with zero provider POSTs', async ({ page }) => {
  const posts: string[] = []; page.on('request', request => { if (request.method() === 'POST') posts.push(new URL(request.url()).pathname); });
  await saveOriginal(page);
  await page.goto('/operator');
  await expect(page.getByRole('heading', { name: 'Operator access', exact: true })).toBeVisible();
  await expect(page.getByText(/Operator sign-in is unavailable/)).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Try the fictional sample', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  await expect(page.getByText('Fictional sample', { exact: true })).toBeVisible();
  await page.goto('/diary');
  await expect(page.getByRole('article', { name: 'Saved original', exact: true })).toContainText(original);
  await page.reload();
  await expect(page.getByRole('article', { name: 'Saved original', exact: true })).toContainText(original);
  expect(posts).toEqual([]);
});

test('P4 missing CSRF rejects JSON and WAV with safe JSON before fixture processing', async ({ request }) => {
  const capabilityResponse = await request.get('/api/v1/capabilities');
  const capabilities = await capabilityResponse.json();
  expect(capabilities.csrfToken).toEqual(expect.any(String)); expect(capabilities.csrfToken.length).toBeGreaterThan(0);
  for (const [path, contentType, data] of [
    ['/api/v1/stories', 'application/json', JSON.stringify({ excerpt: original, style: 'comedy', language: 'en-IN' })],
    ['/api/v1/transcriptions?mode=codemix', 'audio/wav', wav()],
  ] as const) {
    const response = await request.post(path, { headers: { 'Content-Type': contentType, 'X-Expected-Mode': 'mock', 'Idempotency-Key': crypto.randomUUID() }, data });
    expect(response.status()).toBe(403); expect(response.headers()['content-type']).toContain('application/json');
    const body = await response.json(); expect(body).toMatchObject({ code: expect.any(String), message: expect.any(String), retryable: false, operationId: expect.any(String) });
    expect(JSON.stringify(body)).not.toContain(original); expect(JSON.stringify(body)).not.toContain('Exception');
  }
});

test('P4 a forged Origin with a valid token fails without a processing response', async ({ request }) => {
  const capabilities = await (await request.get('/api/v1/capabilities')).json();
  expect(capabilities.csrfToken).toEqual(expect.any(String));
  const response = await request.post('/api/v1/stories', {
    headers: { 'Content-Type': 'application/json', Origin: 'https://fictional-untrusted.invalid', 'X-CSRF-TOKEN': capabilities.csrfToken, 'X-Expected-Mode': 'mock', 'Idempotency-Key': crypto.randomUUID() },
    data: { excerpt: original, style: 'comedy', language: 'en-IN' },
  });
  expect(response.status()).toBe(403); expect(response.headers()['content-type']).toContain('application/json');
  const body = await response.json(); expect(body).toMatchObject({ code: expect.any(String), retryable: false });
  expect(body).not.toHaveProperty('scene'); expect(JSON.stringify(body)).not.toContain(original);
});

test.describe('CSRF on real consented fixture processing with a virtual recording device', () => {
  test('P4 JSON and WAV processing carry a capability token without a content retry', async ({ page }) => {
    const issuedTokens = new Set<string>(); const writes: { path: string; token: string; mime: string }[] = [];
    page.on('response', async response => { if (new URL(response.url()).pathname === '/api/v1/capabilities' && response.ok()) { const value = await response.json(); issuedTokens.add(value.csrfToken); } });
    page.on('request', request => { if (request.method() === 'POST') { const headers = request.headers(); writes.push({ path: new URL(request.url()).pathname, token: headers['x-csrf-token'], mime: headers['content-type'] }); } });
    await page.goto('/today');
    await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
    await page.getByRole('button', { name: 'Record', exact: true }).click();
    await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor(); await page.waitForTimeout(650);
    await page.getByRole('button', { name: 'Stop recording', exact: true }).click(); await page.getByText(/Recording ready/).waitFor();
    await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Transcript', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Discard transcript', exact: true }).click();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Twist this', exact: true }).click(); await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('view') === 'story');
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); await page.getByRole('button', { name: 'Show original story', exact: true }).waitFor();
    expect(writes.map(write => write.path)).toEqual(['/api/v1/transcriptions', '/api/v1/stories', '/api/v1/translations']);
    expect(writes.map(write => write.mime)).toEqual(['audio/wav', 'application/json', 'application/json']);
    expect(issuedTokens.size).toBeGreaterThan(0);
    for (const write of writes) { expect(write.token).toBeTruthy(); expect(issuedTokens.has(write.token)).toBe(true); }
  });
});
