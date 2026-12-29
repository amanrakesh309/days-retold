import { expect, test } from '@playwright/test';

test('Settings is a real deep link and opening it preserves a local draft without processing', async ({ page, request }) => {
  const writes: string[] = [];
  page.on('request', req => { if (!['GET', 'HEAD'].includes(req.method())) writes.push(req.url()); });
  const shell = await request.get('/settings'); expect(shell.status()).toBe(200); expect(await shell.text()).toContain('<div id="root">');
  await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing', exact: true }).click();
  const text = 'A fictional draft waits beside a paper lantern.';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(text);
  await page.getByText('Draft saved', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByText('Demo · fixed examples', { exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'How to use', exact: true }).click();
  await page.getByText('Service details', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Manage processing access', exact: true })).toHaveAttribute('href', '/operator');
  await page.reload(); await page.getByRole('link', { name: 'Back to writing', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'What stayed with you today?', exact: true })).toHaveValue(text);
  expect(writes).toEqual([]);
});

test('sample settings retains sample scope through reload and access navigation', async ({ page }) => {
  const writes: string[] = []; page.on('request', req => { if (!['GET', 'HEAD'].includes(req.method())) writes.push(req.url()); });
  await page.goto('/sample'); await page.getByRole('heading', { name: 'A Knock in Reply', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveURL(/\/settings\?workspace=sample$/); await page.reload();
  await expect(page.getByRole('button', { name: 'Reset sample', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear my diary', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'How to use', exact: true }).click();
  await expect(page).toHaveURL(/\/settings\?workspace=sample&tab=guide$/);
  await page.reload();
  await page.getByText('Service details', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Manage processing access', exact: true })).toHaveAttribute('href', '/operator?workspace=sample');
  await page.getByRole('link', { name: 'Manage processing access', exact: true }).click();
  await page.getByRole('link', { name: 'Return to writing', exact: true }).click();
  await expect(page).toHaveURL(/\/today\?workspace=sample$/); expect(writes).toEqual([]);
});
