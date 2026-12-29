import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';
const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.restoreAllMocks(); await Promise.all(databases.splice(0).map(db => db.delete())); });
function Location() { const location=useLocation();return <output aria-label="Test location">{location.pathname+location.search}</output>; }
async function open(sample = true) {
  const db = new DiaryDatabase(`file-preview-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db), diary=await repository.openWorkspace('mock', sample ? 'sample' : 'personal');
  let saved;
  if (!sample) {
    await repository.completeSetup(diary.diaryId,'');const entry=await repository.createDraft(diary.diaryId,'2026-12-29');
    saved=await repository.saveEntry(diary.diaryId,entry.entryId,'Fictional fixture: Blue Door.\nI did not open it.',0,0);
  }
  const before=await repository.getLibrarySnapshot(diary.diaryId);
  render(<MemoryRouter initialEntries={[`/files${sample?'?workspace=sample':''}`]}><App repository={repository} initialProfile="mock"/><Location/></MemoryRouter>);
  await screen.findByRole('heading',{name:'All files'});await waitFor(()=>expect(document.querySelectorAll('.file-record')).toHaveLength(sample?7:1));
  return { repository,diary,before,saved };
}

it('switches gallery/list and reads an original once in a quick preview without changing its saved data', async () => {
  const {repository,diary,before,saved}=await open(false);
  const card=document.querySelector('.file-record')!;
  expect(within(card as HTMLElement).getByRole('heading').textContent).toBe('Fictional fixture: Blue Door.');
  expect(card.querySelector('.file-preview')?.textContent).toBe('I did not open it.');
  expect(card.querySelector('.file-card-art img')).toHaveAttribute('alt','');
  await userEvent.click(screen.getByRole('button',{name:'List view'}));
  expect(document.querySelector('.file-results')).toHaveClass('file-results--list');
  const opener=screen.getByRole('button',{name:'Preview Fictional fixture: Blue Door.'});await userEvent.click(opener);
  const dialog=screen.getByRole('dialog');expect(dialog.querySelector('.file-peek-prose')?.textContent).toBe(saved!.originalText);
  expect(within(dialog).getByRole('button',{name:'Close preview'})).toHaveFocus();
  await userEvent.keyboard('{Escape}');expect(opener).toHaveFocus();expect(document.querySelector('.file-results')).toHaveClass('file-results--list');
  expect(await repository.getLibrarySnapshot(diary.diaryId)).toEqual(before);
});
it('returns from a preview to the same search and releases all scroll locks when opening the full story', async () => {
  await open();await userEvent.click(screen.getByRole('button',{name:'Search files'}));
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'A Knock in Reply'}});
  const opener=screen.getByRole('button',{name:'Preview A Knock in Reply'});await userEvent.click(opener);
  expect(screen.getAllByRole('dialog')).toHaveLength(1);expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  await userEvent.keyboard('{Escape}');expect(screen.getByRole('searchbox')).toHaveValue('A Knock in Reply');expect(opener).toHaveFocus();expect(document.body.style.overflow).toBe('hidden');
  await userEvent.click(opener);await userEvent.click(screen.getByRole('link',{name:'Read story'}));
  await waitFor(()=>expect(screen.getByLabelText('Test location')).toHaveTextContent('view=story'));
  expect(document.body.style.overflow).not.toBe('hidden');
});
it('previews only accepted book contents and links to their real chapter numbers', async () => {
  const {before,repository,diary}=await open();
  await userEvent.click(screen.getByRole('button',{name:`Preview ${before.chapters.at(-1)!.memory.bookTitle}`}));
  const contents=screen.getByRole('navigation',{name:'Chapters'});
  expect(within(contents).getAllByRole('link')).toHaveLength(before.chapters.length);
  for(const chapter of before.chapters) expect(within(contents).getByRole('link',{name:new RegExp(`Chapter ${chapter.number}`)})).toHaveAttribute('href',`/book?workspace=sample&chapter=${chapter.number}`);
  expect(await repository.getLibrarySnapshot(diary.diaryId)).toEqual(before);
});
it.each([false, true])('stops showing a deleted original and restores focus (search panel: %s)', async (fromSearch) => {
  const {repository,diary,saved}=await open(false);
  if (fromSearch) await userEvent.click(screen.getByRole('button',{name:'Search files'}));
  await userEvent.click(screen.getByRole('button',{name:'Preview Fictional fixture: Blue Door.'}));
  await act(async()=>{await repository.deleteEntry(diary.diaryId,saved!.entryId,saved!.revision,saved!.draftRevision);});
  expect(await screen.findByRole('heading',{name:'This file is no longer available.'})).toBeVisible();
  expect(screen.queryByText('I did not open it.')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button',{name:'Close preview'}));
  expect(fromSearch ? screen.getByRole('button',{name:'Close file tools'}) : screen.getByRole('heading',{name:'All files'})).toHaveFocus();
});
