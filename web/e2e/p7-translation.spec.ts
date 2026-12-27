import { expect, test } from '@playwright/test';

// Fictional responses intercepted in the browser. No processing POST reaches a provider or server.
for (const width of [390, 1440]) {
  test(`P7 paid translation failure pauses the fictional reader at ${width}px`, async ({ page, baseURL }, info) => {
    await page.setViewportSize({ width, height: 900 });
    let restricted = false, storyPosts = 0, translationPosts = 0, external = 0, unexpectedPosts = 0;
    const errors: string[] = [];
    await page.route('**/*', route => {
      const request = route.request();
      if (new URL(request.url()).origin !== new URL(baseURL!).origin) { external++; return route.abort(); }
      if (!['GET', 'HEAD'].includes(request.method())) { unexpectedPosts++; return route.abort(); }
      return route.continue();
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/v1/capabilities', async route => {
      const capabilities = await (await route.fetch()).json();
      await route.fulfill({ json: { ...capabilities, serverProfile: 'sarvam', mode: restricted ? 'restricted' : 'sarvam',
        access: { operatorLoginAvailable: false, authenticated: !restricted }, allowedOperations: restricted ? [] : ['stories', 'translations'],
        story: { provider: 'sarvam', model: 'sarvam-105b', available: !restricted } } });
    });
    await page.route('**/api/v1/stories', route => {
      storyPosts++;
      return route.fulfill({ json: { title: 'Fictional lantern story', scene: 'The fictional traveller kept a lantern by the window.',
        proposal: { bookTitle: 'Fictional Lanterns', alias: 'The Traveller', detail: null, recap: 'A lantern stayed by the window.', thread: null } },
      headers: { 'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
    });
    await page.route('**/api/v1/translations', route => {
      translationPosts++;
      return route.fulfill({ status: 503, json: { code: 'PROVIDER_REQUEST_REJECTED', message: 'The provider rejected this request. Processing is paused for operator review; your saved writing remains available.',
        retryable: false, operationId: route.request().headers()['idempotency-key'] } });
    });
    await page.goto('/today');
    await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A fictional city of lanterns.');
    await page.getByRole('button', { name: 'Use my world', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional fixture: I left a lantern by the window.');
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click();
    await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Twist this', exact: true }).click();
    await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Fictional lantern story', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText(/paused for operator review/);
    await expect(page.getByRole('button', { name: 'Read in Hindi', exact: true })).toBeDisabled();
    await expect(page.getByText('Translation is paused for review. Your saved story remains readable.', { exact: true })).toBeVisible();
    await expect(page.locator('.story-prose')).toHaveText('The fictional traveller kept a lantern by the window.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`paused-${width}.png`), fullPage: true });
    restricted = true; await page.reload();
    await expect(page.getByText('Translation is unavailable in this session. Your saved story remains readable.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Read in Hindi', exact: true })).toBeDisabled();
    await expect(page.locator('.story-prose')).toHaveText('The fictional traveller kept a lantern by the window.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`restricted-${width}.png`), fullPage: true });
    expect(storyPosts).toBe(1); expect(translationPosts).toBe(1);
    expect(external).toBe(0); expect(unexpectedPosts).toBe(0); expect(errors).toEqual([]);
  });
}
