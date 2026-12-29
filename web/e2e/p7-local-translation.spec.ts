import { expect, test } from '@playwright/test';

// All processing is intercepted with fictional material. Local edits must add no POST.
for (const width of [320, 390, 1440]) {
  test(`P7 saved translation can be reviewed and corrected without live services at ${width}px`, async ({ page, baseURL }, info) => {
    await page.setViewportSize({ width, height: 900 });
    let restricted = false, storyPosts = 0, translationPosts = 0, unexpected = 0;
    const errors: string[] = [];
    const source = 'Mira narrowed her eyes at the lantern. She did not open the blue door.';
    const providerText = 'Mira ने लालटेन को देखा। उसने नीला दरवाज़ा नहीं खोला।';
    const correction = 'मीरा ने आँखें सिकोड़कर लालटेन को देखा। उसने नीला दरवाज़ा नहीं खोला।';
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const request = route.request();
      if (new URL(request.url()).origin !== new URL(baseURL!).origin || !['GET', 'HEAD'].includes(request.method())) { unexpected++; return route.abort(); }
      return route.continue();
    });
    await page.route('**/api/v1/capabilities', async route => {
      const capabilities = await (await route.fetch()).json();
      await route.fulfill({ json: { ...capabilities, serverProfile: 'sarvam', mode: restricted ? 'restricted' : 'sarvam',
        access: { operatorLoginAvailable: false, authenticated: !restricted }, allowedOperations: restricted ? [] : ['stories', 'translations'],
        story: { provider: 'sarvam', model: 'sarvam-105b', available: !restricted } } });
    });
    await page.route('**/api/v1/stories', route => {
      storyPosts++;
      return route.fulfill({ json: { title: 'Fictional lantern review', scene: source,
        proposal: { bookTitle: 'Fictional Lanterns', alias: 'Mira', detail: null, recap: 'The blue door stayed closed.', thread: null } },
      headers: { 'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
    });
    await page.route('**/api/v1/translations', route => {
      translationPosts++;
      return route.fulfill({ json: { title: 'लालटेन की समीक्षा', text: providerText }, headers: { 'X-Provider': 'sarvam', 'X-Model': 'mayura:v1', 'X-Operation-Id': route.request().headers()['idempotency-key'] } });
    });
    await page.goto('/today');
    await page.getByRole('textbox', { name: 'World setting', exact: true }).fill('A fictional city of lanterns.');
    await page.getByRole('button', { name: 'Use my world', exact: true }).click();
    await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill('Fictional fixture: I did not open the blue door.');
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save entry', exact: true }).click();
    await page.getByText('Entry saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Twist this', exact: true }).click();
    await page.getByRole('button', { name: 'Create story', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Fictional lantern review' })).toBeVisible();
    await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    await expect(page.locator('.story-prose')).toHaveText(providerText);
    restricted = true; await page.reload();
    await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
    const editor = page.getByRole('region', { name: 'Edit saved translation', exact: true });
    await expect(editor.getByRole('region', { name: 'Source story', exact: true })).toContainText(source);
    const field = page.getByRole('textbox', { name: 'Hindi translation', exact: true });
    await expect(field).toBeFocused(); await field.fill(correction);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Edit saved translation', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
    await expect(field).toHaveValue(providerText); await field.fill(correction);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath(`local-review-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Save local changes', exact: true }).click();
    await expect(page.getByText('Translation changes saved in this browser. No credits used.', { exact: true })).toBeVisible();
    await expect(page.locator('.story-prose')).toHaveText(correction);
    await page.getByText('About this translation · edited locally', { exact: true }).click();
    await expect(page.getByText(/Translated with Sarvam.*Edited locally/)).toBeVisible();
    await page.reload(); await page.getByRole('button', { name: 'Read in Hindi', exact: true }).click();
    await expect(page.locator('.story-prose')).toHaveText(correction);
    await page.getByRole('button', { name: 'Edit saved translation', exact: true }).click();
    await page.getByText('Original provider translation', { exact: true }).click();
    await expect(editor.locator('details')).toContainText(providerText);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath(`local-saved-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Show original story', exact: true }).click();
    await expect(page.locator('.story-prose')).toHaveText(source);
    expect(storyPosts).toBe(1); expect(translationPosts).toBe(1); expect(unexpected).toBe(0); expect(errors).toEqual([]);
  });
}
