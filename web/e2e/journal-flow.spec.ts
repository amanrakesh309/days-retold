import { readFileSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { installJournalRecording } from '../../tools/journal-flow-fixtures.mjs';
import { storyLanguages, speechLanguages } from '../../contracts/languages';
const editor = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
async function capture(page: Page, info: TestInfo, name: string) {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 }); await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const settings = await page.getByRole('link', { name: 'Settings', exact: true }).boundingBox();
    const frame = (await page.locator('.journal').boundingBox())!;
    expect(settings!.x + settings!.width).toBeGreaterThan(frame.x + frame.width - 90);
    await page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true });
  }
}
async function setup(page: Page) { await page.goto('/today'); await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A fictional city of lanterns.'); await page.getByRole('button', { name: 'Use my world', exact: true }).click(); }

test('a preview made before another chapter was accepted has an explicit update path and keeps both originals', async ({ page }, info) => {
  // The generic mock deliberately repeats its opening. Supply a labelled fictional
  // continuation for this navigation/storage check; the real provider stays offline.
  let stories = 0;
  await page.route('**/api/v1/stories', route => {
    if (++stories < 3) return route.continue();
    expect(route.request().postDataJSON().context.recap).toBe('The Traveller began a journey.');
    return route.fulfill({ json: { title: 'By the Lantern', scene: 'The Traveller waited by a lantern beside the path.', cues: [], proposal: { bookTitle: null, alias: null, detail: null, recap: 'The Traveller waited beside the lantern.', thread: null } }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
  });
  await setup(page); const ids: string[] = [];
  for (const text of ['Fictional first memory: I chose a path.', 'Fictional second memory: I waited by a lantern.']) {
    await editor(page).fill(text); await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByRole('link', { name: 'Twist this', exact: true }).click();
    ids.push(new URL(page.url()).searchParams.get('entry')!); await page.getByRole('button', { name: 'Create story', exact: true }).click(); await page.getByRole('button', { name: 'Add to my book', exact: true }).waitFor();
    if (ids.length === 1) { await page.getByRole('link', { name: 'Today', exact: true }).click(); if (await page.getByRole('button', { name: 'New entry', exact: true }).isVisible()) await page.getByRole('button', { name: 'New entry', exact: true }).click(); await editor(page).waitFor(); }
  }
  await page.goto(`/diary?entry=${ids[0]}`); await page.getByRole('link', { name: 'Add to my book', exact: true }).click();
  await page.getByRole('dialog', { name: 'What the book will remember', exact: true }).getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await page.waitForURL(url => url.pathname === '/book');
  await page.goto(`/diary?entry=${ids[1]}`); await page.getByRole('link', { name: 'Update book preview', exact: true }).waitFor(); await capture(page, info, 'update-book-preview'); await page.getByRole('link', { name: 'Update book preview', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toHaveValue('Fictional second memory: I waited by a lantern.');
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await page.getByRole('dialog', { name: 'Replace this retelling?', exact: true }).getByRole('button', { name: 'Replace retelling', exact: true }).click();
  await page.getByRole('button', { name: 'Add to my book', exact: true }).click(); await page.getByRole('dialog', { name: 'What the book will remember', exact: true }).getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await page.waitForURL(url => url.searchParams.get('chapter') === '2'); await page.getByRole('link', { name: 'Back to contents', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Chapters', exact: true }).getByRole('link')).toHaveCount(2);
  await page.getByRole('link', { name: 'Diary', exact: true }).click(); await expect(page.getByRole('navigation', { name: 'Diary entries', exact: true }).getByRole('link')).toHaveCount(2);
});

test('Diary creates a one-chapter book; Settings owns artwork and recording defaults; playback uploads nothing', async ({ page, baseURL }, info) => {
  await installJournalRecording(page); let posts = 0, external = 0;
  await page.route('**/*', route => { if (new URL(route.request().url()).origin !== baseURL) { external++; return route.abort(); } if (route.request().method() === 'POST') posts++; return route.continue(); });
  await setup(page); await expect(page.getByText('Your story world', { exact: true })).toHaveCount(0);
  await editor(page).fill('Fictional fixture: I waited at Blue Door.'); await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('link', { name: 'Make a book chapter', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toHaveValue('Fictional fixture: I waited at Blue Door.');
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await page.getByRole('button', { name: 'Add to my book', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
  await page.getByRole('link', { name: 'Add to my book', exact: true }).click();
  const review = page.getByRole('dialog', { name: 'What the book will remember', exact: true }); await expect(review).toBeVisible();
  await review.getByRole('button', { name: 'Confirm chapter', exact: true }).click(); await page.waitForURL(url => url.pathname === '/book' && url.searchParams.get('chapter') === '1');
  await page.getByRole('link', { name: 'Back to contents', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Chapters', exact: true }).getByRole('link')).toHaveCount(1);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('combobox', { name: 'Default speech language', exact: true }).selectOption('hi-IN');
  await page.getByRole('combobox', { name: 'Transcript format', exact: true }).selectOption('transcribe');
  await page.getByRole('radio', { name: 'City of kites', exact: true }).check();
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click(); await expect(page.getByText('Preferences saved in this browser.', { exact: true })).toBeVisible();
  await capture(page, info, 'settings');
  await page.getByRole('link', { name: 'My Book', exact: true }).click();
  await expect(page.locator('.book-cover img')).toHaveAttribute('src', /city-of-kites/u); await expect(page.locator('.chapter-thumbnail')).toHaveAttribute('src', /city-of-kites/u);
  await capture(page, info, 'book');
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  if (await page.getByRole('button', { name: 'New entry', exact: true }).isVisible()) await page.getByRole('button', { name: 'New entry', exact: true }).click();
  await page.getByRole('button', { name: 'Recording options', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Speech language', exact: true })).toHaveValue('hi-IN');
  await expect(page.getByRole('combobox', { name: 'Transcript format', exact: true })).toHaveValue('transcribe');
  await page.getByRole('button', { name: 'Close recording options', exact: true }).click();
  const before = posts; await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
  const playback = page.getByLabel('Recording playback', { exact: true }); await expect(playback).toBeVisible(); await expect(playback).toHaveAttribute('src', /^blob:/u);
  await playback.press('Space'); await expect.poll(() => playback.evaluate((audio: HTMLAudioElement) => audio.played.length)).toBeGreaterThan(0);
  expect(posts).toBe(before); await capture(page, info, 'recording-ready');
  await page.getByRole('button', { name: 'Discard recording', exact: true }).click();
  await page.getByRole('link', { name: 'Diary', exact: true }).click(); await page.getByRole('link', { name: 'Read chapter 1', exact: true }).click();
  await expect(page.locator('.reader-illustration img')).toHaveAttribute('src', /city-of-kites/u); await page.reload(); await expect(page.locator('.reader-illustration img')).toHaveAttribute('src', /city-of-kites/u);
  expect(posts).toBe(1); expect(external).toBe(0);
});

test('simulated Sarvam exposes 23 speech and 11 story languages, preserves names and uses matching Flash voices', async ({ page, baseURL }, info) => {
  let unexpected = 0, external = 0, stories = 0, translations = 0, narrations = 0, transcriptions = 0;
  const headers = (model: string, id: string) => ({ 'X-Provider': 'sarvam', 'X-Model': model, 'X-Operation-Id': id });
  await page.route('**/*', route => { const request = route.request(); if (new URL(request.url()).origin !== baseURL) { external++; return route.abort(); } if (request.method() === 'POST') { unexpected++; return route.abort(); } return route.continue(); });
  const voices = [{ id: 'sanchita_en_companion', label: 'Sanchita', language: 'en-IN' }, { id: 'aparna_en_edtech', label: 'Aparna', language: 'en-IN' }, { id: 'anand_hi_documentary', label: 'Anand', language: 'hi-IN' }, { id: 'roopa_hi_companion', label: 'Roopa', language: 'hi-IN' }, { id: 'gokul_ta_narration', label: 'Gokul', language: 'ta-IN' }, { id: 'meenakshi_ta_narration', label: 'Meenakshi', language: 'ta-IN' }];
  await page.route('**/api/v1/capabilities', async route => { const caps = await (await route.fetch()).json(); await route.fulfill({ json: { ...caps, serverProfile: 'sarvam', mode: 'sarvam', access: { operatorLoginAvailable: true, authenticated: true }, languages: storyLanguages, languageSupport: { stories: storyLanguages, transcriptions: speechLanguages, translations: storyLanguages, narrations: storyLanguages }, allowedOperations: ['stories','transcriptions','translations','narrations'], story: { provider: 'sarvam', model: 'sarvam-105b', available: true }, narration: { ...caps.narration, provider: 'sarvam', model: 'bulbul:v4-flash', paidAvailable: true, codec: 'mp3', directionEnabled: false, voices, defaults: { fantasy: 'sanchita_en_companion', comedy: 'sanchita_en_companion' } } } }); });
  const scene = 'பயணி Blue Door அருகில் காத்திருந்தார். பாதையின் ஓரத்தில் விளக்கு ஒளிர்ந்தது.';
  await page.route('**/api/v1/stories', route => { stories++; expect(route.request().postDataJSON().language).toBe('ta-IN'); return route.fulfill({ json: { title: 'Blue Door அருகில்', scene, proposal: { bookTitle: 'கற்பனைப் பாதைகள்', alias: 'பயணி', detail: { kind: 'place', name: 'Blue Door', fact: 'அருகில் ஒரு விளக்கு இருந்தது.' }, recap: 'பயணி கதவருகே காத்திருந்தார்.', thread: null } }, headers: headers('sarvam-105b', route.request().headers()['idempotency-key']) }); });
  await page.route('**/api/v1/translations', route => { translations++; const value = route.request().postDataJSON(); expect(value.preserveNames).toEqual(['பயணி', 'Blue Door']); expect(value.sourceLanguage).toBe('ta-IN'); const hindi = value.targetLanguage === 'hi-IN'; return route.fulfill({ json: { title: hindi ? 'Blue Door के पास' : 'At Blue Door', text: hindi ? 'பயணி Blue Door के पास रुके। रास्ते के किनारे एक दीपक जल रहा था।' : 'பயணி waited at Blue Door. A lantern lit the edge of the path.' }, headers: headers('mayura:v1', route.request().headers()['idempotency-key']) }); });
  const silence = readFileSync(new URL('../../server/src/test/resources/com/twisteddiary/providers/sarvam/silence.mp3', import.meta.url));
  await page.route('**/api/v1/narrations', route => { narrations++; expect(route.request().postDataJSON()).toMatchObject({ language: 'ta-IN', voiceId: 'gokul_ta_narration', text: scene, delivery: 'plain' }); return route.fulfill({ body: silence, contentType: 'audio/mpeg', headers: headers('bulbul:v4-flash', route.request().headers()['idempotency-key']) }); });
  await installJournalRecording(page);
  await page.route('**/api/v1/transcriptions?*', route => { transcriptions++; expect(new URL(route.request().url()).searchParams.get('language')).toBe('ur-IN'); return route.fulfill({ json: { transcript: 'یہ ایک فرضی ٹیسٹ ہے۔', detectedLanguage: 'ur-IN' }, headers: headers('saaras:v4', route.request().headers()['idempotency-key']) }); });
  await setup(page); await page.getByRole('button', { name: 'Recording options', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Speech language', exact: true }).locator('option')).toHaveCount(24);
  await page.getByRole('combobox', { name: 'Speech language', exact: true }).selectOption('ur-IN'); await page.getByRole('checkbox', { name: 'Transcribe after I stop', exact: true }).check();
  expect(transcriptions).toBe(0); await page.getByRole('button', { name: 'Close recording options', exact: true }).click(); await page.getByRole('button', { name: 'Record', exact: true }).click(); await page.getByRole('button', { name: 'Stop recording', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Transcript', exact: true })).toHaveValue('یہ ایک فرضی ٹیسٹ ہے۔'); await expect(editor(page)).toHaveValue(''); expect(transcriptions).toBe(1);
  await page.getByRole('button', { name: 'Discard transcript', exact: true }).click(); await editor(page).fill('Fictional fixture: I waited at Blue Door.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click(); await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Story language', exact: true }).locator('option')).toHaveCount(11); await page.getByRole('combobox', { name: 'Story language', exact: true }).selectOption('ta-IN');
  await page.getByRole('button', { name: 'Create story', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Blue Door அருகில்', exact: true })).toBeVisible();
  await expect(page.locator('.story-prose')).toHaveAttribute('lang','ta'); const audio = page.getByRole('region', { name: 'Narration', exact: true });
  await expect(audio.getByRole('button', { name: /Narrator · Gokul/ })).toBeVisible(); await audio.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect(audio.getByRole('button', { name: 'Replay', exact: true })).toBeVisible(); await capture(page, info, 'tamil-reader');
  await page.getByRole('combobox', { name: 'Translation language', exact: true }).selectOption('en-IN'); await page.getByRole('button', { name: 'Read in English', exact: true }).click(); await expect(page.getByRole('heading', { name: 'At Blue Door', exact: true })).toBeVisible();
  await expect(audio.getByRole('button', { name: /Narrator · Sanchita/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Translation language', exact: true }).selectOption('hi-IN'); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace saved translation?', exact: true }).getByRole('button', { name: 'Replace translation', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Blue Door के पास', exact: true })).toBeVisible(); await expect(audio.getByRole('button', { name: /Narrator · Anand/ })).toBeVisible(); await capture(page, info, 'hindi-reader');
  await page.reload(); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Blue Door के पास', exact: true })).toBeVisible();
  expect({ stories, translations, narrations, transcriptions, unexpected, external }).toEqual({ stories: 1, translations: 2, narrations: 1, transcriptions: 1, unexpected: 0, external: 0 });
});
