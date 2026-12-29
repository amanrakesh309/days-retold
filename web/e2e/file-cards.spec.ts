import { expect, test, type Page, type TestInfo } from '@playwright/test';
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
test.beforeEach(async({page,baseURL})=>{
  await page.route('**/*',route=>{expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);expect(['GET','HEAD']).toContain(route.request().method());return route.continue();});
});
async function capture(page:Page,info:TestInfo,name:string,peek=false){
  await page.mouse.move(0,0);
  for(const width of [320,390,430,768,1440,1920]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(!peek){const height=await page.evaluate(()=>Math.ceil(document.documentElement.scrollHeight));if(height>900)await page.setViewportSize({width,height});}
    else{const footer=(await page.locator('.file-peek-footer').boundingBox())!;expect(footer.y+footer.height).toBeLessThanOrEqual(900);}
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>image instanceof HTMLImageElement ? image.decode().catch(()=>undefined) : Promise.resolve())));
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:info.outputPath(`${name}-${width}.png`),fullPage:false,animations:'disabled'});
  }
}

test('illustrated gallery and list use smaller titles and retain view selection after reload and reader return',async({page},info)=>{
  await page.goto('/files?workspace=sample');await expect(page.locator('.file-record')).toHaveCount(7);
  for(const title of await page.locator('.file-card h2').all()) expect(parseFloat(await title.evaluate(element=>getComputedStyle(element).fontSize))).toBeLessThanOrEqual(21);
  await expect(page.locator('.file-card-art img')).toHaveCount(7);
  await capture(page,info,'illustrated-gallery');
  await button(page,'List view').click();await expect(page.locator('.file-results')).toHaveClass(/file-results--list/u);
  await capture(page,info,'illustrated-list');
  await page.reload();await expect(button(page,'List view')).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/^Stories/u}).click();
  const selected=page.locator('.file-card').filter({has:page.getByRole('heading',{name:'A Knock in Reply',exact:true})});
  await selected.click();await expect(page).toHaveURL(/\/diary\?.*view=story/u);await expect(page.locator('.story-reader')).toBeVisible();await page.goBack();
  await expect(button(page,'List view')).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:/^Stories/u})).toHaveAttribute('aria-pressed','true');
});

test('quick story previews preserve archive position and search without navigation or processing',async({page},info)=>{
  await page.goto('/files?workspace=sample');await button(page,'List view').click();
  const location=page.url();const opener=button(page,'Preview A Knock in Reply');await opener.click();
  await expect(page.getByRole('dialog',{name:'A Knock in Reply',exact:true})).toBeVisible();expect(page.url()).toBe(location);
  await expect(page.locator('.file-peek-prose')).toContainText('Blue Door');
  await expect(button(page,'Close preview')).toBeFocused();
  await capture(page,info,'quick-file-preview',true);
  await page.keyboard.press('Escape');await expect(opener).toBeFocused();await expect(button(page,'List view')).toHaveAttribute('aria-pressed','true');
  await button(page,'Search files').click();const search=page.getByRole('searchbox',{name:'Search your files',exact:true});await search.fill('A Knock in Reply');
  await button(page,'Preview A Knock in Reply').click();await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.setViewportSize({width:1440,height:900});await page.screenshot({path:info.outputPath('preview-over-search-1440.png'),fullPage:false,animations:'disabled'});
  await page.keyboard.press('Escape');await expect(search).toHaveValue('A Knock in Reply');await expect(button(page,'Preview A Knock in Reply')).toBeFocused();
  await button(page,'Preview A Knock in Reply').click();await page.getByRole('link',{name:'Read story',exact:true}).click();await expect(page).toHaveURL(/\/diary\?.*view=story/u);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
});

test('entry cards show the title once while quick preview preserves the full saved original',async({page})=>{
  const words='Fictional fixture: A letter beside Blue Door.\nI did not open the door.\nमैंने दरवाज़ा नहीं खोला।';
  await page.goto('/today?start=writing');await page.getByRole('textbox',{name:'What stayed with you today?',exact:true}).fill(words);await button(page,'Save entry').click();await page.getByRole('heading',{name:'Saved entry',exact:true}).waitFor();
  await page.getByRole('link',{name:'All files',exact:true}).click();
  const card=page.locator('.file-record');await expect(card.locator('h2')).toHaveText(words.split('\n')[0]);await expect(card.locator('.file-preview')).not.toContainText('Fictional fixture: A letter');
  await expect(card.locator('.file-preview')).toContainText('I did not open the door.');
  await button(page,`Preview ${words.split('\n')[0]}`).click();await expect(page.locator('.file-peek-prose')).toHaveText(words);
  await page.getByRole('link',{name:'Open entry',exact:true}).click();await expect(page.locator('.ruled-entry')).toHaveText(words);
});

test('Hindi previews and illustrated views fit narrow screens and 200% zoom without translating saved words',async({page},info)=>{
  await page.goto('/files?workspace=sample');await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');
  await page.setViewportSize({width:320,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('hindi-gallery-320.png'),fullPage:false,animations:'disabled'});
  await button(page,'सूची दृश्य').click();await button(page,'A Knock in Reply की झलक देखें').click();
  await expect(page.locator('.file-peek-prose')).toContainText('Blue Door');
  await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const open=(await page.getByRole('link',{name:'कहानी पढ़ें',exact:true}).boundingBox())!;expect(open.y+open.height).toBeLessThanOrEqual(900);
  await page.screenshot({path:info.outputPath('hindi-preview-zoom.png'),fullPage:false,animations:'disabled'});
  await page.evaluate(()=>{document.body.style.zoom='';});await page.keyboard.press('Escape');
  await expect(button(page,'सूची दृश्य')).toHaveAttribute('aria-pressed','true');
});
