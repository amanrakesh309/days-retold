import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// All paid-mode responses are fictional browser intercepts. No processing POST reaches the server.
const voices = [
  { id: 'sanchita_en_companion', label: 'Sanchita', language: 'en-IN' },
  { id: 'aparna_en_edtech', label: 'Aparna', language: 'en-IN' },
  { id: 'anand_hi_documentary', label: 'Anand', language: 'hi-IN' },
  { id: 'roopa_hi_companion', label: 'Roopa', language: 'hi-IN' },
];
const silence = readFileSync(new URL('../../server/src/test/resources/com/twisteddiary/providers/sarvam/silence.mp3', import.meta.url));
async function simulatedLive(page: Page, baseURL: string, available: () => boolean = () => true) {
  const blocked = { external: 0, unexpectedPosts: 0 };
  await page.route('**/*', route => {
    const request = route.request();
    if (new URL(request.url()).origin !== new URL(baseURL).origin) { blocked.external++; return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) { blocked.unexpectedPosts++; return route.abort(); }
    return route.continue();
  });
  await page.route('**/api/v1/capabilities', async route => {
    const caps = await (await route.fetch()).json(); const active = available();
    await route.fulfill({ json: { ...caps, serverProfile: 'sarvam', mode: active ? 'sarvam' : 'restricted',
      access: { operatorLoginAvailable: true, authenticated: true },
      allowedOperations: active ? ['stories', 'transcriptions', 'translations', 'narrations'] : [],
      story: { provider: active ? 'sarvam' : 'disabled', model: 'sarvam-105b', available: active },
      narration: { ...caps.narration, provider: active ? 'sarvam' : 'disabled', model: 'bulbul:v4-flash', codec: 'mp3',
        paidAvailable: active, fixtureAvailable: false, directionEnabled: false, voices: active ? voices : [],
        defaults: { fantasy: 'sanchita_en_companion', comedy: 'sanchita_en_companion' } } } });
  });
  return blocked;
}
const editor = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });

test('90-second synthetic recording sends three different parts only after consent in simulated live mode', async ({ page, baseURL }) => {
  const blocked = await simulatedLive(page, baseURL!);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
    class SilentRecorder {
      static isTypeSupported(type: string) { return type === 'audio/webm;codecs=opus'; }
      state = 'inactive'; mimeType = 'audio/wav'; ondataavailable: ((event: { data: Blob }) => void) | null = null; onstop: (() => void) | null = null;
      start() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive'; const bytes = new ArrayBuffer(44 + 90 * 16000 * 2); const data = new DataView(bytes);
        const tag = (offset: number, value: string) => [...value].forEach((c, i) => data.setUint8(offset + i, c.charCodeAt(0)));
        tag(0, 'RIFF'); data.setUint32(4, bytes.byteLength - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
        data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true); data.setUint32(24, 16000, true);
        data.setUint32(28, 32000, true); data.setUint16(32, 2, true); data.setUint16(34, 16, true); tag(36, 'data'); data.setUint32(40, bytes.byteLength - 44, true);
        // Each third has a different, inaudible PCM value, proving the upload isn't a repeated first part.
        for (let sample = 0; sample < 90 * 16000; sample++) data.setInt16(44 + sample * 2, Math.floor(sample / (30 * 16000)) + 1, true);
        this.ondataavailable?.({ data: new Blob([bytes], { type: 'audio/wav' }) }); queueMicrotask(() => this.onstop?.());
      }
    }
    (window as any).MediaRecorder = SilentRecorder;
  });
  const uploaded: { id: string; firstSample: number }[] = [];
  const parts = ['The fictional walk began.', 'I paused at Blue Door.', 'I did not enter.'];
  await page.route('**/api/v1/transcriptions?*', route => {
    const request = route.request(), bytes = request.postDataBuffer()!;
    expect(bytes.length).toBe(960044); expect(request.headers()['x-expected-mode']).toBe('sarvam');
    expect(new URL(request.url()).searchParams.get('mode')).toBe('codemix');
    uploaded.push({ id: request.headers()['idempotency-key'], firstSample: bytes.readInt16LE(44 + 100 * 2) });
    return route.fulfill({ json: { transcript: parts[uploaded.length - 1], detectedLanguage: 'en-IN' },
      headers: { 'X-Provider': 'sarvam', 'X-Model': 'saaras:v4', 'X-Operation-Id': uploaded.at(-1)!.id } });
  });
  await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await editor(page).fill('A fictional typed beginning.'); await page.clock.install();
  await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('button', { name: 'Stop recording', exact: true }).waitFor();
  await page.clock.fastForward(90000); await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
  await expect(page.getByText('Recording ready · 90 seconds', { exact: true })).toBeVisible(); expect(uploaded).toEqual([]);
  await page.getByRole('button', { name: 'Recording options', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Transcript format', exact: true })).toHaveValue('codemix');
  await page.getByRole('button', { name: 'Close recording options', exact: true }).click();
  await page.getByRole('button', { name: 'Transcribe', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Transcript', exact: true })).toHaveValue(parts.join('\n\n'));
  expect(uploaded.map(part => part.firstSample)).toEqual([1, 2, 3]); expect(new Set(uploaded.map(part => part.id)).size).toBe(3);
  await expect(editor(page)).toHaveValue('A fictional typed beginning.');
  await page.getByRole('button', { name: 'Insert transcript', exact: true }).click();
  await expect(editor(page)).toHaveValue('A fictional typed beginning.\n\n' + parts.join('\n\n'));
  expect(blocked).toEqual({ external: 0, unexpectedPosts: 0 });
});

for (const width of [390, 1440]) test(`simulated Flash Listen follows translated title/scene, language voices and saved MP3 at ${width}px`, async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width, height: 900 }); let available = true, storyPosts = 0, translationPosts = 0;
  const blocked = await simulatedLive(page, baseURL!, () => available); const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const scene = 'The fictional traveller waited at Blue Door. A lantern kept the path bright.';
  const title = 'A pause at Blue Door'; const hindiTitle = 'Blue Door पर एक ठहराव'; const hindiScene = 'काल्पनिक यात्री Blue Door पर रुका। एक दीपक ने रास्ते को रोशन रखा।';
  await page.route('**/api/v1/stories', route => {
    storyPosts++; return route.fulfill({ json: { title, scene, proposal: { bookTitle: 'Fictional Lanterns', alias: 'The Traveller',
      detail: { kind: 'place', name: 'Blue Door', fact: 'A lantern lights the path there.' }, recap: 'A traveller waited by the lit path.', thread: null } },
      headers: { 'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
  });
  await page.route('**/api/v1/translations', route => {
    translationPosts++; expect(route.request().postDataJSON()).toEqual({ title, text: scene, preserveNames: ['Blue Door'], sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' });
    return route.fulfill({ json: { title: hindiTitle, text: hindiScene }, headers: { 'X-Provider': 'sarvam', 'X-Model': 'mayura:v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
  });
  const narration: any[] = [];
  await page.route('**/api/v1/narrations', route => {
    narration.push(route.request().postDataJSON()); return route.fulfill({ body: silence, contentType: 'audio/mpeg',
      headers: { 'X-Provider': 'sarvam', 'X-Model': 'bulbul:v4-flash', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
  });
  await page.goto('/today'); await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A fictional lantern city.');
  await page.getByRole('button', { name: 'Use my world', exact: true }).click(); await editor(page).fill('Fictional fixture: I waited at Blue Door.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to my book', exact: true })).toBeVisible();
  const audio = page.getByRole('region', { name: 'Narration', exact: true });
  await expect(audio.getByRole('button', { name: /Narrator · Sanchita/ })).toBeVisible();
  await audio.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect.poll(() => narration.length).toBe(1); await expect(audio.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
  expect(narration[0]).toMatchObject({ text: scene, language: 'en-IN', voiceId: 'sanchita_en_companion', delivery: 'plain', emotion: null, soundAfter: null });
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('heading', { name: hindiTitle, exact: true })).toBeVisible(); await expect(page.locator('.story-prose')).toHaveText(hindiScene);
  await expect(audio.getByRole('button', { name: /Narrator · Anand/ })).toBeVisible();
  await audio.getByRole('button', { name: 'Narrator · Anand', exact: false }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose a narrator', exact: true });
  await expect(sheet.getByRole('radio', { name: 'Roopa', exact: true })).toBeVisible();
  await expect(sheet.getByRole('radio', { name: 'Sanchita', exact: true })).toHaveCount(0); await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await audio.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect.poll(() => narration.length).toBe(2); await expect(audio.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
  expect(narration[1]).toMatchObject({ text: hindiScene, language: 'hi-IN', voiceId: 'anand_hi_documentary', delivery: 'plain', emotion: null, soundAfter: null });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('heading', { name: hindiTitle, exact: true }).click();
  await page.screenshot({ path: info.outputPath(`fictional-live-controls-${width}.png`), fullPage: true });
  // Closing paid access still allows exact matching audio saved in this isolated browser.
  available = false; await page.reload(); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('heading', { name: hindiTitle, exact: true })).toBeVisible();
  await audio.getByRole('button', { name: 'Replay', exact: true }).click();
  await expect(audio.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
  expect(narration).toHaveLength(2); expect(storyPosts).toBe(1); expect(translationPosts).toBe(1);
  expect(blocked).toEqual({ external: 0, unexpectedPosts: 0 }); expect(errors).toEqual([]);
});
