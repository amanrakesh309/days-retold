import { expect, test, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test.use({ storageState: { cookies: [], origins: [] } });
const PASSWORD = 'A fictional browser account passphrase 2026!';
const name = () => `writer_${randomUUID().slice(0, 8)}`;
async function register(page: Page, username: string, displayName: string) {
  await page.goto('/register');
  await page.getByLabel('Your name', { exact: true }).fill(displayName);
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
}
async function logout(page: Page) {
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out of account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to Days Retold' })).toBeVisible();
}
test('anonymous personal routes require login while the fictional sample needs no account or processing', async ({ page }) => {
  const posts: string[] = []; page.on('request', request => { if (request.method() === 'POST') posts.push(new URL(request.url()).pathname); });
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: 'Sign in to Days Retold' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'What stayed with you today?', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
  await page.getByRole('link', { name: 'Read the sample', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  expect(posts).toEqual([]);
});
test('registration, failed login and logout use actual server sessions without granting operator access', async ({ page }) => {
  const username = name(); await register(page, username, 'Fictional New Writer');
  const before = await (await page.request.get('/auth/session')).json();
  expect(before.account.username).toBe(username);
  expect((await (await page.request.get('/api/v1/capabilities')).json()).access.authenticated).toBe(false);
  await logout(page);
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill('A fictional incorrect passphrase');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('The username or password is incorrect.');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
  expect((await (await page.request.get('/auth/session')).json()).account.id).toBe(before.account.id);
});
test('switching writers preserves each local diary and never shows the previous original', async ({ page }) => {
  const alice = name(), bob = name();
  await register(page, alice, 'Fictional Alice');
  await page.goto('/today'); await page.getByRole('button', { name: 'Skip and start writing' }).click();
  const original = 'Fictional Alice left a lantern at Blue Door.';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Saved entry', exact: true })).toBeVisible();
  await logout(page); await register(page, bob, 'Fictional Bob');
  await expect(page.getByText(original, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No entries yet' })).toBeVisible();
  await logout(page);
  await page.getByLabel('Username', { exact: true }).fill(alice);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('link', { name: new RegExp('Fictional Alice left a lantern') })).toBeVisible();
});

for (const width of [320, 390, 430, 768, 1440]) {
  test(`sign-in and registration fit ${width}px and stay usable at CSS 200 percent zoom`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/login', '/register']) {
      await page.goto(route); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByLabel('Username', { exact: true })).toBeEnabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath(`${route.slice(1)}-${width}.png`), fullPage: true, animations: 'disabled' });
      await page.getByLabel('Username', { exact: true }).focus(); await page.keyboard.type('fictional_keyboard');
      await page.keyboard.press('Tab'); await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
      await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath(`${route.slice(1)}-${width}-zoom.png`), fullPage: true, animations: 'disabled' });
      await page.evaluate(() => { document.documentElement.style.zoom = ''; });
    }
  });
}
