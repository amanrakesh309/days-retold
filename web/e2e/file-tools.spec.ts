import { expect, test, type Page, type TestInfo } from '@playwright/test';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
});
async function capture(page: Page, info: TestInfo, name: string, modal = false) {
  await page.mouse.move(0,0);
  for (const width of [320,390,430,768,1440,1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (modal) {
      const box = (await page.locator('.file-tools-backdrop').boundingBox())!;
      expect(box.x).toBe(0); expect(box.y).toBe(0); expect(box.width).toBe(width); expect(box.height).toBe(900);
      const footer=(await page.locator('.file-tools-footer').boundingBox())!;
      expect(footer.y+footer.height).toBeLessThanOrEqual(900);
    } else {
      const height=await page.evaluate(()=>Math.ceil(document.documentElement.scrollHeight));
      if(height>900) await page.setViewportSize({width,height});
    }
    await page.screenshot({path:info.outputPath(`${name}-${width}.png`),fullPage:false,animations:'disabled'});
  }
}

test('compact archive icons open full-page search, filters and sort with live local results', async ({ page }, info) => {
  await page.goto('/files?workspace=sample'); await expect(page.locator('.file-card')).toHaveCount(7);
  await expect(page.getByRole('searchbox')).toHaveCount(0); await expect(page.getByRole('combobox',{name:'Story style',exact:true})).toHaveCount(0);
  for(const name of ['Search files','Filter files','Sort files']) {
    const box=(await button(page,name).boundingBox())!; expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(button(page,name)).toHaveAttribute('aria-haspopup','dialog');
  }
  await capture(page,info,'compact-files');
  await button(page,'Search files').click();
  const search=page.getByRole('searchbox',{name:'Search your files',exact:true}); await expect(search).toBeFocused();
  await capture(page,info,'file-search',true);
  await search.fill('A Knock in Reply'); await expect(page.locator('.file-card')).toHaveCount(1);
  expect(page.url()).not.toContain('Knock');expect(new URL(page.url()).searchParams.has('query')).toBe(false);
  await page.getByRole('tab',{name:'Filters',exact:true}).click();
  await page.getByRole('combobox',{name:'Story style',exact:true}).selectOption('fantasy');
  await page.getByRole('combobox',{name:'Saved language',exact:true}).selectOption('hi-IN');
  await capture(page,info,'file-filters',true);
  await button(page,'View results').click(); await expect(button(page,'Search files')).toBeFocused();
  await expect(button(page,'Filter files')).toHaveAccessibleDescription(/2 filters active/);
  await button(page,'Sort files').click();
  await expect(page.getByRole('radio',{name:'Newest first',exact:true})).toBeFocused();
  await button(page,'Clear filters').click();
  await page.getByRole('radio',{name:'Oldest first',exact:true}).check();
  const dates=await page.locator('.file-card time').evaluateAll(elements=>elements.map(element=>element.getAttribute('datetime')));
  expect(dates).toEqual([...dates].sort());
  await capture(page,info,'file-sort',true);
  await button(page,'View results').click(); await expect(button(page,'Sort files')).toBeFocused();
  await expect(button(page,'Sort files')).toHaveAccessibleDescription(/Oldest first/);
});

test('search supports Enter, Escape, keyboard tabs and browser return without exposing private words in URLs', async ({ page }) => {
  await page.goto('/files?workspace=sample'); await button(page,'Search files').click();
  const search=page.getByRole('searchbox',{name:'Search your files',exact:true});
  await search.fill('A Knock in Reply'); await search.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0); await expect(button(page,'Search files')).toBeFocused();
  await page.locator('.file-card').click(); await expect(page).toHaveURL(/\/diary\?.*view=story/u); await expect(page.getByRole('heading',{name:'A Knock in Reply',exact:true})).toBeVisible();
  await page.goBack(); await button(page,'Search files').click(); await expect(search).toHaveValue('A Knock in Reply');
  await button(page,'Clear search').click(); await expect(search).toBeFocused(); await search.press('Escape');
  await expect(button(page,'Search files')).toBeFocused();
  await button(page,'Filter files').click();
  const filters=page.getByRole('tab',{name:'Filters',exact:true});await filters.focus();await filters.press('ArrowRight');
  await expect(page.getByRole('tab',{name:'Sort',exact:true})).toBeFocused();
  await page.keyboard.press('Home');await expect(page.getByRole('tab',{name:'Search',exact:true})).toBeFocused();
  const view=button(page,'View results');await view.focus();await page.keyboard.press('Tab');await expect(button(page,'Close file tools')).toBeFocused();
  await page.keyboard.press('Shift+Tab');await expect(view).toBeFocused();
  await page.keyboard.press('Escape');await expect(button(page,'Filter files')).toBeFocused();
});

test('Hindi tool labels and responsive panels preserve the original story names at 200% zoom', async ({ page },info) => {
  await page.goto('/files?workspace=sample');await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');
  await button(page,'फ़ाइलें खोजें').click();
  await expect(page.getByRole('searchbox',{name:'अपनी फ़ाइलों में खोजें',exact:true})).toBeFocused();
  await page.getByRole('searchbox',{name:'अपनी फ़ाइलों में खोजें',exact:true}).fill('A Knock in Reply');
  await expect(page.getByRole('heading',{name:'A Knock in Reply',exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:900});
  await page.screenshot({path:info.outputPath('hindi-file-search-390.png'),fullPage:false,animations:'disabled'});
  await page.getByRole('tab',{name:'फ़िल्टर',exact:true}).click();
  await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const close=(await button(page,'फ़ाइलों के विकल्प बंद करें').boundingBox())!;expect(close.x+close.width).toBeLessThanOrEqual(768);
  const view=(await button(page,'नतीजे देखें').boundingBox())!;expect(view.y+view.height).toBeLessThanOrEqual(900);
  await page.screenshot({path:info.outputPath('hindi-file-filters-zoom.png'),fullPage:false,animations:'disabled'});
  await page.evaluate(()=>{document.body.style.zoom='';});await button(page,'नतीजे देखें').click();
  await expect(page.getByRole('heading',{name:'A Knock in Reply',exact:true})).toBeVisible();
});
