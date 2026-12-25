import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiaryDatabase, DiaryRepository } from '../../storage';
import { DraftSession } from '../../app/draft-session';
import { isCurrentDraft } from './draft-guard';
let database: DiaryDatabase; let repository: DiaryRepository;
beforeEach(() => { database = new DiaryDatabase(`recording-guard-${crypto.randomUUID()}`); repository = new DiaryRepository(database); });
afterEach(() => database.delete());
async function draft() {
  const diary = await repository.openWorkspace('mock', 'personal'); await repository.completeSetup(diary.diaryId, '');
  const entry = await repository.createDraft(diary.diaryId, '2026-12-25'); return new DraftSession(repository, entry);
}
describe('recording belongs to the current draft', () => {
  it('waits for this editor’s autosaves before comparing both revisions', async () => {
    const session = await draft(); session.change('Words typed before recording.'); session.change('The latest typed words.');
    expect(await isCurrentDraft(repository, session, 'mock')).toBe(true);
    expect((await repository.getEntry(session.entry.diaryId, session.entry.entryId))?.draftRevision).toBe(session.entry.draftRevision);
  });
  it('rejects another tab staging or discarding text at the same original revision', async () => {
    const session = await draft(); session.change('The local draft.'); expect(await isCurrentDraft(repository, session, 'mock')).toBe(true);
    const staged = await repository.writeDraft(session.entry.diaryId, session.entry.entryId, 'Another tab’s staged words.', session.entry.revision, session.entry.draftRevision);
    expect(await isCurrentDraft(repository, session, 'mock')).toBe(false);
    await repository.discardEdit(staged.diaryId, staged.entryId, staged.revision, staged.draftRevision);
    expect(await isCurrentDraft(repository, session, 'mock')).toBe(false);
    expect(session.text).toBe('The local draft.');
  });
  it('rejects cancelled checks and a workspace reset without recreating either record', async () => {
    const session = await draft(); const controller = new AbortController(); controller.abort();
    expect(await isCurrentDraft(repository, session, 'mock', controller.signal)).toBe(false);
    await repository.resetWorkspace('mock', 'personal', session.entry.diaryId);
    expect(await isCurrentDraft(repository, session, 'mock')).toBe(false);
    expect(await repository.getEntry(session.entry.diaryId, session.entry.entryId)).toBeUndefined();
  });
});
