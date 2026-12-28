import sample from '../../../fixtures/public-sample.json';
import type { NarrationCue } from '../../../contracts/api';
import type { Chapter, Diary, Entry, MemorySnapshot, Take } from './models';

/** Bundled fictional content only. Called inside the selected workspace transaction. */
export function preparedSample(diary: Diary): { diary: Diary; entries: Entry[]; takes: Take[]; chapters: Chapter[] } {
  const entries: Entry[] = [], takes: Take[] = [], chapters: Chapter[] = [];
  let memory: MemorySnapshot | undefined;
  for (const [index, row] of sample.chapters.entries()) {
    const entryId = crypto.randomUUID();
    const timestamp = `${row.date}T12:00:00.000Z`;
    entries.push({ diaryId: diary.diaryId, entryId, localDate: row.date, createdAt: timestamp, updatedAt: timestamp,
      originalText: row.original, draftText: null, revision: 1, draftRevision: 0, savedAt: timestamp });
    const take: Take = { diaryId: diary.diaryId, entryId, takeId: crypto.randomUUID(), sourceRevision: 1,
      reviewedExcerpt: row.original, reviewedContext: { setting: sample.setting, ...(memory ? { alias: memory.alias,
        facts: memory.facts.map(({ kind, name, fact }) => ({ kind, name, fact })), recap: memory.recap, thread: memory.thread ?? undefined } : {}) },
      style: 'fantasy', baseBookRevision: index, language: 'en-IN', title: row.title, scene: row.scene,
      cues: row.cues as NarrationCue[], proposal: null, provider: 'fixture', model: 'prepared-sample-v1',
      translation: { title: row.hindiTitle, text: row.hindi, language: 'hi-IN', provider: 'fixture', model: 'prepared-sample-v1' }, translationRevision: 1 };
    takes.push(take, { ...take, takeId: crypto.randomUUID(), style: 'comedy', baseBookRevision: null, reviewedContext: undefined,
      title: row.comedyTitle, scene: row.comedy, cues: [], translation: { title: row.comedyHindiTitle, text: row.comedyHindi, language: 'hi-IN', provider: 'fixture', model: 'prepared-sample-v1' } });
    memory = { bookTitle: sample.bookTitle, alias: sample.alias,
      facts: [{ id: 'sample-blue-door', kind: 'place', name: 'Blue Door', fact: 'The Architect chose it at dusk.' }],
      recap: row.recap, thread: row.thread };
    chapters.push({ diaryId: diary.diaryId, number: index + 1, entryId, takeId: take.takeId, acceptedAt: timestamp,
      memory: structuredClone(memory) });
  }
  return { diary: { ...diary, setting: sample.setting, sampleVersion: sample.version,
    latestChapterNumber: chapters.length, bookRevision: chapters.length }, entries, takes, chapters };
}
