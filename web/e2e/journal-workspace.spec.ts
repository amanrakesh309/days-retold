import { expect, test, type Page, type TestInfo } from '@playwright/test';
const original = 'Fictional diary: I waited beside Blue Door. I did not open it.';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
});
async function capture(page: Page, info: TestInfo, name: string) {
  for (const width of [320, 390, 430, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0,0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const locale = await page.getByRole('combobox').first().boundingBox();
    expect(locale!.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true, animations: 'disabled' });
  }
}

test('public landing leads directly to an illustrated diary, while calendar dates reopen the exact saved entry', async ({ page }, info) => {
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'What stayed with you today?' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'About Days Retold' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Your diary' })).toHaveCount(0);
  await expect(page.locator('.calendar-has-entries')).toHaveCount(0);
  await capture(page, info, 'landing');
  await link(page, 'Start my diary').click();
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  await expect(editor).toBeVisible(); await expect(page.locator('.writing-binding')).toHaveCount(1);
  await editor.fill(original); await page.getByText('Draft saved', { exact: true }).waitFor();
  await capture(page, info, 'writer');
  await button(page, 'Save entry').click(); await expect(page.locator('.original-prose')).toHaveText(original);
  await button(page, 'New entry').click(); await editor.fill('Fictional diary: A letter arrived later that day.'); await button(page, 'Save entry').click();
  await link(page, 'Home').click();
  const calendar = page.getByRole('region', { name: 'Your calendar' });
  await expect(calendar.getByRole('link', { name: /2 saved/ })).toBeVisible();
  await capture(page, info, 'calendar');
  await calendar.getByRole('link', { name: /2 saved/ }).click();
  await expect(page.getByRole('navigation', { name: 'Entries on this date' })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Diary pages', exact: true }).getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(page.locator('.original-prose')).toHaveText(original);
  const selected = new URL(page.url()).searchParams.get('entry');
  await page.reload(); await expect(page.locator('.original-prose')).toHaveText(original);
  expect(new URL(page.url()).searchParams.get('entry')).toBe(selected);
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('All files keeps search local, restores filters, and opens saved stories and book without processing', async ({ page }, info) => {
  await page.goto('/files?workspace=sample'); await expect(page.locator('.file-card')).toHaveCount(7);
  await capture(page, info, 'files');
  await page.getByRole('button', { name: /^Stories/ }).click();
  await button(page, 'Filter files').click();
  await page.getByRole('combobox', { name: 'Story style', exact: true }).selectOption('fantasy');
  await page.getByRole('combobox', { name: 'Saved language', exact: true }).selectOption('hi-IN');
  await page.getByRole('tab', { name: 'Search', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Search your files', exact: true });
  await search.fill('A Knock in Reply'); await expect(page.locator('.file-card')).toHaveCount(1);
  expect(new URL(page.url()).searchParams.has('query')).toBe(false); expect(page.url()).not.toContain('Knock');
  await page.locator('.file-card').click(); await expect(page).toHaveURL(/\/diary\?.*view=story/u); await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await page.goBack(); await button(page, 'Search files').click(); await expect(search).toHaveValue('A Knock in Reply');
  await button(page, 'Clear filters').click(); await button(page, 'View results').click();
  await page.getByRole('button', { name: /^Books/ }).click(); await expect(page.locator('.file-card')).toHaveCount(1);
  await page.locator('.file-card').click(); await expect(page.getByRole('navigation', { name: 'Chapters', exact: true }).getByRole('link')).toHaveCount(2);
});

test('Hindi interface labels and dates persist without translating saved writing or service selections', async ({ page }, info) => {
  await page.goto('/today?start=writing');
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await button(page, 'Save entry').click(); await page.getByRole('heading', { name: 'Saved entry' }).waitFor();
  await page.getByRole('combobox', { name: 'Interface language', exact: true }).selectOption('hi');
  await expect(page.getByRole('heading', { name: 'सहेजी गई प्रविष्टि', exact: true })).toBeVisible();
  await expect(page.locator('.original-prose')).toHaveText(original);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await page.reload(); await expect(page.getByRole('combobox', { name: 'इंटरफ़ेस की भाषा', exact: true })).toHaveValue('hi');
  // A single Save gives the page a canonical saved-entry URL, including after reload.
  expect(new URL(page.url()).searchParams.has('entry')).toBe(true);
  await expect(page.locator('.original-prose')).toHaveText(original);
  await capture(page, info, 'hindi-writer');
  await link(page, 'होम').click(); await expect(page.getByRole('heading', { name: 'आपके दिन, आपके पास।' })).toBeVisible();
  await capture(page, info, 'hindi-calendar');
  await page.getByRole('combobox', { name: 'इंटरफ़ेस की भाषा', exact: true }).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Your days, kept close.' })).toBeVisible();
});

test('the account menu keeps writer identity separate from paid operator capabilities', async ({ page }) => {
  await page.route('**/api/v1/capabilities', async route => {
    const response = await route.fetch(); const capabilities = await response.json();
    await route.fulfill({ response, json: { ...capabilities, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [], access: { operatorLoginAvailable: true, authenticated: true, displayName: 'fictional-reader' } } });
  });
  await page.goto('/home');
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  const session = await (await page.request.get('/auth/session')).json();
  await expect(page.locator('.account-display-name')).toHaveText(session.account.displayName);
  await expect(link(page, 'Operator access')).toHaveCount(0);
  await expect(link(page, 'Manage processing access')).toBeVisible();
  await expect(link(page, 'Account settings')).toBeVisible();
  await link(page, 'Account settings').click(); await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
});
