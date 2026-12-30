import 'fake-indexeddb/auto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Fact, StoryRequest, StoryResponse } from '../../../contracts/api';
import fixture from '../../../fixtures/ten-day-book.json';
import { approvedFantasyContext, sceneEnding } from '../domain/story/context';
import { reviewedRequest } from '../domain/story/review';
import { validateStoryForRequest } from '../api/stories';
import { DiaryDatabase, DiaryRepository, proposeMemory } from './index';

let db: DiaryDatabase;
let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`long-book-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(async () => { await db.delete(); });

it.each([5, 10])('keeps a %i-entry fictional book coherent across reloads using only the accepted head', async count => {
  const diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, fixture.world);
  const sourceIds: string[] = [];
  let previousRecap: string | undefined;
  for (const [index, row] of fixture.entries.slice(0, count).entries()) {
    db.close(); await db.open();
    const draft = await repository.createDraft(diary.diaryId, row.date);
    const entry = await repository.saveEntry(diary.diaryId, draft.entryId, `${row.original}\nUNSHARED_ORIGINAL_${index}`, 0, 0);
    sourceIds.push(entry.entryId);
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const request = reviewedRequest(row.original, 'fantasy', 'en-IN', approvedFantasyContext(snapshot.diary.setting!, snapshot.memory, snapshot.recentChapters, snapshot.lastSceneEnding), []);
    expect(request.style).toBe('fantasy');
    if (request.style !== 'fantasy') throw new Error('Expected fantasy.');
    expect(request.context.recap).toBe(previousRecap);
    expect(request.context.facts?.length ?? 0).toBeLessThanOrEqual(3);
    expect(request.context.recentChapters?.length ?? 0).toBe(Math.min(index, 3));
    if (index) {
      expect(request.context.recentChapters?.at(-1)?.title).toBe(fixture.entries[index - 1].title);
      expect(request.context.lastSceneEnding).toBe(sceneEnding(fixture.entries[index - 1].scene));
    }
    expect(JSON.stringify(request)).not.toMatch(/UNSHARED_ORIGINAL|UNACCEPTED_RED_TOWER|takeId|entryId|diaryId|bookRevision|cues/);
    if (index > 0) {
      expect(request.context.alias).toBe(fixture.alias);
      expect(request.context.facts?.some(fact => fact.name === 'Blue Door')).toBe(true);
    }
    const story: StoryResponse = { title: row.title, scene: row.scene, proposal: {
      bookTitle: index ? null : fixture.bookTitle, alias: index ? null : fixture.alias,
      detail: row.detail as Fact | null, recap: row.recap, thread: row.thread,
      resolvesPreviousThread: index === 9,
    } };
    validateStoryForRequest(story, request);
    const take = await repository.commitTake(snapshot.guard, request.excerpt, request.language,
      { story, provider: 'fixture', model: 'authored-ten-day-fixture', operationId: crypto.randomUUID() }, undefined, request.context);
    expect((await repository.getBookSnapshot(diary.diaryId)).chapters).toHaveLength(index);
    const acceptance = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId);
    const decision = proposeMemory(acceptance.take, acceptance.memory);
    if (row.replaceName) decision.replaceFactId = acceptance.memory!.facts.find(fact => fact.name === row.replaceName)!.id;
    const chapter = await repository.acceptChapter(acceptance.guard, decision);
    expect(await repository.acceptChapter(acceptance.guard, decision)).toEqual(chapter);
    expect(chapter.number).toBe(index + 1);
    expect(chapter.entryId).toBe(entry.entryId);
    expect(chapter.memory.facts.length).toBeLessThanOrEqual(3);
    expect(chapter.memory.alias).toBe(fixture.alias);
    expect(chapter.memory.bookTitle).toBe(fixture.bookTitle);
    previousRecap = row.recap;
    if (index === 1) {
      const rejectedDraft = await repository.createDraft(diary.diaryId, row.date);
      const rejected = await repository.saveEntry(diary.diaryId, rejectedDraft.entryId, 'UNACCEPTED_RED_TOWER', 0, 0);
      const pending = await repository.getStorySnapshot(diary.diaryId, rejected.entryId, 'fantasy');
      await repository.commitTake(pending.guard, 'UNACCEPTED_RED_TOWER', 'en-IN', {
        story: { title: 'Rejected Tower', scene: 'A red tower appeared.', proposal: { bookTitle: null, alias: null, detail: null, recap: 'UNACCEPTED_RED_TOWER', thread: null } },
        provider: 'fixture', model: 'authored-ten-day-fixture', operationId: crypto.randomUUID(),
      });
    }
  }
  db.close(); await db.open();
  const book = await repository.getBookSnapshot(diary.diaryId);
  expect(book.chapters.map(item => item.chapter.entryId)).toEqual(sourceIds);
  expect(book.memory?.facts.map(fact => fact.name)).toEqual(['Blue Door', 'Lantern', 'Bell Tower']);
  expect(book.memory?.thread).toBe(count === 10 ? null : fixture.entries[count - 1].thread);
  expect((await repository.listEntries(diary.diaryId)).filter(entry => entry.originalText !== null)).toHaveLength(count + 1);
  expect(book.chapters[0].chapter.memory.facts).toHaveLength(1);
  expect(book.chapters[0].chapter.memory.recap).toBe(fixture.entries[0].recap);
  if (count === 10) {
    expect(book.memory?.resolvedThreads).toEqual([fixture.entries[8].thread]);
    const last = (await repository.getEntry(diary.diaryId, sourceIds[9]))!;
    const correction = await repository.previewCorrection(diary.diaryId, last.entryId, last.revision, last.draftRevision);
    await repository.saveEntry(diary.diaryId, last.entryId, 'A corrected fictional final day.', last.revision, last.draftRevision, correction);
    const rolledBack = await repository.getStorySnapshot(diary.diaryId, last.entryId, 'fantasy');
    expect(rolledBack.memory?.resolvedThreads).toBeUndefined();
    expect(rolledBack.memory?.thread).toBe(fixture.entries[8].thread);
    expect(rolledBack.recentChapters.map(chapter => chapter.title)).toEqual(fixture.entries.slice(6, 9).map(row => row.title));
    expect((await repository.getEntry(diary.diaryId, sourceIds[0]))?.originalText).toBe(`${fixture.entries[0].original}\nUNSHARED_ORIGINAL_0`);
  }
});

it('keeps the generation packet bounded at 5, 10 and 100 chapters with only the last three accepted opening excerpts', async () => {
  const diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, fixture.world);
  const sizes: number[] = [];
  for (let index = 0; index < 101; index++) {
    const draft = await repository.createDraft(diary.diaryId, '2026-12-10');
    const entry = await repository.saveEntry(diary.diaryId, draft.entryId, 'A fictional new page.', 0, 0);
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const request: StoryRequest = reviewedRequest(entry.originalText!, 'fantasy', 'en-IN', approvedFantasyContext(snapshot.diary.setting!, snapshot.memory, snapshot.recentChapters, snapshot.lastSceneEnding), []);
    if ([5, 10, 100].includes(index)) sizes.push(new TextEncoder().encode(JSON.stringify(request)).length);
    if (request.style !== 'fantasy') throw new Error('Expected fantasy.');
    const story: StoryResponse = { title: 'A New Page', scene: 'The Keeper opened a new page beside the Blue Door.', proposal: {
      bookTitle: index ? null : fixture.bookTitle, alias: index ? null : fixture.alias,
      detail: index ? null : fixture.entries[0].detail as Fact,
      recap: `The Keeper opened page ${index + 1}.`, thread: `What will page ${String(index + 1).padStart(3, '0')} hold?`,
      resolvesPreviousThread: index > 0,
    } };
    const take = await repository.commitTake(snapshot.guard, request.excerpt, request.language,
      { story, provider: 'fixture', model: 'synthetic-growth-check', operationId: crypto.randomUUID() }, undefined, request.context);
    const acceptance = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId);
    await repository.acceptChapter(acceptance.guard, proposeMemory(acceptance.take, acceptance.memory));
  }
  expect(sizes).toHaveLength(3);
  expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(2);
  expect(Math.max(...sizes)).toBeLessThan(1600);
  expect((await repository.getBookSnapshot(diary.diaryId)).chapters).toHaveLength(101);
  expect((await repository.getBookSnapshot(diary.diaryId)).memory?.resolvedThreads).toHaveLength(3);
  const directory = process.env.BETA_CONTINUITY_EVIDENCE_DIR;
  if (directory) {
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, 'context-growth.json'), JSON.stringify({
      mode: 'synthetic Dexie/fake-indexeddb check', providerRequests: 0, modelQualityVerified: false,
      measurements: [5, 10, 100].map((acceptedChapters, index) => ({ acceptedChapters, requestBytes: sizes[index] })),
    }, null, 2) + '\n');
  }
});
