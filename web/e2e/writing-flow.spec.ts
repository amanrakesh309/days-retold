import { expect, test, type Page } from '@playwright/test';
const words = 'Fictional diary: I left a note beside Blue Door.\nI did not open the door.';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const editor = (page: Page) => page.getByRole('textbox', { name: 'What stayed with you today?', exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    expect(new URL(route.request().url()).origin).toBe(new URL(baseURL!).origin);
    expect(['GET', 'HEAD']).toContain(route.request().method());
    return route.continue();
  });
});
async function stored(page: Page) {
  return page.evaluate(() => new Promise<{ entryId: string; originalText: string | null; draftText: string | null }[]>((resolve,reject) => {
    const opening = indexedDB.open('twisted-diary'); opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{const db=opening.result, tx=db.transaction('entries','readonly'), r=tx.objectStore('entries').getAll(); tx.oncomplete=()=>{db.close();resolve(r.result);};tx.onerror=()=>{db.close();reject(tx.error);};};
  }));
}
test('autosave keeps only a draft; one Save opens a reloadable saved page with Edit and no Done', async ({ page }) => {
  await page.goto('/today?start=writing'); await editor(page).fill(words);
  await expect(page.getByText('Draft saved',{exact:true})).toBeVisible();
  expect((await stored(page)).filter(entry=>entry.originalText!==null)).toHaveLength(0);
  expect((await stored(page)).some(entry=>entry.draftText===words)).toBe(true);
  await expect(page.locator('.entry-progress li').nth(0)).toHaveAttribute('data-complete','true');
  await expect(page.locator('.entry-progress li').nth(1)).toHaveAttribute('data-complete','false');
  const save=button(page,'Save entry'); await expect(save).toHaveText('Save'); await expect(save).toHaveCSS('backdrop-filter','blur(12px)');
  await save.click(); await expect(page.locator('.ruled-entry')).toHaveText(words);
  const url=page.url(); expect(new URL(url).searchParams.has('entry')).toBe(true);
  await expect(page.locator('.entry-progress li').nth(1)).toHaveAttribute('aria-current','step');
  await expect(page.getByRole('link',{name:'Done',exact:true})).toHaveCount(0);
  await button(page,'Edit').click(); await expect(editor(page)).toHaveValue(words);
  await button(page,'Cancel edit').click(); await page.reload(); await expect(page.locator('.ruled-entry')).toHaveText(words);
  expect(page.url()).toBe(url); expect((await stored(page)).filter(entry=>entry.originalText!==null)).toHaveLength(1);
});

test('paper, binding and floating recording settings keep the same notebook size across desktop and phone widths', async ({ page }, info) => {
  await page.goto('/today?start=writing'); await editor(page).fill(words); await page.getByText('Draft saved',{exact:true}).waitFor();
  for (const width of [320,390,430,768,1440,1920]) {
    await page.setViewportSize({width,height:900});
    const spread=page.locator('.writing-spread'), before=(await spread.boundingBox())!;
    await editor(page).focus(); await expect(editor(page)).toHaveCSS('outline-style','none'); await expect(editor(page)).toHaveCSS('border-top-width','0px'); await expect(editor(page)).toHaveCSS('resize','none');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.locator('.writing-spread').getByRole('link',{name:'View all files',exact:true})).toHaveCount(0);
    await expect(page.locator('.writing-spread .world-note')).toHaveCount(0);
    const binding=(await page.locator('.writing-binding').boundingBox())!, text=(await editor(page).boundingBox())!;
    expect(binding.y-before.y).toBeLessThanOrEqual(7); expect(before.y+before.height-binding.y-binding.height).toBeLessThanOrEqual(7);
    expect(text.x-binding.x-binding.width).toBeGreaterThanOrEqual(24);
    const options=button(page,'Recording options'); await options.click();
    const dialog=page.getByRole('dialog',{name:'Recording options',exact:true}); await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox',{name:'Speech language',exact:true})).toBeFocused();
    const after=(await spread.boundingBox())!, popup=(await dialog.boundingBox())!;
    expect(popup.height).toBeLessThan(400);
    expect(after.height).toBe(before.height); expect(after.width).toBe(before.width);
    expect(popup.x).toBeGreaterThanOrEqual(0);expect(popup.x+popup.width).toBeLessThanOrEqual(width);expect(popup.y).toBeGreaterThanOrEqual(0);expect(popup.y+popup.height).toBeLessThanOrEqual(900);
    await page.screenshot({path:info.outputPath(`recording-options-${width}.png`),fullPage:false,animations:'disabled'});
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0);await expect(options).toBeFocused();
    await page.mouse.move(0,0);await page.keyboard.press('Escape');
    await page.screenshot({path:info.outputPath(`writing-${width}.png`),fullPage:false,animations:'disabled'});
  }
  const before=(await page.locator('.writing-spread').boundingBox())!.height;
  await button(page,'Save entry').click(); await expect(page.locator('.ruled-entry')).toHaveText(words);
  expect((await page.locator('.writing-spread').boundingBox())!.height).toBe(before);
});

test('real saved dates become right-edge tabs and tab changes preserve a staged draft without committing it', async ({ page }, info) => {
  await page.goto('/today?start=writing');await editor(page).fill(words);await button(page,'Save entry').click();await button(page,'Edit').waitFor();
  await page.evaluate(() => new Promise<void>((resolve,reject)=>{
    const opening=indexedDB.open('twisted-diary');opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{const db=opening.result,tx=db.transaction('entries','readwrite'),store=tx.objectStore('entries'),get=store.getAll();
      get.onsuccess=()=>{const base=get.result.find(entry=>entry.originalText!==null);for(const day of [26,27])store.put({...base,entryId:crypto.randomUUID(),localDate:`2026-12-${day}`,originalText:`Fictional diary for December ${day}: Blue Door stayed closed.`,draftText:null});store.put({...base,entryId:crypto.randomUUID(),localDate:'2026-12-28',originalText:null,draftText:'A fictional draft, not a saved date.'});};
      tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};};
  }));
  await page.setViewportSize({width:1440,height:900});await page.reload();const tabs=page.getByRole('navigation',{name:'Browse dates',exact:true});
  await expect(tabs.locator('time[datetime="2026-12-26"]')).toHaveText('Dec26th'); await expect(tabs.locator('time[datetime="2026-12-27"]')).toHaveText('Dec27th');await expect(tabs.locator('time[datetime="2026-12-28"]')).toHaveCount(0);
  const frame=(await page.locator('.writing-spread').boundingBox())!, tab=(await tabs.boundingBox())!;expect(tab.x).toBeGreaterThanOrEqual(frame.x+frame.width-2);
  await button(page,'New entry').click();const draft='Fictional unfinished page: I kept the note.';await editor(page).fill(draft);
  await tabs.locator('time[datetime="2026-12-26"]').click();await expect(page.locator('.ruled-entry')).toHaveText('Fictional diary for December 26: Blue Door stayed closed.');
  expect((await stored(page)).find(entry=>entry.draftText===draft)?.originalText).toBeNull();
  await page.screenshot({path:info.outputPath('right-date-tabs-1440.png'),fullPage:false,animations:'disabled'});
});

test('recording preferences remain usable in Hindi and at 200 percent zoom without issuing processing requests', async ({ page }, info) => {
  await page.goto('/today?start=writing');await editor(page).fill(words);await button(page,'Recording options').click();
  const options=page.getByRole('dialog',{name:'Recording options',exact:true});await options.getByRole('combobox',{name:'Speech language',exact:true}).selectOption('hi-IN');await button(page,'Close recording options').click();
  await page.getByRole('combobox',{name:'Interface language',exact:true}).selectOption('hi');await expect(page.getByRole('heading',{name:'आज की कौन-सी बात याद रह गई?',exact:true})).toBeVisible();await page.reload();
  await page.setViewportSize({width:768,height:900});await page.evaluate(()=>{document.body.style.zoom='2';});
  await button(page,'रिकॉर्डिंग के विकल्प').click();const dialog=page.getByRole('dialog');await expect(dialog.getByRole('combobox').first()).toHaveValue('hi-IN');
  const bounds=(await dialog.boundingBox())!;expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(768);expect(bounds.y).toBeGreaterThanOrEqual(0);expect(bounds.y+bounds.height).toBeLessThanOrEqual(900);
  await page.screenshot({path:info.outputPath('hindi-recording-options-zoom-200.png'),fullPage:false,animations:'disabled'});
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(button(page,'रिकॉर्डिंग के विकल्प')).toBeFocused();
});

test('failed draft writes keep words available and never mark the entry as saved in Diary', async ({ page }) => {
  await page.goto('/today?start=writing');await editor(page).waitFor();await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(this.name==='entries')throw new DOMException('Fictional quota failure','QuotaExceededError');return put.call(this,value,key);};});
  await editor(page).fill(words);await expect(page.getByText('Draft not saved',{exact:true})).toBeVisible();await expect(editor(page)).toHaveValue(words);
  await expect(page.locator('.entry-progress li').nth(1)).toHaveAttribute('data-complete','false');expect((await stored(page)).filter(entry=>entry.originalText!==null)).toHaveLength(0);
});
