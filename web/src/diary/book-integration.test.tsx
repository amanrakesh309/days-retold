import 'fake-indexeddb/auto';
import {afterEach,expect,it,vi} from 'vitest';
import {render,screen,waitFor,within,fireEvent} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import { DiaryApp as App } from '../App';
import {DiaryDatabase,DiaryRepository,proposeMemory} from '../storage';

const databases:DiaryDatabase[]=[];
afterEach(async()=>{vi.unstubAllGlobals();await Promise.all(databases.splice(0).map(db=>db.delete()));});
const caps={schemaVersion:1,serverProfile:'mock',mode:'mock',allowedOperations:['stories'],languages:['en-IN','hi-IN'],csrfToken:null,story:{provider:'fixture',model:'fixture-v1',available:true},narration:{capabilitiesVersion:1,model:'bulbul:v4-pro',paidAvailable:false,cachedReplayAvailable:false,directionEnabled:false,rulesVersion:1,codec:null,maxPartCharacters:500,maxParts:8,voices:[],defaults:{fantasy:null,comedy:null}}};
async function prepare() {
 const db=new DiaryDatabase(`book-flow-${crypto.randomUUID()}`);databases.push(db);const repository=new DiaryRepository(db);
 const diary=await repository.openWorkspace('mock','personal');await repository.completeSetup(diary.diaryId,'A city of kites.');
 const draft=await repository.createDraft(diary.diaryId,'2026-12-25');const entry=await repository.saveEntry(diary.diaryId,draft.entryId,'A fictional original about a door.',0,0);
 const take=await repository.commitTake((await repository.getStorySnapshot(diary.diaryId,entry.entryId,'fantasy')).guard,entry.originalText!,'en-IN',
 {provider:'fixture',model:'fixture-v1',operationId:'fictional',story:{title:'The Door Chosen',scene:'The Architect chose the Blue Door.',proposal:{bookTitle:'The City of Doors',alias:'The Architect',detail:{kind:'place',name:'Blue Door',fact:'It was chosen at dusk.'},recap:'The Architect chose the Blue Door.',thread:null}}});
 return {db,repository,diary,entry,take};
}
it('opens local memory review and confirms one chapter without processing',async()=>{
 const {db,repository,entry}=await prepare();let processing=0;
 vi.stubGlobal('fetch',async(_url:string,init?:RequestInit)=>{if(init?.method==='POST')processing++;return new Response(JSON.stringify(caps));});
 render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
 await userEvent.click(await screen.findByRole('button',{name:'Add to my book'}));
 const dialog=await screen.findByRole('dialog',{name:'What the book will remember'});
 expect(await db.chapters.count()).toBe(0);expect(await within(dialog).findByDisplayValue('The Architect')).toBeVisible();
 await userEvent.click(within(dialog).getByRole('button',{name:'Confirm chapter'}));
 await waitFor(async()=>expect(await db.chapters.count()).toBe(1));
 expect((await db.chapters.toArray())[0].memory.facts[0].name).toBe('Blue Door');expect(processing).toBe(0);
});

it('requires a reviewed chapter impact before editing an accepted original',async()=>{
 const {db,repository,diary,entry,take}=await prepare();
 const snapshot=await repository.getAcceptanceSnapshot(diary.diaryId,take.takeId);
 await repository.acceptChapter(snapshot.guard,proposeMemory(take,null));
 vi.stubGlobal('fetch',async()=>new Response(JSON.stringify(caps)));
 render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
 await userEvent.click(await screen.findByRole('button',{name:'Edit'}));
 fireEvent.change(await screen.findByRole('textbox',{name:'What stayed with you today?'}),{target:{value:'A corrected fictional original.'}});
 await userEvent.click(screen.getByRole('button',{name:'Save changes'}));
 let dialog=await screen.findByRole('dialog',{name:'Save changes and update your book?'});
 expect(within(dialog).getByText(/Chapter 1 will be removed/)).toBeVisible();expect(await db.chapters.count()).toBe(1);
 await userEvent.click(within(dialog).getByRole('button',{name:'Cancel'}));
 expect((await db.entries.get([diary.diaryId,entry.entryId]))?.originalText).toBe('A fictional original about a door.');
 await userEvent.click(screen.getByRole('button',{name:'Save changes'}));
 dialog=await screen.findByRole('dialog',{name:'Save changes and update your book?'});
 await userEvent.click(within(dialog).getByRole('button',{name:'Save and remove chapters'}));
 await waitFor(async()=>expect(await db.chapters.count()).toBe(0));
 expect((await db.entries.get([diary.diaryId,entry.entryId]))?.originalText).toBe('A corrected fictional original.');
});

it('keeps voluntary comedy regenerable after the source fantasy is accepted',async()=>{
 const {repository,diary,entry,take}=await prepare();
 const snapshot=await repository.getAcceptanceSnapshot(diary.diaryId,take.takeId);await repository.acceptChapter(snapshot.guard,proposeMemory(take,null));
 await repository.commitTake((await repository.getStorySnapshot(diary.diaryId,entry.entryId,'comedy')).guard,entry.originalText!,'en-IN',{provider:'fixture',model:'fixture-v1',operationId:'fictional',story:{title:'A Committee',scene:'The writer appointed a committee of one.',proposal:null}});
 vi.stubGlobal('fetch',async()=>new Response(JSON.stringify(caps)));
 render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=comedy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
 await screen.findByRole('heading',{name:'A Committee'});await userEvent.click(screen.getByRole('link',{name:'Review and regenerate'}));
 expect(await screen.findByRole('button',{name:'Create story'})).toBeEnabled();
});

it('sends a visible name correction only after explicit regeneration and excludes the discarded scene',async()=>{
 const {db,repository,entry}=await prepare();const sent:Record<string,unknown>[]=[];
 vi.stubGlobal('fetch',async(_url:string,init?:RequestInit)=>{
  if(init?.method!=='POST')return new Response(JSON.stringify(caps));
  sent.push(JSON.parse(init.body as string));
  return new Response(JSON.stringify({title:'The Azure Door',scene:'The Traveller reached the Azure Door.',proposal:{bookTitle:'New Roads',alias:'The Traveller',detail:null,recap:'A door was reached.',thread:null}}),{headers:{'X-Provider':'fixture','X-Model':'fixture-v1','X-Operation-Id':(init.headers as Record<string,string>)['Idempotency-Key']}});
 });
 render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
 await userEvent.click(await screen.findByRole('link',{name:'Correct a name'}));
 const hint=await screen.findByRole('textbox',{name:'Optional name correction'});
 fireEvent.change(hint,{target:{value:'Use Azure Door as the place name.'}});expect(sent).toHaveLength(0);
 await userEvent.click(screen.getByRole('button',{name:'Create story'}));
 await userEvent.click(await screen.findByRole('button',{name:'Replace retelling'}));
 await screen.findByRole('heading',{name:'The Azure Door'});
 expect(sent).toHaveLength(1);expect(JSON.stringify(sent)).not.toContain('The Architect chose the Blue Door.');
 expect(sent[0]).toMatchObject({context:{setting:'A city of kites.',nameHint:'Use Azure Door as the place name.'}});
 expect((await db.takes.toArray())[0].reviewedContext?.nameHint).toBe('Use Azure Door as the place name.');expect(await db.chapters.count()).toBe(0);
});
