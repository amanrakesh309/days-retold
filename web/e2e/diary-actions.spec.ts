import { expect, test, type Page } from '@playwright/test';

const original = 'Fictional diary: I left a note beside Blue Door.\nI did not open the door.';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
async function openDiary(page: Page) {
  await page.goto('/today?start=writing');
  await page.getByRole('textbox', { name: 'What stayed with you today?', exact: true }).fill(original);
  await button(page, 'Save entry').click(); await link(page, 'Diary').click();
  await expect(page.getByRole('article', { name: 'Saved original' })).toContainText(original);
  await link(page, 'Make a book chapter').waitFor();
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
});

test('Diary groups entry actions, anchors its primary chapter action below the words and uses a secondary plus at every size', async ({ page }, info) => {
  await openDiary(page);
  const article=page.getByRole('article',{name:'Saved original'}), actions=article.getByRole('group',{name:'Entry actions',exact:true});
  await expect(actions.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  await expect(actions.getByRole('link',{name:'Twist this',exact:true})).toBeVisible();
  await expect(actions.getByRole('button',{name:'Delete',exact:true})).toBeVisible();
  await expect(link(page,'Twist this')).toHaveCount(1);
  const chapter=link(page,'Make a book chapter'), write=link(page,'Write today');
  await expect(write).toHaveText('');await expect(write).toHaveCSS('backdrop-filter','none');
  await expect(chapter).toHaveCSS('backdrop-filter','blur(12px)');
  for (const width of [320,390,430,768,1440,1920]) {
    await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    for (const action of [button(page,'Edit'),link(page,'Twist this'),button(page,'Delete'),write,chapter]) {
      const box=(await action.boundingBox())!;expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);
    }
    const footer=(await article.locator('.diary-entry-footer').boundingBox())!, cta=(await chapter.boundingBox())!, prose=(await article.locator('.original-prose').boundingBox())!;
    expect(cta.y).toBeGreaterThanOrEqual(prose.y+prose.height);expect(Math.abs(cta.x+cta.width-footer.x-footer.width)).toBeLessThan(2);
    expect(Math.abs(cta.y+cta.height-footer.y-footer.height)).toBeLessThan(2);
    await page.screenshot({path:info.outputPath(`diary-actions-${width}.png`),fullPage:true,animations:'disabled'});
  }
  await write.hover();await expect(write).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(page.getByRole('tooltip')).toContainText('Open your current draft');
  await page.keyboard.press('Escape');await write.click();await expect(page.getByRole('textbox',{name:'What stayed with you today?',exact:true})).toBeVisible();
});

test('the relocated Edit, Twist and Delete keep review, cancellation and return focus on the same original', async ({ page }) => {
  await openDiary(page);const article=page.getByRole('article',{name:'Saved original'});
  await button(page,'Edit').click();await expect(page.getByRole('textbox',{name:'What stayed with you today?',exact:true})).toHaveValue(original);
  await button(page,'Cancel edit').click();await expect(button(page,'Edit')).toBeFocused();
  await link(page,'Twist this').click();await expect(page.getByRole('textbox',{name:'Words to retell',exact:true})).toHaveValue(original);
  await link(page,'Back to diary').click();await expect(link(page,'Twist this')).toBeFocused();
  await button(page,'Delete').click();const dialog=page.getByRole('dialog',{name:'Delete this entry?',exact:true});
  await expect(dialog.getByRole('button',{name:'Cancel',exact:true})).toBeFocused();await page.keyboard.press('Escape');
  await expect(button(page,'Delete')).toBeFocused();await expect(article).toContainText(original);
  await link(page,'Make a book chapter').click();await expect(page.getByRole('textbox',{name:'Words to retell',exact:true})).toHaveValue(original);
  await expect(button(page,'Create story')).toBeVisible();await link(page,'Back to diary').click();await expect(link(page,'Make a book chapter')).toBeFocused();
});

test('the action group and secondary plus stay accessible in Hindi and at 200 percent zoom', async ({ page }, info) => {
  await openDiary(page);await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');
  const actions=page.getByRole('group',{name:'प्रविष्टि के विकल्प',exact:true});await expect(actions).toBeVisible();
  await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const plus=page.locator('.diary-write-action');await expect(plus).toHaveAccessibleName('आज लिखें');
  await expect(page.locator('.original-prose')).toHaveText(original);
  await button(page,'किताब के अध्यायों के बारे में').click();
  const help=page.getByRole('tooltip');await expect(help).toContainText('एक अध्याय काफ़ी है');
  const helpBox=(await help.boundingBox())!;expect(helpBox.x).toBeGreaterThanOrEqual(0);expect(helpBox.x+helpBox.width).toBeLessThanOrEqual(768);
  expect(helpBox.y).toBeGreaterThanOrEqual(0);expect(helpBox.y+helpBox.height).toBeLessThanOrEqual(900);
  await page.screenshot({path:info.outputPath('diary-actions-hindi-zoom.png'),fullPage:true,animations:'disabled'});
});

test('chapter guidance appears only on hover or focus and leaves the page and primary action in place', async ({page},info) => {
  await openDiary(page);
  const helpText='Create a fantasy retelling, then review and confirm it. One chapter is enough to start your book. Dry comedy stays in Diary.';
  const trigger=button(page,'About book chapters'), chapter=link(page,'Make a book chapter'), article=page.getByRole('article',{name:'Saved original'});
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});await expect(page.getByText(helpText,{exact:true})).toHaveCount(0);
    const before=(await article.boundingBox())!, actionBefore=(await chapter.boundingBox())!;
    await trigger.hover();const popup=page.getByRole('tooltip');await expect(popup).toHaveText(helpText);
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    const box=(await popup.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(900);
    const after=(await article.boundingBox())!;expect(after.height).toBe(before.height);expect((await chapter.boundingBox())!.y-after.y).toBe(actionBefore.y-before.y);
    await popup.hover();await expect(popup).toBeVisible();await page.screenshot({path:info.outputPath(`chapter-info-${width}.png`),fullPage:true,animations:'disabled'});
    await page.mouse.move(0,0);await expect(popup).toHaveCount(0);
  }
  await trigger.focus();await expect(page.getByRole('tooltip')).toHaveText(helpText);await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);await expect(trigger).toBeFocused();
  await page.keyboard.press('Tab');await expect(chapter).toBeFocused();
});

test.describe('touch chapter guidance',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('the info button toggles on tap and dismisses outside without creating a chapter',async({page})=>{
    await openDiary(page);const trigger=button(page,'About book chapters');
    await trigger.tap();await expect(page.getByRole('tooltip')).toContainText('One chapter is enough');
    await trigger.tap();await expect(page.getByRole('tooltip')).toHaveCount(0);
    await trigger.tap();await expect(page.getByRole('tooltip')).toBeVisible();
    await page.getByRole('heading',{name:'Saved entry',exact:true}).tap();await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(link(page,'Make a book chapter')).toBeVisible();await expect(page.locator('.original-prose')).toHaveText(original);
  });
});
