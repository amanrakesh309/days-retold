import 'fake-indexeddb/auto';
import { afterEach, expect, it } from 'vitest';
import { DiaryDatabase, DiaryRepository } from './index';

const databases: DiaryDatabase[] = [];
afterEach(async () => { await Promise.all(databases.splice(0).map(database => database.delete())); });

it('moves only an explicitly selected owned demo diary into the empty live workspace', async () => {
  const database = new DiaryDatabase(`fictional-demo-live-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const owner = '11111111-1111-4111-8111-111111111111';
  const preview = await repository.openWorkspace('mock', 'personal', owner);
  await repository.completeSetup(preview.diaryId, 'A fictional paper city.');
  await repository.setPreferences(preview.diaryId, { bookArtwork: 'quiet', recordingPreferences: { languageCode: 'hi-IN', mode: 'codemix', autoTranscribe: true } });
  const draft = await repository.createDraft(preview.diaryId, '2026-12-30');
  await repository.saveEntry(preview.diaryId, draft.entryId, 'A fictional kite waited by the window.', 0, 0);
  const sample = await repository.openWorkspace('mock', 'sample');
  const sampleBefore = await repository.getLibrarySnapshot(sample.diaryId);
  const target = await repository.openWorkspace('sarvam', 'personal', owner);
  expect((await repository.findPreviewWorkspace(owner))?.diaryId).toBe(preview.diaryId);
  expect((await repository.getLibrarySnapshot(target.diaryId)).entries).toEqual([]);
  const moved = await repository.movePreviewWorkspace(owner, preview.diaryId, target.diaryId);
  expect(moved.profile).toBe('sarvam'); expect(moved.ownerId).toBe(owner); expect(moved.bookArtwork).toBe('quiet');
  expect(moved.recordingPreferences).toEqual({ languageCode: 'hi-IN', mode: 'codemix', autoTranscribe: false });
  expect((await repository.getLibrarySnapshot(moved.diaryId)).entries[0].originalText).toBe('A fictional kite waited by the window.');
  expect((await repository.openWorkspace('sarvam', 'personal', owner)).diaryId).toBe(moved.diaryId);
  expect(await repository.getLibrarySnapshot(sample.diaryId)).toEqual(sampleBefore);
  await expect(repository.writeDraft(preview.diaryId, draft.entryId, 'A late old-tab write.', 1, 1)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  await expect(repository.completeSetup(target.diaryId, '')).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
});

it('does not overwrite a used live diary or move another writer’s preview', async () => {
  const database = new DiaryDatabase(`fictional-demo-live-conflict-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const owner = '11111111-1111-4111-8111-111111111111';
  const another = '22222222-2222-4222-8222-222222222222';
  const source = await repository.openWorkspace('mock', 'personal', owner);
  const target = await repository.openWorkspace('sarvam', 'personal', owner);
  const otherTarget = await repository.openWorkspace('sarvam', 'personal', another);
  await expect(repository.movePreviewWorkspace(another, source.diaryId, otherTarget.diaryId)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  await repository.completeSetup(target.diaryId, 'A live diary already in use.');
  await expect(repository.movePreviewWorkspace(owner, source.diaryId, target.diaryId)).rejects.toMatchObject({ code: 'CONFLICT' });
  expect(await repository.getDiary(source.diaryId)).toEqual(source);
  expect((await repository.getDiary(target.diaryId))?.setting).toBe('A live diary already in use.');
});

it('different writer identities cannot open the same personal workspace', async () => {
  const database = new DiaryDatabase(`fictional-account-isolation-${crypto.randomUUID()}`);
  databases.push(database);
  const repository = new DiaryRepository(database);
  const alice = await repository.openWorkspace('mock', 'personal', '11111111-1111-4111-8111-111111111111');
  const bob = await repository.openWorkspace('mock', 'personal', '22222222-2222-4222-8222-222222222222');

  expect(bob.diaryId).not.toBe(alice.diaryId);
  await repository.completeSetup(alice.diaryId, 'A fictional city of lanterns.');
  const draft = await repository.createDraft(alice.diaryId, '2026-12-29');
  await repository.saveEntry(alice.diaryId, draft.entryId, 'Fictional Alice kept the Blue Door note.', 0, 0);
  expect((await repository.getLibrarySnapshot(bob.diaryId)).entries).toEqual([]);
});

it('opening an account workspace leaves the previous unowned diary unchanged', async () => {
  const database = new DiaryDatabase(`fictional-account-legacy-${crypto.randomUUID()}`);
  databases.push(database);
  const repository = new DiaryRepository(database);
  const legacy = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(legacy.diaryId, 'A fictional legacy world.');
  const draft = await repository.createDraft(legacy.diaryId, '2026-12-28');
  await repository.saveEntry(legacy.diaryId, draft.entryId, 'A fictional note saved before accounts existed.', 0, 0);
  const before = await repository.getLibrarySnapshot(legacy.diaryId);

  const account = await repository.openWorkspace('mock', 'personal', '11111111-1111-4111-8111-111111111111');

  expect(account.diaryId).not.toBe(legacy.diaryId);
  expect(await repository.getLibrarySnapshot(legacy.diaryId)).toEqual(before);
  expect((await repository.getLibrarySnapshot(account.diaryId)).entries).toEqual([]);
});

it('reset rotates only the selected writer workspace and retains its owner', async () => {
  const database = new DiaryDatabase(`fictional-account-reset-${crypto.randomUUID()}`);
  databases.push(database);
  const repository = new DiaryRepository(database);
  const aliceId = '11111111-1111-4111-8111-111111111111';
  const alice = await repository.openWorkspace('mock', 'personal', aliceId);
  const bob = await repository.openWorkspace('mock', 'personal', '22222222-2222-4222-8222-222222222222');
  const sample = await repository.openWorkspace('mock', 'sample');
  const beforeBob = await repository.getLibrarySnapshot(bob.diaryId);
  const beforeSample = await repository.getLibrarySnapshot(sample.diaryId);

  const reset = await repository.resetWorkspace('mock', 'personal', alice.diaryId);

  expect(reset.diaryId).not.toBe(alice.diaryId);
  expect(reset.ownerId).toBe(aliceId);
  expect((await repository.openWorkspace('mock', 'personal', aliceId)).diaryId).toBe(reset.diaryId);
  expect(await repository.getLibrarySnapshot(bob.diaryId)).toEqual(beforeBob);
  expect(await repository.getLibrarySnapshot(sample.diaryId)).toEqual(beforeSample);
  await expect(repository.completeSetup(alice.diaryId, '')).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
});


it('transfers a legacy diary only by explicit guarded choice into an empty account', async () => {
  const database = new DiaryDatabase(`fictional-account-transfer-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const owner = '11111111-1111-4111-8111-111111111111';
  const legacy = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(legacy.diaryId, 'A fictional legacy world.');
  const draft = await repository.createDraft(legacy.diaryId, '2026-12-28');
  await repository.saveEntry(legacy.diaryId, draft.entryId, 'Fictional legacy words remain exact.', 0, 0);
  const before = await repository.getLibrarySnapshot(legacy.diaryId);
  const target = await repository.openWorkspace('mock', 'personal', owner);
  const transferred = await repository.claimLegacyWorkspace('mock', owner, legacy.diaryId, target.diaryId);
  expect(transferred.diaryId).not.toBe(legacy.diaryId);
  expect(transferred.ownerId).toBe(owner);
  expect((await repository.getLibrarySnapshot(transferred.diaryId)).entries).toEqual(before.entries.map(entry => ({ ...entry, diaryId: transferred.diaryId })));
  expect((await repository.openWorkspace('mock', 'personal', owner)).diaryId).toBe(transferred.diaryId);
  await expect(repository.writeDraft(legacy.diaryId, draft.entryId, 'A late old-tab write.', 1, 1)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  await expect(repository.completeSetup(target.diaryId, '')).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
});

it('refuses legacy transfer once the target account or source ownership changes', async () => {
  const database = new DiaryDatabase(`fictional-account-transfer-conflict-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const owner = '11111111-1111-4111-8111-111111111111';
  const legacy = await repository.openWorkspace('mock', 'personal');
  const target = await repository.openWorkspace('mock', 'personal', owner);
  await repository.completeSetup(target.diaryId, 'An existing fictional account world.');
  await expect(repository.claimLegacyWorkspace('mock', owner, legacy.diaryId, target.diaryId)).rejects.toMatchObject({ code: 'CONFLICT' });
  expect((await repository.openWorkspace('mock', 'personal', owner)).diaryId).toBe(target.diaryId);
  expect((await repository.openWorkspace('mock', 'personal')).diaryId).toBe(legacy.diaryId);
});

it('rolls a failed ownership transfer back without losing either account or sample data', async () => {
  const database = new DiaryDatabase(`fictional-account-transfer-failure-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const owner = '11111111-1111-4111-8111-111111111111';
  const legacy = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(legacy.diaryId, 'A fictional world protected by the transaction.');
  const draft = await repository.createDraft(legacy.diaryId, '2026-12-28');
  await repository.saveEntry(legacy.diaryId, draft.entryId, 'Fictional words protected by the transaction.', 0, 0);
  const target = await repository.openWorkspace('mock', 'personal', owner);
  const sample = await repository.openWorkspace('mock', 'sample');
  const before = await repository.getLibrarySnapshot(legacy.diaryId);
  const beforeSample = await repository.getLibrarySnapshot(sample.diaryId);
  database.diaries.hook('creating', () => { throw new Error('Fictional disk failure during transfer.'); });
  await expect(repository.claimLegacyWorkspace('mock', owner, legacy.diaryId, target.diaryId)).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
  expect(await repository.getLibrarySnapshot(legacy.diaryId)).toEqual(before);
  expect(await repository.getDiary(target.diaryId)).toEqual(target);
  expect(await repository.getLibrarySnapshot(sample.diaryId)).toEqual(beforeSample);
});
