import { expect, test } from '@playwright/test';

test('a replacement with leaked cue text preserves the original and previous saved comedy without retry', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/v1/stories', async route => {
    posts++;
    if (posts === 1) return route.continue();
    await route.fulfill({ status: 200, contentType: 'application/json', headers: {
      'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': route.request().headers()['idempotency-key'],
    }, body: JSON.stringify({ title: 'An unusable replacement', scene: 'The fictional writer gave a SIGH.', proposal: null, cues: [] }) });
  });
  const original = 'Fictional test: someone heard the story for the first time.';
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('combobox', { name: 'Story style', exact: true }).selectOption('comedy');
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect(page.locator('.story-prose')).toBeVisible();
  const scene = await page.locator('.story-prose').innerText();
  const title = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByRole('link', { name: 'Review and regenerate', exact: true }).click();
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Replace this retelling?', exact: true });
  await confirmation.getByRole('button', { name: 'Replace retelling', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Voice directions appeared');
  await expect(page.getByRole('textbox', { name: 'Words to retell', exact: true })).toHaveValue(original);
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page.locator('.story-prose')).toHaveText(scene);
  await page.reload();
  await expect(page.locator('.story-prose')).toHaveText(scene);
  expect(posts).toBe(2);
});
