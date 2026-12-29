import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
const sample = JSON.parse(readFileSync(new URL('../../fixtures/public-sample.json', import.meta.url), 'utf8'));

interface Rows { diaries: any[]; entries: any[]; takes: any[]; chapters: any[]; audio: any[] }
async function rows(page: Page): Promise<Rows> {
  return page.evaluate(() => new Promise<Rows>((resolve, reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result, names = ['diaries', 'entries', 'takes', 'chapters', 'audio'];
      const tx = db.transaction(names, 'readonly'), result: Record<string, any[]> = {};
      for (const name of names) { const request = tx.objectStore(name).getAll(); request.onsuccess = () => { result[name] = request.result; }; }
      tx.oncomplete = () => { db.close(); resolve(result as unknown as Rows); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}
async function observe(page: Page) {
  const writes: string[] = [], external: string[] = [], audio: string[] = [], errors: string[] = [];
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    const players: HTMLAudioElement[] = [];
    (window as unknown as { samplePlayers: HTMLAudioElement[] }).samplePlayers = players;
    window.Audio = function(src?: string) { const player = new NativeAudio(src); players.push(player); return player; } as unknown as typeof Audio;
    window.Audio.prototype = NativeAudio.prototype;
  });
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) { external.push(url.origin); return route.abort(); }
    if (!['GET', 'HEAD'].includes(request.method())) { writes.push(`${request.method()} ${url.pathname}`); return route.abort(); }
    if (url.pathname.endsWith('.wav')) audio.push(url.pathname);
    return route.continue();
  });
  page.on('pageerror', error => errors.push(error.message));
  return { writes, external, audio, errors };
}
async function playAndPause(page: Page) {
  const button = page.getByRole('button', { name: /^(Listen|Replay|Retry missing audio|Retry saved audio)$/ });
  await expect(button).toBeEnabled(); await button.click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Math.max(0, ...(window as unknown as { samplePlayers: HTMLAudioElement[] }).samplePlayers.map(player => player.currentTime)))).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
}
async function chooseVoice(page: Page, name: string) {
  const opener = page.getByRole('button', { name: /Narrator/ }); await opener.click();
  const sheet = page.getByRole('dialog', { name: 'Choose a narrator', exact: true });
  await sheet.getByRole('radio', { name: new RegExp(name) }).check();
  await sheet.getByRole('button', { name: 'Done', exact: true }).click(); await expect(opener).toBeFocused();
}

test('P6 all saved sample styles, languages, narrators and deliveries play with zero provider operations', async ({ page }) => {
  const traffic = await observe(page);
  for (const number of [1, 2]) {
    for (const comedy of [false, true]) {
      await page.goto(`/sample?chapter=${number}`);
      if (comedy) await page.getByRole('link', { name: 'Read dry comedy', exact: true }).click();
      for (const voice of ['Samantha', 'Daniel']) {
        await chooseVoice(page, voice);
        if (!comedy) {
          await page.getByRole('radio', { name: 'Plain', exact: true }).check(); await playAndPause(page);
          await page.getByRole('radio', { name: 'Directed', exact: true }).check(); await playAndPause(page);
        } else await playAndPause(page);
      }
      await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
      await expect(page.locator('.story-prose[lang="hi"]')).toHaveText(comedy ? sample.chapters[number - 1].comedyHindi : sample.chapters[number - 1].hindi);
      await expect(page.getByRole('button', { name: /Narrator.*Lekha/ })).toBeVisible(); await playAndPause(page);
      await page.getByRole('button', { name: 'Show original story', exact: true }).click();
      await expect(page.locator('.story-prose[lang="en"]')).toHaveText(comedy ? sample.chapters[number - 1].comedy : sample.chapters[number - 1].scene);
    }
  }
  const data = await rows(page), diary = data.diaries.find(row => row.purpose === 'sample');
  expect(data.chapters.filter(row => row.diaryId === diary.diaryId)).toHaveLength(2);
  expect(data.audio.filter(row => row.diaryId === diary.diaryId)).toHaveLength(20);
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

test('P6 cached replay survives reload and works after the loaded page goes offline', async ({ page, context }) => {
  const traffic = await observe(page); await page.goto('/sample');
  await page.getByRole('radio', { name: 'Plain', exact: true }).check(); await playAndPause(page);
  await page.reload(); await page.getByRole('radio', { name: 'Plain', exact: true }).check();
  await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeEnabled();
  const before = traffic.audio.length;
  await context.setOffline(true);
  try { await playAndPause(page); expect(traffic.audio).toHaveLength(before); } finally { await context.setOffline(false); }
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

test('P6 part-two failure preserves the first clip and explicit retry loads only the missing part', async ({ page }) => {
  const traffic = await observe(page); let fail = true, first = 0, second = 0;
  await page.route('**/*knock-in-reply-fantasy-local-samantha-en-directed-*.wav', route => {
    if (route.request().url().includes('directed-1-')) { second++; if (fail) return route.abort(); } else first++;
    return route.continue();
  });
  await page.goto('/sample'); await expect(page.getByRole('button', { name: 'Listen', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect(page.getByText(/Part 2 didn’t finish/)).toBeVisible();
  expect(first).toBe(1); expect(second).toBe(1); expect((await rows(page)).audio).toHaveLength(1);
  await expect(page.locator('.story-prose')).toHaveText(sample.chapters[1].scene);
  fail = false; await playAndPause(page);
  expect(first).toBe(1); expect(second).toBe(2); expect((await rows(page)).audio).toHaveLength(2);
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

test('P6 mismatched saved bytes cannot play or enter the local replay cache', async ({ page }) => {
  const traffic = await observe(page);
  await page.route('**/*knock-in-reply-fantasy-local-samantha-en-plain-*.wav', async route => {
    const response = await route.fetch(), body = await response.body(); body[body.length - 1] ^= 1;
    await route.fulfill({ response, body });
  });
  await page.goto('/sample'); await page.getByRole('radio', { name: 'Plain', exact: true }).check();
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry missing audio', exact: true })).toBeVisible();
  expect((await rows(page)).audio).toEqual([]); await expect(page.locator('.story-prose')).toHaveText(sample.chapters[1].scene);
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

test('P6 resetting during a held sample download rejects late writes to the removed workspace', async ({ page }) => {
  const traffic = await observe(page); let release!: () => void, started!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; }), reached = new Promise<void>(resolve => { started = resolve; });
  await page.route('**/*knock-in-reply-fantasy-local-samantha-en-directed-1-*.wav', async route => {
    const response = await route.fetch(); started(); await held; await route.fulfill({ response }).catch(() => undefined);
  });
  await page.goto('/sample'); await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  const old = (await rows(page)).diaries.find(row => row.purpose === 'sample');
  await page.getByRole('button', { name: 'Listen', exact: true }).click(); await reached;
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset sample', exact: true }).click();
  await page.getByRole('dialog', { name: 'Reset the sample?', exact: true }).getByRole('button', { name: 'Reset sample', exact: true }).click();
  await expect.poll(async () => (await rows(page)).diaries.find(row => row.purpose === 'sample')?.diaryId).not.toBe(old.diaryId);
  release(); await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
  const data = await rows(page);
  for (const records of [data.diaries, data.entries, data.takes, data.chapters, data.audio]) expect(records.filter(row => row.diaryId === old.diaryId)).toEqual([]);
  expect(data.audio).toEqual([]); expect(data.chapters).toHaveLength(2);
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

test('P6 the signed-out restricted profile still plays only its bundled fictional sample', async ({ page }) => {
  const traffic = await observe(page);
  await page.route('**/api/v1/capabilities', async route => {
    const response = await route.fetch(), caps = await response.json();
    await route.fulfill({ response, json: { ...caps, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [], story: { ...caps.story, available: false } } });
  });
  await page.goto('/sample'); await playAndPause(page);
  const data = await rows(page); expect(data.diaries.find(row => row.purpose === 'sample')?.profile).toBe('sarvam');
  expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
});

for (const width of [320, 390, 430, 1440]) {
  test(`P6 ${width}px sample navigation, Hindi, focus and correction controls stay usable`, async ({ page }) => {
    const traffic = await observe(page); await page.setViewportSize({ width, height: 900 }); await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/sample'); await expect(page.getByRole('heading', { name: 'A Knock in Reply', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: 'Show original story', exact: true }).click();
    await page.getByRole('link', { name: 'Previous chapter', exact: false }).click();
    await expect(page.getByRole('heading', { name: 'The Door Chosen', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
    await expect(page.getByRole('article', { name: 'Saved original' })).toHaveText(new RegExp(sample.chapters[0].original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await expect(page.locator('#sample-opener')).toBeFocused();
    await page.locator('#sample-opener').scrollIntoViewIfNeeded();
    const diaryScroll = await page.evaluate(() => scrollY);
    await page.locator('#sample-opener').click();
    await expect(page.getByRole('heading', { name: 'The Door Chosen', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Back to diary', exact: true }).click();
    await expect(page.locator('#sample-opener')).toBeFocused();
    await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - diaryScroll)).toBeLessThanOrEqual(2);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete this entry?', exact: true });
    await expect(dialog).toContainText('Chapters 1–2 will be removed.');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).focus(); await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'Delete entry', exact: true })).toBeFocused();
    await page.keyboard.press('Escape'); await expect(page.getByRole('button', { name: 'Delete', exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(traffic.writes).toEqual([]); expect(traffic.external).toEqual([]); expect(traffic.errors).toEqual([]);
  });
}
