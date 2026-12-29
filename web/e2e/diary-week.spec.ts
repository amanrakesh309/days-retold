import { expect,test,type Page,type TestInfo } from '@playwright/test';
const FIRST='Fictional first note: Blue Door stayed closed.';
const SECOND='Fictional second note: I kept the letter.';
const SUNDAY='Fictional Sunday note: a lantern by the path.';
const editor=(page:Page)=>page.getByRole('textbox',{name:'What stayed with you today?',exact:true});
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const list=(page:Page)=>page.getByRole('navigation',{name:'Diary entries',exact:true});
test.use({timezoneId:'Asia/Kolkata'});
test.beforeEach(async({page,baseURL})=>{
  await page.clock.setFixedTime(new Date('2026-12-29T06:30:00Z'));
  await page.route('**/*',route=>{expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);expect(['GET','HEAD']).toContain(route.request().method());return route.continue();});
});
async function seed(page:Page){
  await page.goto('/today?start=writing');await editor(page).fill(FIRST);await button(page,'Save entry').click();await button(page,'New entry').click();
  await editor(page).fill(SECOND);await button(page,'Save entry').click();await expect(page.locator('.ruled-entry')).toHaveText(SECOND);
  return page.evaluate(({firstText,secondText,sundayText})=>new Promise<{first:string;second:string;sunday:string}>((resolve,reject)=>{
    const opening=indexedDB.open('twisted-diary');opening.onerror=()=>reject(opening.error);opening.onsuccess=()=>{
      const db=opening.result,tx=db.transaction('entries','readwrite'),store=tx.objectStore('entries'),get=store.getAll();let result={first:'',second:'',sunday:''};
      get.onsuccess=()=>{
        const first=get.result.find(row=>row.originalText===firstText),second=get.result.find(row=>row.originalText===secondText),id=crypto.randomUUID();
        store.put({...first,localDate:'2026-12-29',createdAt:'2026-12-29T10:00:00Z',savedAt:'2026-12-29T10:00:00Z'});
        store.put({...second,localDate:'2026-12-29',createdAt:'2026-12-29T11:00:00Z',savedAt:'2026-12-29T11:00:00Z'});
        store.put({...first,entryId:id,localDate:'2026-12-27',originalText:sundayText,draftText:null,createdAt:'2026-12-27T09:00:00Z',savedAt:'2026-12-27T09:00:00Z'});
        store.put({...first,entryId:crypto.randomUUID(),localDate:'2026-12-30',originalText:null,draftText:'Fictional draft only, not an original.',revision:0,draftRevision:1,savedAt:null});
        result={first:first.entryId,second:second.entryId,sunday:id};
      };
      tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=()=>{db.close();reject(tx.error);};
    };
  }),{firstText:FIRST,secondText:SECOND,sundayText:SUNDAY});
}
async function originals(page:Page){return page.evaluate(()=>new Promise<string[]>((resolve,reject)=>{const opening=indexedDB.open('twisted-diary');opening.onerror=()=>reject(opening.error);opening.onsuccess=()=>{const db=opening.result,tx=db.transaction('entries','readonly'),get=tx.objectStore('entries').getAll();tx.oncomplete=()=>{db.close();resolve(get.result.filter(row=>row.originalText!==null).map(row=>row.originalText).sort());};tx.onerror=()=>{db.close();reject(tx.error);};};}));}
async function choose(page:Page,date:string){await page.locator(`#diary-day-${date}`).click();}
async function capture(page:Page,info:TestInfo,name:string,width:number){
  await page.setViewportSize({width,height:900});await page.evaluate(()=>window.scrollTo(0,0));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(name==='diary-week'){
    const height=await page.evaluate(()=>Math.ceil(document.documentElement.scrollHeight));if(height>900)await page.setViewportSize({width,height});
  }
  await page.screenshot({path:info.outputPath(`${name}-${width}.png`),fullPage:false,animations:'disabled'});
}

test('a selected day lists all its entries and Previous/Next stay within that date through reload and history',async({page})=>{
  const ids=await seed(page),before=await originals(page);await page.goto('/diary');await expect(page.locator('.original-prose')).toHaveText(SECOND);
  const week=page.getByRole('group',{name:'Choose a day',exact:true});await expect(week.getByRole('button')).toHaveCount(7);
  await expect(page.locator('#diary-day-2026-12-29')).toHaveAttribute('aria-pressed','true');await expect(list(page).getByRole('link')).toHaveCount(2);
  await expect(button(page,'Previous entry')).toBeDisabled();await button(page,'Next entry').click();await expect(page.locator('.original-prose')).toHaveText(FIRST);
  await expect(button(page,'Next entry')).toBeDisabled();await expect(page.getByRole('heading',{name:'Saved entry',exact:true})).toBeFocused();
  await page.reload();await expect(page.locator('.original-prose')).toHaveText(FIRST);expect(new URL(page.url()).searchParams.get('entry')).toBe(ids.first);
  await button(page,'Previous entry').click();await expect(page.locator('.original-prose')).toHaveText(SECOND);
  await choose(page,'2026-12-30');await expect(list(page).getByRole('link')).toHaveCount(0);await expect(page.getByRole('article',{name:'Saved original'})).toHaveCount(0);
  await expect(page.getByText('Fictional draft only, not an original.',{exact:true})).toHaveCount(0);await page.reload();await expect(page.locator('#diary-day-2026-12-30')).toHaveAttribute('aria-pressed','true');
  await page.goBack();await expect(page.locator('.original-prose')).toHaveText(SECOND);expect(await originals(page)).toEqual(before);
});

test('week navigation crosses the year boundary, opens older days and restores direct entry links without processing',async({page})=>{
  const ids=await seed(page);await page.goto(`/diary?entry=${ids.sunday}`);await expect(page.locator('.original-prose')).toHaveText(SUNDAY);
  await expect(page.locator('#diary-day-2026-12-27')).toHaveAttribute('aria-pressed','true');await expect(list(page).getByRole('link')).toHaveCount(1);
  await expect(button(page,'Next entry')).toHaveCount(0);await button(page,'Next week').click();
  await expect(page.locator('#diary-day-2027-01-03')).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('article',{name:'Saved original'})).toHaveCount(0);
  await choose(page,'2026-12-29');await expect(list(page).getByRole('link')).toHaveCount(2);await expect(page.locator('.original-prose')).toHaveText(SECOND);
  await list(page).getByRole('link').filter({hasText:FIRST}).click();await expect(page.locator('.original-prose')).toHaveText(FIRST);
  await button(page,'Next week').click();expect(new URL(page.url()).searchParams.get('date')).toBe('2027-01-05');await expect(page.locator('#diary-day-2027-01-05')).toHaveAttribute('aria-pressed','true');
  await button(page,'Previous week').click();await expect(page.locator('#diary-day-2026-12-29')).toHaveAttribute('aria-pressed','true');await expect(list(page).getByRole('link')).toHaveCount(2);
});

test('the weekly index and front ring arcs fit phone, tablet and desktop without redundant notebook entry buttons',async({page},info)=>{
  const ids=await seed(page);await page.goto(`/today?entry=${ids.second}`);await expect(page.locator('.ruled-entry')).toHaveText(SECOND);
  await expect(page.locator('.same-day-entries')).toHaveCount(0);await expect(page.getByRole('navigation',{name:'Diary pages',exact:true})).toBeVisible();
  for(const width of [320,390,768,1440])await capture(page,info,'notebook-front-rings',width);
  await page.goto(`/diary?entry=${ids.second}`);await expect(list(page).getByRole('link')).toHaveCount(2);
  for(const width of [320,390,430,768,1024,1440,1920]){
    await capture(page,info,'diary-week',width);
    for(const control of [button(page,'Previous week'),button(page,'Next week'),button(page,'Next entry')]){const box=(await control.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);}
    const day=(await page.locator('#diary-day-2026-12-29').boundingBox())!;expect(day.width).toBeGreaterThanOrEqual(44);
  }
  await page.setViewportSize({width:320,height:900});await choose(page,'2027-01-03');await expect(page.locator('#diary-day-2027-01-03')).toHaveAttribute('aria-pressed','true');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('Hindi weekly navigation and entry controls remain usable at 200 percent zoom without translating originals',async({page},info)=>{
  await seed(page);await page.goto('/diary');await expect(page.locator('.original-prose')).toHaveText(SECOND);await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');
  await expect(page.getByRole('group',{name:'एक दिन चुनें',exact:true})).toBeVisible();await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  await button(page,'अगली प्रविष्टि').click();await expect(page.locator('.original-prose')).toHaveText(FIRST);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await button(page,'पिछला सप्ताह').click();await expect(page.getByRole('article')).toHaveCount(0);await page.locator('#diary-day-2026-12-27').click();await expect(page.locator('.original-prose')).toHaveText(SUNDAY);
  await page.screenshot({path:info.outputPath('diary-week-hindi-zoom.png'),fullPage:true,animations:'disabled'});
});
