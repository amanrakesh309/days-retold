import { expect,test,type Page } from '@playwright/test';
const FIRST='Fictional first note: Blue Door stayed closed.';
const SECOND='Fictional second note: I kept the letter.';
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const link=(page:Page,name:string)=>page.getByRole('link',{name,exact:true});
async function seed(page:Page){
  await page.goto('/today?start=writing');const editor=page.getByRole('textbox',{name:'What stayed with you today?',exact:true});
  await editor.fill(FIRST);await button(page,'Save entry').click();await button(page,'New entry').click();await editor.fill(SECOND);await button(page,'Save entry').click();
  await link(page,'Diary').click();await expect(page.locator('.original-prose')).toHaveText(SECOND);
}
test.beforeEach(async({page,baseURL})=>{
  expect((await (await page.request.get('/api/v1/capabilities')).json()).mode).toBe('mock');
  await page.route('**/*',route=>{const request=route.request(),url=new URL(request.url());expect(url.origin).toBe(new URL(baseURL!).origin);if(!['GET','HEAD'].includes(request.method())){expect(request.method()).toBe('POST');expect(url.pathname).toBe('/api/v1/stories');}return route.continue();});
});

test('desktop widths keep the index left and the entry right, with paging beside the chapter action at the bottom',async({page},info)=>{
  await seed(page);const article=page.getByRole('article',{name:'Saved original'}),index=page.locator('.diary-date-index'),chapter=link(page,'Make a book chapter'),pager=page.getByRole('navigation',{name:'Entries on this date',exact:true});
  for(const width of [850,900,1024,1117,1440,1920]){
    await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));
    const a=(await article.boundingBox())!,i=(await index.boundingBox())!,p=(await pager.boundingBox())!,c=(await chapter.boundingBox())!;
    expect(a.x).toBeGreaterThanOrEqual(i.x+i.width+16);expect(Math.abs(a.y-i.y)).toBeLessThan(2);
    expect(Math.abs(p.y+p.height-c.y-c.height)).toBeLessThan(2);expect(p.x+p.width).toBeLessThan(c.x);
    await expect(article.locator('.diary-entry-footer .day-entry-pagination')).toHaveCount(1);await expect(article.locator(':scope > .day-entry-pagination')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath(`diary-columns-${width}.png`),fullPage:true,animations:'disabled'});
  }
  await button(page,'Next entry').click();await expect(page.locator('.original-prose')).toHaveText(FIRST);await expect(button(page,'Next entry')).toBeDisabled();
  for(const width of [320,390,430,768]){
    await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath(`diary-footer-${width}.png`),fullPage:true,animations:'disabled'});
  }
});

test('a saved story changes Twist this to Retwist while retaining explicit review and replacement confirmation',async({page},info)=>{
  await page.setViewportSize({width:1440,height:900});
  let posts=0;page.on('request',request=>{if(request.method()==='POST')posts++;});await seed(page);
  const list=page.getByRole('navigation',{name:'Diary entries',exact:true});await list.getByRole('link').filter({hasText:FIRST}).click();
  await link(page,'Twist this').click();await expect(page.getByRole('textbox',{name:'Words to retell',exact:true})).toHaveValue(FIRST);expect(posts).toBe(0);
  await button(page,'Create story').click();await button(page,'Add to my book').waitFor();await link(page,'Back to diary').click();
  const retwist=link(page,'Retwist');await expect(retwist).toBeVisible();await expect(link(page,'Twist this')).toHaveCount(0);expect(posts).toBe(1);
  await page.screenshot({path:info.outputPath('diary-retwist-1440.png'),fullPage:true,animations:'disabled'});
  await retwist.click();await expect(page.getByRole('textbox',{name:'Words to retell',exact:true})).toHaveValue(FIRST);expect(posts).toBe(1);
  await button(page,'Create story').click();const confirm=page.getByRole('dialog',{name:'Replace this retelling?',exact:true});await expect(confirm).toBeVisible();expect(posts).toBe(1);
  await confirm.getByRole('button',{name:'Cancel',exact:true}).click();await link(page,'Back to diary').click();await expect(retwist).toBeFocused();await expect(page.locator('.original-prose')).toHaveText(FIRST);
  await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');await expect(link(page,'फिर से बदलें')).toBeVisible();
  await page.getByRole('combobox',{name:'इंटरफ़ेस की भाषा',exact:true}).selectOption('en');await expect(page.getByRole('heading',{name:'Saved entry',exact:true})).toBeVisible();await page.reload();await expect(retwist).toBeVisible();
  await list.getByRole('link').filter({hasText:SECOND}).click();await expect(link(page,'Twist this')).toBeVisible();await expect(retwist).toHaveCount(0);expect(posts).toBe(1);
});
