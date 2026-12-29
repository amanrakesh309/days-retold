import 'fake-indexeddb/auto';
import { render,screen,waitFor,within } from '@testing-library/react';
import { MemoryRouter,useLocation } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { afterEach,it,expect,vi } from 'vitest';
import { DiaryApp as App } from '../App';
import { DiaryDatabase,DiaryRepository } from '../storage';

const databases:DiaryDatabase[]=[];
afterEach(async()=>{vi.unstubAllGlobals();await Promise.all(databases.splice(0).map(db=>db.delete()));});
function Location(){const location=useLocation();return <output aria-label="Test location">{location.pathname+location.search}</output>;}
function open(repository:DiaryRepository,route:string){return render(<MemoryRouter initialEntries={[route]}><App repository={repository} initialProfile="mock"/><Location/></MemoryRouter>);}
async function setup(){
  const db=new DiaryDatabase(`diary-week-${crypto.randomUUID()}`);databases.push(db);const repository=new DiaryRepository(db),diary=await repository.openWorkspace('mock','personal');await repository.completeSetup(diary.diaryId,'');
  const rows=[];
  for(const [date,text,clock] of [['2026-12-29','Fictional first note: Blue Door stayed closed.','10:00'],['2026-12-29','Fictional second note: I kept the letter.','11:00'],['2026-12-27','Fictional Sunday note: a lantern by the path.','09:00']]){
    const draft=await repository.createDraft(diary.diaryId,date);const saved=await repository.saveEntry(diary.diaryId,draft.entryId,text,0,0);await db.entries.update([diary.diaryId,saved.entryId],{createdAt:`${date}T${clock}:00Z`,savedAt:`${date}T${clock}:00Z`});rows.push(saved);
  }
  const draft=await repository.createDraft(diary.diaryId,'2026-12-30');await repository.writeDraft(diary.diaryId,draft.entryId,'A fictional draft, not an original.',0,0);
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('Fictional offline service')));
  return {db,repository,diary,rows};
}
const week=()=>screen.getByRole('group',{name:'Choose a day'});
async function choose(day:string){const button=within(week()).getByRole('button',{name:new RegExp(day)});await waitFor(()=>expect(button).toBeEnabled());await userEvent.click(button);}

it('lists all originals for the selected date and pages within that date without changing stored material',async()=>{
  const {repository,diary,rows}=await setup();const before=await repository.getLibrarySnapshot(diary.diaryId);open(repository,'/diary');
  const article=await screen.findByRole('article',{name:'Saved original'});expect(article).toHaveTextContent(rows[1].originalText!);
  const list=screen.getByRole('navigation',{name:'Diary entries'});expect(within(list).getAllByRole('link')).toHaveLength(2);expect(list).not.toHaveTextContent('Sunday');
  const pager=within(screen.getByRole('navigation',{name:'Entries on this date'}));expect(pager.getByRole('button',{name:'Previous entry'})).toBeDisabled();
  await userEvent.click(pager.getByRole('button',{name:'Next entry'}));await waitFor(()=>expect(article).toHaveTextContent(rows[0].originalText!));
  expect(screen.getByRole('heading',{name:'Saved entry'})).toHaveFocus();expect(pager.getByRole('button',{name:'Next entry'})).toBeDisabled();
  const after=await repository.getLibrarySnapshot(diary.diaryId);expect(after.entries).toEqual(before.entries);expect(after.takes).toEqual(before.takes);expect(after.chapters).toEqual(before.chapters);
  await userEvent.click(screen.getByRole('button',{name:'Edit'}));expect(await screen.findByRole('textbox',{name:'What stayed with you today?'})).toHaveValue(rows[0].originalText!);await userEvent.click(screen.getByRole('button',{name:'Cancel edit'}));await waitFor(()=>expect(screen.getByRole('button',{name:'Edit'})).toHaveFocus());
  expect((await repository.getEntry(diary.diaryId,rows[0].entryId))?.originalText).toBe(rows[0].originalText);
  expect(vi.mocked(fetch).mock.calls.every(([,init])=>!init||init.method==='GET')).toBe(true);
});

it('browses weeks and empty days, restores an empty date after reload and never exposes a draft as an original',async()=>{
  const {repository,diary,rows}=await setup();const view=open(repository,'/diary');await screen.findByRole('article',{name:'Saved original'});
  await userEvent.click(screen.getByRole('button',{name:'Previous week'}));expect(screen.getByLabelText('Test location')).toHaveTextContent('date=2026-12-22');expect(screen.queryByRole('article',{name:'Saved original'})).not.toBeInTheDocument();
  await choose('27 December 2026');expect(await screen.findByRole('article',{name:'Saved original'})).toHaveTextContent(rows[2].originalText!);expect(screen.queryByRole('navigation',{name:'Entries on this date'})).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button',{name:'Next week'}));await choose('30 December 2026');expect(screen.queryByRole('article',{name:'Saved original'})).not.toBeInTheDocument();expect(screen.getAllByText('No saved entries on this date.').length).toBeGreaterThan(0);
  const route=screen.getByLabelText('Test location').textContent!;view.unmount();open(repository,route);await waitFor(()=>expect(screen.getByRole('button',{name:'Next week'})).toBeEnabled());expect(screen.queryByRole('article',{name:'Saved original'})).not.toBeInTheDocument();expect(within(week()).getByRole('button',{name:/30 December 2026/})).toHaveAttribute('aria-pressed','true');
  expect((await repository.getLibrarySnapshot(diary.diaryId)).entries).toHaveLength(3);
});

it('deleting the final entry on a day leaves that date empty and preserves other days and the sample',async()=>{
  const {repository,diary,rows}=await setup();const sample=await repository.openWorkspace('mock','sample'),before=await repository.getLibrarySnapshot(sample.diaryId);open(repository,`/diary?entry=${rows[2].entryId}`);await screen.findByRole('article',{name:'Saved original'});
  await userEvent.click(screen.getByRole('button',{name:'Delete'}));const dialog=await screen.findByRole('dialog',{name:'Delete this entry?'});await userEvent.click(within(dialog).getByRole('button',{name:'Delete entry'}));
  await waitFor(()=>{
    expect(screen.queryByRole('article',{name:'Saved original'})).not.toBeInTheDocument();
    expect(screen.getByLabelText('Test location')).toHaveTextContent('date=2026-12-27');
  });
  expect((await repository.getLibrarySnapshot(diary.diaryId)).entries).toHaveLength(2);expect(await repository.getLibrarySnapshot(sample.diaryId)).toEqual(before);
});

it('aligns the week for a direct older entry and keeps an invalid or missing entry from showing another original',async()=>{
  const {repository,rows}=await setup();const view=open(repository,`/diary?entry=${rows[2].entryId}&date=2026-99-99`);expect(await screen.findByRole('article',{name:'Saved original'})).toHaveTextContent(rows[2].originalText!);
  expect(within(week()).getByRole('button',{name:/27 December 2026/})).toHaveAttribute('aria-pressed','true');view.unmount();open(repository,'/diary?entry=missing-fictional-entry&date=2026-12-29');await screen.findByText('That entry is no longer here. Choose a saved page from your diary.');expect(screen.queryByRole('article',{name:'Saved original'})).not.toBeInTheDocument();
});

it('shows Retwist for saved retellings, keeps entry labels separate and reacts when a retelling is removed',async()=>{
  const {db,repository,diary,rows}=await setup();open(repository,`/diary?entry=${rows[0].entryId}`);await screen.findByRole('article',{name:'Saved original'});
  expect(screen.getByRole('link',{name:'Twist this'})).toBeVisible();
  const take={diaryId:diary.diaryId,takeId:crypto.randomUUID(),entryId:rows[0].entryId,sourceRevision:rows[0].revision,reviewedExcerpt:rows[0].originalText!,style:'comedy' as const,baseBookRevision:null,language:'en-IN' as const,title:'Fictional letter comedy',scene:'The fictional writer kept a letter. Its delivery career remained brief.',proposal:null,provider:'fixture',model:'fixture-v1'};
  await db.takes.put(take);expect(await screen.findByRole('link',{name:'Retwist'})).toBeVisible();
  const list=within(screen.getByRole('navigation',{name:'Diary entries'}));
  await userEvent.click(list.getByText(rows[1].originalText!));expect(await screen.findByRole('link',{name:'Twist this'})).toBeVisible();expect(screen.queryByRole('link',{name:'Retwist'})).not.toBeInTheDocument();
  await userEvent.click(list.getByText(rows[0].originalText!));await screen.findByRole('link',{name:'Retwist'});
  await db.takes.delete([diary.diaryId,take.takeId]);expect(await screen.findByRole('link',{name:'Twist this'})).toBeVisible();
  expect(vi.mocked(fetch).mock.calls.every(([,init])=>!init||init.method==='GET')).toBe(true);
});
