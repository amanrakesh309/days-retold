import { expect, test, type Page, type TestInfo } from '@playwright/test';
const original = 'Fictional diary: I left a note beside Blue Door.\nI did not open the door.\nमैंने दरवाज़ा नहीं खोला।';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET','HEAD']).toContain(route.request().method());
    return route.continue();
  });
});
async function save(page: Page) {
  await page.goto('/today?start=writing');
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await button(page, 'Save entry').click(); await page.getByRole('heading', { name: 'Saved entry', exact: true }).waitFor();
}
async function capture(page: Page, info: TestInfo, name: string) {
  await page.keyboard.press('Escape'); await page.mouse.move(0,0);
  for (const width of [320,390,430,768,1440,1920]) {
    await page.setViewportSize({width,height:900}); await page.evaluate(() => window.scrollTo(0,0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Capture one compositor frame; beyond-viewport tiling can repeat the top strip in software Chromium.
    const contentHeight = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
    if (contentHeight > 900) await page.setViewportSize({width,height:contentHeight});
    await page.screenshot({path:info.outputPath(`${name}-${width}.png`),fullPage:false,animations:'disabled'});
  }
}

test('saved words use ruled paper, no duplicate Today shortcut and compact Edit controls', async ({ page }, info) => {
  await save(page);
  await expect(page.locator('.date-tabs a')).toHaveCount(1);
  await expect(link(page,'Today')).toHaveCount(1);
  await expect(page.locator('.binding-ring')).toHaveCount(6);
  await expect(page.locator('.entry-editor .local-explanation')).toHaveCount(0);
  await expect(page.locator('.date-tabs a[aria-current="date"]')).toHaveCount(1);
  await expect(page.locator('.writing-spread .date-line')).toHaveCount(0);
  await expect(page.locator('.save-status.saved')).toHaveCount(0);
  await expect(page.locator('.entry-editor > [role="status"]')).toHaveClass('sr-only');
  await expect(page.locator('.ruled-entry')).toHaveText(original);
  await expect(page.locator('.ruled-entry')).toHaveCSS('line-height','32px');
  expect(await page.locator('.ruled-entry').evaluate(element => getComputedStyle(element).backgroundImage)).toContain('linear-gradient');
  expect(await page.locator('.writing-spread').evaluate(element => getComputedStyle(element).backgroundImage)).toContain('url(');
  await expect(page.locator('.saved-entry-controls').getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  await expect(link(page,'Done')).toHaveCount(0);
  await expect(page.locator('.saved-entry-actions').getByRole('link',{name:'Done',exact:true})).toHaveCount(0);
  for (const control of [button(page,'Edit'),button(page,'New entry'),link(page,'Twist this')]) {
    await expect(control).toHaveCSS('text-decoration-line','underline');
    await expect(control).toHaveCSS('border-top-width','0px');
    const box=(await control.boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);
  }
  await capture(page,info,'saved-paper');
  await button(page,'Edit').click(); const editor=page.getByRole('textbox',{name:'What stayed with you today?',exact:true});
  await expect(editor).toHaveValue(original); await expect(editor).toHaveCSS('line-height','32px');
  await capture(page,info,'editing-paper');
  await button(page,'Cancel edit').click(); await expect(page.locator('.ruled-entry')).toHaveText(original);
  await link(page,'Diary').click(); await expect(page.getByRole('article',{name:'Saved original'})).toContainText('I did not open the door.');
});

test('hover explains actions without dispatch, keeps secondary actions transparent and supports keyboard dismissal', async ({ page }, info) => {
  await save(page); await page.setViewportSize({width:1440,height:900});
  const next=button(page,'New entry'); await next.hover();
  const hint=page.getByRole('tooltip'); await expect(hint).toContainText('Start a blank entry');
  await expect(next).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(hint).toHaveCSS('border-radius','18px');
  await expect(page.locator('.ruled-entry')).toHaveText(original);
  await page.mouse.move(0,0); await expect(hint).toHaveCount(0);
  await next.hover(); await expect(hint).toBeVisible();
  await hint.hover(); await expect(hint).toBeVisible();
  await page.keyboard.press('Escape'); await expect(hint).toHaveCount(0);
  await button(page,'Edit').click();
  const saveAction=button(page,'Save changes'); await saveAction.hover(); await expect(hint).toContainText('Save your revised words');
  expect(await saveAction.evaluate(element => getComputedStyle(element).backgroundImage)).toContain('linear-gradient');
  await expect(saveAction).toHaveCSS('backdrop-filter','blur(12px)');
  const box=(await hint.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(1440);
  await page.screenshot({path:info.outputPath('save-explanation-1440.png'),fullPage:true,animations:'disabled'});
  await page.keyboard.press('Escape'); await button(page,'Cancel edit').click(); await page.mouse.move(0,0); await page.keyboard.press('Tab'); await button(page,'Edit').focus();
  await expect(hint).toContainText('Revise a local copy.');
  const id=await hint.getAttribute('id');expect((await button(page,'Edit').getAttribute('aria-describedby'))?.split(' ')).toContain(id);
  await page.keyboard.press('Escape'); await expect(hint).toHaveCount(0);await expect(button(page,'Edit')).toBeFocused();
});

test('Hindi help preserves the original words and secondary confirmations use underlined text', async ({ page }, info) => {
  await save(page); await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');
  await expect(page.getByRole('heading',{name:'सहेजी गई प्रविष्टि',exact:true})).toBeVisible();
  await expect(page.locator('.ruled-entry')).toHaveText(original);
  await button(page,'नई प्रविष्टि').hover();await expect(page.getByRole('tooltip')).toContainText('एक नई खाली प्रविष्टि शुरू करें');
  await capture(page,info,'hindi-paper');
  await page.getByRole('combobox',{name:'इंटरफ़ेस की भाषा',exact:true}).selectOption('en');
  await link(page,'Settings').click(); await button(page,'Clear my diary').click();
  const cancel=page.getByRole('dialog',{name:'Clear this diary?',exact:true}).getByRole('button',{name:'Cancel',exact:true});
  await expect(cancel).toHaveCSS('text-decoration-line','underline');await expect(cancel).toHaveCSS('border-top-width','0px');
  await cancel.hover();await expect(page.getByRole('tooltip')).toContainText('without applying its changes');
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await link(page,'Today').click(); await button(page,'Previous').click();await expect(page.locator('.ruled-entry')).toHaveText(original);
});

test('hover help stays in the viewport at 200% CSS zoom and can be reopened after scrolling', async ({ page }) => {
  await save(page);await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  const edit=button(page,'Edit');await edit.hover();await expect(page.getByRole('tooltip')).toBeVisible();
  const bounds=(await page.getByRole('tooltip').boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(768);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.mouse.move(0,0);await page.keyboard.press('Escape');await page.evaluate(()=>{document.body.style.zoom='';});
  await page.setViewportSize({width:390,height:500});await edit.hover();await expect(page.getByRole('tooltip')).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await expect(page.getByRole('tooltip')).toHaveCount(0);
  await edit.hover();await expect(page.getByRole('tooltip')).toBeVisible();
});

test('reader controls use glass primaries and transparent secondary links and explain translation without sending it', async ({ page }) => {
  await page.goto('/sample');
  const listen=button(page,'Listen');await listen.hover();
  expect(await listen.evaluate(element => getComputedStyle(element).backgroundImage)).toContain('linear-gradient');
  await expect(page.getByRole('tooltip')).toContainText('Play matching saved audio');
  const translate=button(page,'Read in Hindi');await translate.hover();
  await expect(translate).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(page.getByRole('tooltip')).toContainText('translate this title and story');
  await expect(button(page,'Show original story')).toHaveCount(0);
});
