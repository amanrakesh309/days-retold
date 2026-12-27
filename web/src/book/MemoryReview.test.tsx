import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { StoryResponse } from '../../../contracts/api';
import { WorkspaceProvider } from '../app/WorkspaceContext';
import { DiaryDatabase, DiaryRepository, type MemorySnapshot } from '../storage';
import { MemoryReview } from './MemoryReview';

const databases: DiaryDatabase[] = [];
beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('No network belongs in chapter acceptance.'); })));
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });
async function setup(memory: MemorySnapshot | null = null, identity = true, staged = false, fixture: { original?: string; story?: StoryResponse } = {}) {
  const db = new DiaryDatabase(`p5-memory-ui-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db); const diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, 'A fictional city of doors.');
  if (memory) {
    const earlierDraft = await repository.createDraft(diary.diaryId, '2026-12-25');
    const earlierEntry = await repository.saveEntry(diary.diaryId, earlierDraft.entryId, 'An earlier fictional original.', 0, 0);
    const earlierTake = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, earlierEntry.entryId, 'fantasy')).guard, 'An earlier fictional excerpt.', 'en-IN', {
      story: { title: 'The earlier door', scene: 'The fictional Keeper found a door.', proposal: { bookTitle: memory.bookTitle, alias: memory.alias, detail: null, recap: memory.recap, thread: memory.thread } },
      provider: 'fixture', model: 'fixture-v1', operationId: 'earlier-fictional-operation',
    });
    await db.chapters.add({ diaryId: diary.diaryId, number: 1, entryId: earlierEntry.entryId, takeId: earlierTake.takeId, acceptedAt: '2026-12-25T00:00:00Z', memory });
    await db.diaries.update(diary.diaryId, { latestChapterNumber: 1, bookRevision: 1 });
  }
  const draft = await repository.createDraft(diary.diaryId, '2026-12-29');
  const entry = await repository.saveEntry(diary.diaryId, draft.entryId, fixture.original ?? 'A fictional original stays intact.', 0, 0);
  const take = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard, fixture.original ?? 'A fictional excerpt.', 'en-IN', {
    story: fixture.story ?? { title: 'The Lantern', scene: 'The fictional Keeper held a lantern.', proposal: { bookTitle: identity ? 'A Book of Lanterns' : null, alias: identity ? 'The Keeper' : null, detail: { kind: 'object', name: 'Lantern', fact: 'It glows at dusk.' }, recap: 'The Keeper found a lantern.', thread: 'Who lit it?' } },
    provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-operation',
  });
  if(staged) await repository.writeDraft(diary.diaryId,entry.entryId,'An unfinished correction.',entry.revision,entry.draftRevision);
  const onAccepted = vi.fn(); const onCancel = vi.fn();
  const view = render(<MemoryRouter><WorkspaceProvider repository={repository} initialProfile="mock"><button type="button">Background action</button><MemoryReview takeId={take.takeId} onAccepted={onAccepted} onCancel={onCancel}/></WorkspaceProvider></MemoryRouter>);
  return { db, repository, diary, entry, take, onAccepted, onCancel, unmount: view.unmount };
}
const fullMemory: MemorySnapshot = { bookTitle: 'The Established Book', alias: 'The Established Keeper', facts: [
  { id: 'door', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' },
  { id: 'bell', kind: 'object', name: 'Bell', fact: 'It rings once.' },
  { id: 'courier', kind: 'person', name: 'Courier', fact: 'They carry letters.' },
], recap: 'The Keeper chose the door.', thread: null };

describe('explicit local chapter confirmation', () => {
  it('saves the exact proposed Blue Door fact only after confirmation and retains it for the next entry after reopening storage', async () => {
    const detail = { kind: 'place' as const, name: 'Blue Door', fact: 'The Keeper chose it from three doors.' };
    const { db, repository, diary, onAccepted, unmount } = await setup(null, true, false, {
      original: 'I had three ideas. I chose one and called it the Blue Door.',
      story: { title: 'A Door Chosen', scene: 'The Keeper chose the Blue Door from three waiting doors.', proposal: {
        bookTitle: 'The Chosen Door', alias: 'The Keeper', detail, recap: 'The Keeper chose the Blue Door.', thread: 'What waits beyond it?',
      } },
    });
    const preview = await screen.findByRole('region', { name: 'Approved memory preview' });
    expect(preview).toHaveTextContent('Recurring details · 1 of 3');
    expect(preview).toHaveTextContent(detail.name); expect(preview).toHaveTextContent(detail.fact);
    expect(screen.getByRole('checkbox', { name: 'Remember this detail' })).toBeChecked();
    expect(await db.chapters.count()).toBe(0);
    expect((await repository.getBookSnapshot(diary.diaryId)).memory).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm chapter' }));
    await waitFor(() => expect(onAccepted).toHaveBeenCalledOnce());
    expect(await db.chapters.count()).toBe(1);
    const accepted = (await repository.getBookSnapshot(diary.diaryId)).memory!;
    expect(accepted.facts).toEqual([{ id: expect.any(String), ...detail }]);
    expect(accepted.facts[0].id).not.toBe('preview-new-detail');

    unmount(); db.close(); await db.open();
    const reopenedRepository = new DiaryRepository(db);
    const draft = await reopenedRepository.createDraft(diary.diaryId, '2026-12-30');
    const continuation = await reopenedRepository.saveEntry(diary.diaryId, draft.entryId, 'Aaj pehli baar kisi aur ne meri banayi hui kahani suni.', 0, 0);
    const next = await reopenedRepository.getStorySnapshot(diary.diaryId, continuation.entryId, 'fantasy');
    expect(next.memory?.facts).toEqual(accepted.facts);
    expect(next.memory?.alias).toBe('The Keeper'); expect(next.diary.latestChapterNumber).toBe(1);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('does not invent a recurring fact from a Blue Door recap and leaves the original and preview untouched on cancel', async () => {
    const { db, repository, diary, entry, take, onAccepted, onCancel } = await setup(null, true, false, {
      original: 'I had three ideas. I chose one and called it the Blue Door.',
      story: { title: 'A Fictional Choice', scene: 'The Keeper stood beside the Blue Door.', proposal: {
        bookTitle: 'The Chosen Door', alias: 'The Keeper', detail: null, recap: 'The Keeper chose the Blue Door.', thread: null,
      } },
    });
    const beforeEntry = await db.entries.get([diary.diaryId, entry.entryId]);
    const beforeTake = await db.takes.get([diary.diaryId, take.takeId]);
    const preview = await screen.findByRole('region', { name: 'Approved memory preview' });
    expect(preview).toHaveTextContent('Recurring details · 0 of 3');
    expect(preview).toHaveTextContent('No recurring details.');
    expect(preview).toHaveTextContent('The Keeper chose the Blue Door.');
    expect(screen.queryByRole('checkbox', { name: 'Remember this detail' })).not.toBeInTheDocument();
    expect(await db.chapters.count()).toBe(0);

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce(); expect(onAccepted).not.toHaveBeenCalled();
    expect(await db.entries.get([diary.diaryId, entry.entryId])).toEqual(beforeEntry);
    expect(await db.takes.get([diary.diaryId, take.takeId])).toEqual(beforeTake);
    expect((await repository.getBookSnapshot(diary.diaryId)).memory).toBeNull();
    expect(await db.chapters.count()).toBe(0); expect(fetch).not.toHaveBeenCalled();
  });
  it('previews the resulting memory and commits once without any provider request', async () => {
    const { db, onAccepted } = await setup();
    expect(await screen.findByRole('dialog', { name: 'What the book will remember' })).toBeVisible();
    expect(await screen.findByRole('textbox', { name: 'Book title' })).toHaveValue('A Book of Lanterns');
    expect(screen.getByRole('textbox', { name: 'Alias' })).toHaveValue('The Keeper');
    expect(screen.getByRole('region', { name: 'Approved memory preview' })).toHaveTextContent('Lantern');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm chapter' }));
    await waitFor(() => expect(onAccepted).toHaveBeenCalledTimes(1));
    expect(await db.chapters.count()).toBe(1); expect(fetch).not.toHaveBeenCalled();
  });
  it('lets the writer provide missing first identity without requesting another story', async () => {
    const { onAccepted } = await setup(null, false);
    await screen.findByRole('textbox', { name: 'Book title' });
    expect(screen.getByRole('button', { name: 'Confirm chapter' })).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Book title' }), { target: { value: 'My Fictional Book' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Alias' }), { target: { value: 'The Lantern Keeper' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirm chapter' }));
    await waitFor(() => expect(onAccepted).toHaveBeenCalledOnce()); expect(fetch).not.toHaveBeenCalled();
  });
  it('requires a replacement or an explicit skip at three facts and preserves established identity', async () => {
    const { db } = await setup(fullMemory);
    await screen.findByText(/Your book keeps/);
    expect(screen.queryByRole('textbox', { name: 'Alias' })).not.toBeInTheDocument();
    expect(screen.getByText(/Your book keeps/)).toHaveTextContent('The Established Keeper');
    expect(screen.getByRole('button', { name: 'Confirm chapter' })).toBeDisabled();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Replace an approved detail' }), 'bell');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm chapter' }));
    await waitFor(async () => expect(await db.chapters.count()).toBe(2));
    const latest = await db.chapters.get([(await db.diaries.toArray())[0].diaryId, 2]);
    expect(latest?.memory.alias).toBe('The Established Keeper'); expect(latest?.memory.facts).toHaveLength(3); expect(latest?.memory.facts.map(fact => fact.name)).toEqual(expect.arrayContaining(['Blue Door', 'Lantern', 'Courier']));
  });
  it('keeps the form and preview when local storage fails instead of claiming acceptance', async () => {
    const { repository, onAccepted } = await setup();
    await screen.findByRole('textbox', { name: 'Book title' });
    vi.spyOn(repository, 'acceptChapter').mockRejectedValueOnce(new Error('fictional quota failure'));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm chapter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
    expect(screen.getByRole('textbox', { name: 'Book title' })).toHaveValue('A Book of Lanterns');
    expect(onAccepted).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm chapter' })).toBeEnabled();
  });
  it('blocks an older review after another tab changes the book and retains the reviewed words', async () => {
    const { db, diary, onAccepted } = await setup();
    await screen.findByRole('textbox', { name: 'Book title' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Recap' }), { target: { value: 'My reviewed fictional recap.' } });
    await db.diaries.update(diary.diaryId, { bookRevision: 1 });
    await screen.findByText(/An older preview may need regeneration/);
    expect(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue('My reviewed fictional recap.');
    expect(screen.getByRole('button', { name: 'Confirm chapter' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Refresh review' })).toBeEnabled();
    expect(onAccepted).not.toHaveBeenCalled(); expect(await db.chapters.count()).toBe(0);
  });
  it('merges repeated confirmation clicks while the local transaction is pending', async () => {
    const { repository, db, onAccepted } = await setup();
    await screen.findByRole('textbox', { name: 'Book title' });
    let release!: () => void; const pending = new Promise<void>(resolve => { release = resolve; });
    const accept = repository.acceptChapter.bind(repository);
    const attempts = vi.spyOn(repository, 'acceptChapter').mockImplementation(async (...args) => { await pending; return accept(...args); });
    const confirm = screen.getByRole('button', { name: 'Confirm chapter' });
    fireEvent.click(confirm); fireEvent.click(confirm); release();
    await waitFor(() => expect(onAccepted).toHaveBeenCalledOnce());
    expect(attempts).toHaveBeenCalledOnce(); expect(await db.chapters.count()).toBe(1);
  });
  it('traps focus through form inputs and cancels with Escape without saving memory', async () => {
    const { db, onCancel } = await setup();
    const title = await screen.findByRole('textbox', { name: 'Book title' });
    title.focus(); await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Confirm chapter' })).toHaveFocus();
    await userEvent.tab(); expect(title).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledOnce(); expect(await db.chapters.count()).toBe(0); expect(fetch).not.toHaveBeenCalled();
  });
});

it('explains an unfinished source edit and prevents accepting it until the edit is resolved',async()=>{
 const {db}=await setup(null,true,true);
 await screen.findByRole('textbox',{name:'Book title'});
 expect(screen.getByRole('button',{name:'Confirm chapter'})).toBeDisabled();
 expect(await screen.findByText('Finish or cancel the entry edit in Diary before adding this preview.')).toBeVisible();
 expect(await db.chapters.count()).toBe(0);
});

it('keeps initial focus at the dialog heading while asynchronous fields mount',async()=>{
 await setup();const heading=await screen.findByRole('heading',{name:'What the book will remember'});
 await screen.findByRole('textbox',{name:'Book title'});expect(heading).toHaveFocus();
 await userEvent.tab({shift:true});expect(screen.getByRole('button',{name:'Confirm chapter'})).toHaveFocus();
});
