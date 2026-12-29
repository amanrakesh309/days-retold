import { expect, test } from '@playwright/test';

test('diary page turns retain drafts, reopen after reload, and save only on request', async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
  await page.goto('/today?start=writing');
  const editor = page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });
  const pager = page.getByRole('navigation', { name: 'Diary pages', exact: true });
  const previous = pager.getByRole('button', { name: 'Previous', exact: true });
  const next = pager.getByRole('button', { name: 'Next', exact: true });
  const words = 'Fictional diary: I waited by Blue Door and left it closed.';
  await editor.fill(words);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.locator('.ruled-entry')).toHaveText(words);
  await expect(previous).toBeDisabled();
  await expect(next).toBeDisabled();
  const controls=page.locator('.saved-entry-controls');
  await expect(controls.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  await expect(controls.getByRole('link',{name:'Twist this',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Twist this',exact:true})).toHaveCount(1);
  await controls.getByRole('button',{name:'New entry',exact:true}).click(); await expect(editor).toHaveValue('');
  await expect(editor).toBeFocused();
  await expect(next).toBeDisabled();
  const draftUrl = page.url(); expect(new URL(draftUrl).searchParams.has('draft')).toBe(true);
  const draftWords = 'Fictional unfinished page: the letter stayed in my pocket.';
  await editor.fill(draftWords); await previous.click();
  await expect(page.locator('.ruled-entry')).toHaveText(words);
  await next.click(); await expect(editor).toHaveValue(draftWords);
  await page.reload(); await expect(editor).toHaveValue(draftWords);
  await page.getByRole('link', { name: 'All files', exact: true }).click();
  await expect(page.locator('.file-card')).toHaveCount(1);
  await page.goto(draftUrl); await expect(editor).toHaveValue(draftWords);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await expect(page.locator('.ruled-entry')).toHaveText(draftWords);
  await expect(next).toBeDisabled();
  await page.getByRole('button',{name:'New entry',exact:true}).click(); await expect(editor).toHaveValue('');
  await previous.click(); await expect(page.locator('.ruled-entry')).toHaveText(draftWords);
  await previous.click(); await expect(page.locator('.ruled-entry')).toHaveText(words);
  await expect(previous).toBeDisabled();
});

test('page-turn labels and help follow the Hindi interface without changing saved words', async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
  await page.goto('/today?start=writing');
  const words = 'Fictional fixture: Blue Door was not open. दरवाज़ा नहीं खुला।';
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(words);
  await page.getByRole('button', { name: 'Save entry', exact: true }).click();
  await page.getByRole('combobox', { name: 'Interface language', exact: true }).selectOption('hi');
  const pager = page.getByRole('navigation', { name: 'डायरी के पन्ने', exact: true });
  const next = pager.getByRole('button', { name: 'अगला', exact: true });
  await expect(next).toBeDisabled();
  await expect(next).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const newEntry=page.locator('.saved-entry-controls').getByRole('button',{name:'नई प्रविष्टि',exact:true});
  await newEntry.hover(); await expect(page.getByRole('tooltip')).toBeVisible();
  await newEntry.click();
  await expect(page.getByRole('textbox', { name: 'आज की कौन-सी बात याद रह गई?', exact: true })).toHaveValue('');
  await pager.getByRole('button', { name: 'पिछला', exact: true }).click();
  await expect(page.locator('.ruled-entry')).toHaveText(words);
});

test('saved notebook groups its quiet actions by Edit across phone and desktop widths',async({page,baseURL},info)=>{
  await page.route('**/*',route=>{expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);expect(['GET','HEAD']).toContain(route.request().method());return route.continue();});
  await page.goto('/today?start=writing');
  await page.getByRole('textbox',{name:'What stayed with you today?',exact:true}).fill('Fictional layout fixture: Blue Door stayed closed.');
  await page.getByRole('button',{name:'Save entry',exact:true}).click();
  const header=page.locator('.saved-entry-heading'),controls=header.locator('.saved-entry-controls');
  for(const width of [320,390,768,1117,1440]){
    await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));
    await expect(header.getByRole('heading',{name:'Saved entry',exact:true})).toBeVisible();
    for(const action of [controls.getByRole('button',{name:'Edit',exact:true}),controls.getByRole('link',{name:'Twist this',exact:true}),controls.getByRole('button',{name:'New entry',exact:true})]){
      await expect(action).toBeVisible();await expect(action).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
      const rect=(await action.boundingBox())!;expect(rect.height).toBeGreaterThanOrEqual(44);expect(rect.x).toBeGreaterThanOrEqual(0);expect(rect.x+rect.width).toBeLessThanOrEqual(width);
    }
    await expect(page.getByRole('button',{name:'New entry',exact:true})).toHaveCount(1);
    await expect(page.getByRole('button',{name:'Next',exact:true})).toBeDisabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath(`notebook-actions-${width}.png`),fullPage:true,animations:'disabled'});
  }
});
