import { expect, test, type Page } from '@playwright/test';

async function preview(page: Page, style = 'fantasy') {
  await page.goto('/today');
  await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional diary: I had three ideas. I chose one and called it the Blue Door.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('radio', { name: style === 'fantasy' ? 'Epic fantasy' : 'Dry comedy', exact: true }).check();
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect(page.locator('.story-prose')).toBeVisible();
}

test('fantasy offers book review directly after prose and ahead of source, audio and translation', async ({ page }) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  await preview(page);
  const add = page.getByRole('button', { name: 'Add to my book', exact: true });
  await expect(add).toBeVisible();
  await expect(page.locator('.story-prose + .chapter-acceptance').getByRole('button', { name: 'Add to my book', exact: true })).toBeVisible();
  const order = await add.evaluate(button => ['.story-source', '.reading-audio', '.reading-translation'].every(selector => {
    const utility = document.querySelector(selector);
    return utility !== null && Boolean(button.compareDocumentPosition(utility) & Node.DOCUMENT_POSITION_FOLLOWING);
  }));
  expect(order).toBe(true);
  await add.click();
  const review = page.getByRole('dialog', { name: 'What the book will remember', exact: true });
  await expect(review).toBeVisible();
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(add).toBeFocused();
  await add.click();
  await review.getByRole('button', { name: 'Confirm chapter', exact: true }).click();
  await expect(page.getByText('Chapter 1', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to my book', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Diary', exact: true }).click();
  await page.getByRole('link', { name: 'Read epic fantasy', exact: true }).click();
  await expect(page.getByText('Saved as chapter 1.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to my book', exact: true })).toHaveCount(0);
  expect(posts).toBe(1);
});

test('comedy has no book action and compact source/audio disclosures explain availability without requests', async ({ page }) => {
  let posts = 0; page.on('request', request => { if (request.method() === 'POST') posts++; });
  await preview(page, 'comedy');
  await expect(page.getByRole('button', { name: 'Add to my book', exact: true })).toHaveCount(0);
  await expect(page.getByText('Fictional example', { exact: true })).toBeVisible();
  await expect(page.getByText(/Fictional fixture · fixed example, independent/)).toBeHidden();
  await page.locator('.story-source > summary').focus(); await page.keyboard.press('Enter');
  await expect(page.getByText(/Fictional example, independent/)).toBeVisible();
  const audio = page.getByRole('region', { name: 'Narration', exact: true });
  await expect(audio.locator('summary')).toHaveText(/Audio unavailable/);
  await expect(audio.getByRole('button')).toHaveCount(0);
  await expect(audio.getByText(/No approved recording matches/)).toBeHidden();
  await audio.locator('summary').focus(); await page.keyboard.press('Enter');
  await expect(audio.getByText(/No approved recording matches/)).toBeVisible();
  expect(posts).toBe(1);
});
