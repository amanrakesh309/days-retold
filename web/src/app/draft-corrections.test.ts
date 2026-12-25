import 'fake-indexeddb/auto';
import { afterEach, expect, it } from 'vitest';
import { DiaryDatabase, DiaryRepository } from '../storage';
import { DraftSession } from './draft-session';

const databases: DiaryDatabase[]=[];
afterEach(async()=>{await Promise.all(databases.splice(0).map(db=>db.delete()));});
async function acceptedEntry() {
  const db=new DiaryDatabase(`draft-correction-${crypto.randomUUID()}`);databases.push(db);
  const repository=new DiaryRepository(db);const diary=await repository.openWorkspace('mock','personal');
  await repository.completeSetup(diary.diaryId,'A city of kites.');
  const draft=await repository.createDraft(diary.diaryId,'2026-12-25');
  const entry=await repository.saveEntry(diary.diaryId,draft.entryId,'A fictional original.',0,0);
  const take=await repository.commitTake((await repository.getStorySnapshot(diary.diaryId,entry.entryId,'fantasy')).guard,
    entry.originalText!,'en-IN',{provider:'fixture',model:'fixture-v1',operationId:'fixture',story:{title:'A Door',scene:'The Architect chose a door.',proposal:{bookTitle:'Doors',alias:'The Architect',detail:null,recap:'A door was chosen.',thread:null}}});
  await db.transaction('rw',db.diaries,db.chapters,async()=>{
    await db.chapters.add({diaryId:diary.diaryId,number:1,entryId:entry.entryId,takeId:take.takeId,acceptedAt:'2026-12-25T00:00:00Z',memory:{bookTitle:'Doors',alias:'The Architect',facts:[],recap:'A door was chosen.',thread:null}});
    await db.diaries.update(diary.diaryId,{bookRevision:1,latestChapterNumber:1});
  });
  return {db,repository,diary,entry};
}
it('flushes staged accepted-source edits before calculating consent and commits only after confirmation',async()=>{
  const {db,repository,diary,entry}=await acceptedEntry();const session=new DraftSession(repository,entry);
  session.change('A revised fictional original.');
  const impact=await session.previewCorrection();
  expect(impact.count).toBe(1);expect(impact.firstRemovedNumber).toBe(1);
  expect((await db.entries.get([diary.diaryId,entry.entryId]))?.originalText).toBe('A fictional original.');
  expect(impact.draftRevision).toBe((await db.entries.get([diary.diaryId,entry.entryId]))?.draftRevision);
  expect(await db.chapters.count()).toBe(1);
  await session.save(impact);
  expect(session.committed).toBe(true);expect(session.error).toBeNull();
  expect((await db.entries.get([diary.diaryId,entry.entryId]))?.originalText).toBe('A revised fictional original.');
  expect(await db.chapters.count()).toBe(0);expect((await db.diaries.get(diary.diaryId))?.setting).toBe('A city of kites.');
});
it('keeps the original and accepted chapter when a staged correction is cancelled',async()=>{
  const {db,repository,entry}=await acceptedEntry();const session=new DraftSession(repository,entry);
  session.change('Words that will be discarded.');await session.previewCorrection();await session.discard();
  expect(session.text).toBe('A fictional original.');expect(await db.chapters.count()).toBe(1);
  expect((await db.entries.get([entry.diaryId,entry.entryId]))?.draftText).toBeNull();
});
it('preserves the staged words and entire book when correction storage fails',async()=>{
  const {db,repository,entry}=await acceptedEntry();const session=new DraftSession(repository,entry);
  session.change('Unsaved correction.');const impact=await session.previewCorrection();
  const fail=()=>{throw new DOMException('Synthetic capacity failure','QuotaExceededError');};
  db.entries.hook('updating',fail);await session.save(impact);db.entries.hook('updating').unsubscribe(fail);
  expect(session.committed).toBe(false);expect(session.text).toBe('Unsaved correction.');expect(session.error).toBeTruthy();
  expect(await db.chapters.count()).toBe(1);
  expect((await db.entries.get([entry.diaryId,entry.entryId]))?.originalText).toBe('A fictional original.');
});

it('protects the staged buffer when another tab replaces its source before impact review',async()=>{
 const {repository,entry}=await acceptedEntry();const session=new DraftSession(repository,entry);
 session.change('A staged correction worth keeping.');const impact=await session.previewCorrection();
 expect(session.needsProtection).toBe(false);
 await repository.saveEntry(entry.diaryId,entry.entryId,'A different confirmed correction.',impact.sourceRevision,impact.draftRevision,impact);
 await expect(session.previewCorrection()).rejects.toBeTruthy();
 expect(session.text).toBe('A staged correction worth keeping.');expect(session.needsProtection).toBe(true);expect(session.error).toBeTruthy();
});
