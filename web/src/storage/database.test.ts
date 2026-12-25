import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, expect, it } from 'vitest';
import { DiaryDatabase, STORE_SCHEMA_V1 } from './database';

const databases: Dexie[] = [];
afterEach(async () => {
  for (const database of databases) database.close();
  for (const name of new Set(databases.map(database => database.name))) await Dexie.delete(name);
  databases.length = 0;
});

it('upgrades legacy takes without cues while leaving the original and existing direction untouched', async () => {
  const name = `p1-legacy-${crypto.randomUUID()}`;
  const legacy = new Dexie(name);
  databases.push(legacy);
  legacy.version(1).stores(STORE_SCHEMA_V1);
  const text = '  <whisper>मैंने प्रस्ताव नहीं भेजा। [SIGH]\n';
  await legacy.table('entries').add({ diaryId: 'legacy-diary', entryId: 'source', localDate: '2026-12-25', originalText: text, draftText: null,
    revision: 1, draftRevision: 1, savedAt: '2026-12-25T00:00:00.000Z', createdAt: '2026-12-25T00:00:00.000Z', updatedAt: '2026-12-25T00:00:00.000Z' });
  const take = { diaryId: 'legacy-diary', takeId: 'old-take', entryId: 'source', sourceRevision: 1, reviewedExcerpt: 'A fictional excerpt.',
    style: 'fantasy', baseBookRevision: 0, language: 'en-IN', title: 'A clean title', scene: 'The Blue Door... it knocked back.', proposal: null, provider: 'fixture', model: 'fixture-v1' };
  await legacy.table('takes').add(take);
  await legacy.table('takes').add({ ...take, takeId: 'directed-take', entryId: 'another-source', cues: [{ sentence: 0, emotion: 'whisper', soundAfter: null }] });
  legacy.close();
  const current = new DiaryDatabase(name);
  databases.push(current);
  await current.open();
  expect(current.verno).toBe(2);
  expect(await current.takes.get(['legacy-diary', 'old-take'])).toMatchObject({ title: 'A clean title', scene: 'The Blue Door... it knocked back.', cues: [] });
  expect((await current.takes.get(['legacy-diary', 'directed-take']))?.cues).toEqual([{ sentence: 0, emotion: 'whisper', soundAfter: null }]);
  expect((await current.entries.get(['legacy-diary', 'source']))?.originalText).toBe(text);
});
