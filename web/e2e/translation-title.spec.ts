import { expect, test } from '@playwright/test';

test('translated titles, reviewed names and local title edits survive reload and explicit refresh', async ({ page }) => {
  let translations = 0, stories = 0;
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const path = new URL(request.url()).pathname;
    if (path === '/api/v1/translations') translations++;
    if (path === '/api/v1/stories') stories++;
  });
  await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional test: I left a lantern by a window.');
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('link', { name: 'Twist this', exact: true }).click();
  await page.getByRole('button', { name: 'Create story', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A Beginning', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'सफ़र की शुरुआत', exact: true })).toHaveAttribute('lang', 'hi');
  await expect(page.locator('.story-prose')).toContainText('The Traveller');
  await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
  await page.getByRole('textbox', { name: 'Translated title', exact: true }).fill('रास्ते का दीपक');
  await page.getByRole('button', { name: 'Save local changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'रास्ते का दीपक', exact: true })).toBeVisible();
  await page.reload(); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'रास्ते का दीपक', exact: true })).toBeVisible(); expect(translations).toBe(1);
  await page.getByRole('button', { name: 'Translate title and story again', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace saved translation?', exact: true }).getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(translations).toBe(1);
  await page.getByRole('button', { name: 'Translate title and story again', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace saved translation?', exact: true }).getByRole('button', { name: 'Replace translation', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'सफ़र की शुरुआत', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
  await page.getByText('Previous saved translation', { exact: true }).click();
  await expect(page.getByText('रास्ते का दीपक', { exact: true })).toBeVisible();
  expect(stories).toBe(1); expect(translations).toBe(2);
});
