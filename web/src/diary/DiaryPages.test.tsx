import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository, StorageError } from '../storage';
import { localDate } from './DiaryDate';

const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.restoreAllMocks(); await Promise.all(databases.splice(0).map(db => db.delete())); });
function Location() { const location = useLocation(); return <output aria-label="Test location">{location.pathname + location.search}</output>; }
function open(repository: DiaryRepository, route: string) { return render(<MemoryRouter initialEntries={[route]}><App repository={repository} initialProfile="mock"/><Location/></MemoryRouter>); }
async function setup() {
  const db = new DiaryDatabase(`diary-pages-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db), diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, '');
  const first = await repository.createDraft(diary.diaryId, '2020-01-02');
  await repository.saveEntry(diary.diaryId, first.entryId, 'Fictional fixture: Blue Door was closed.', 0, 0);
  const second = await repository.createDraft(diary.diaryId, localDate());
  const saved = await repository.saveEntry(diary.diaryId, second.entryId, 'Fictional fixture: I left a note.', 0, 0);
  return { repository, diary, first, saved };
}
const turn = (name: string) => within(screen.getByRole('navigation', { name: 'Diary pages' })).getByRole('button', { name });
async function turnPage(name: string) { await waitFor(() => expect(turn(name)).toBeEnabled()); await userEvent.click(turn(name)); }
async function newPage() { const action=screen.getByRole('button',{name:'New entry'});await waitFor(()=>expect(action).toBeEnabled());await userEvent.click(action); }

it('turns through chronological pages across gaps, adds a writable page and restores its draft after reopening', async () => {
  const { repository, diary, saved, first } = await setup();
  const view = open(repository, `/today?entry=${saved.entryId}`);
  await screen.findByText('Fictional fixture: I left a note.');
  await waitFor(() => expect(turn('Previous')).toBeEnabled());
  await turnPage('Previous');
  await screen.findByText('Fictional fixture: Blue Door was closed.');
  expect(turn('Previous')).toBeDisabled();
  expect(screen.getByLabelText('Test location')).toHaveTextContent(first.entryId);
  await turnPage('Next'); await screen.findByText('Fictional fixture: I left a note.');
  await newPage();
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  expect(editor).toHaveValue(''); expect(turn('Next')).toBeDisabled();
  fireEvent.change(editor, { target: { value: 'Fictional unsaved draft beside Blue Door.' } });
  await turnPage('Previous'); await screen.findByText('Fictional fixture: I left a note.');
  const pages = await repository.getDiaryPages(diary.diaryId);
  const draft = pages.find(page => page.originalText === null)!;
  expect(draft.draftText).toBe('Fictional unsaved draft beside Blue Door.');
  expect((await repository.getLibrarySnapshot(diary.diaryId)).entries).toHaveLength(2);
  await turnPage('Next');
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue(draft.draftText);
  const route = screen.getByLabelText('Test location').textContent!; expect(route).toContain(`draft=${draft.entryId}`);
  view.unmount(); open(repository, route);
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue(draft.draftText);
  await userEvent.click(screen.getByRole('button', { name: 'Save entry' }));
  await screen.findByRole('heading', { name: 'Saved entry' });
  expect((await repository.getLibrarySnapshot(diary.diaryId)).entries).toHaveLength(3);
});

it('reuses an existing blank page and ignores repeated New entry clicks instead of creating duplicate drafts', async () => {
  const { repository, diary, saved } = await setup();
  const blank = await repository.createDraft(diary.diaryId, localDate());
  open(repository, `/today?entry=${saved.entryId}`); await screen.findByRole('heading', { name: 'Saved entry' });
  expect(turn('Next')).toBeDisabled();
  const create=screen.getByRole('button',{name:'New entry'});await waitFor(()=>expect(create).toBeEnabled());
  fireEvent.click(create); fireEvent.click(create);
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('');
  expect(screen.getByLabelText('Test location')).toHaveTextContent(`draft=${blank.entryId}`);
  expect(await repository.getDiaryPages(diary.diaryId)).toHaveLength(3);
  expect(turn('Next')).toBeDisabled();
});

it('waits for staged writes and keeps failed words on the same page without committing them', async () => {
  const { repository, diary, saved } = await setup();
  open(repository, `/today?entry=${saved.entryId}`); await screen.findByRole('heading', { name: 'Saved entry' });
  expect(turn('Next')).toBeDisabled(); await newPage();
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  vi.spyOn(repository, 'writeDraft').mockRejectedValue(new StorageError('STORAGE_UNAVAILABLE'));
  fireEvent.change(editor, { target: { value: 'Fictional words that must remain on this page.' } });
  await waitFor(() => expect(turn('Previous')).toBeEnabled());
  await turnPage('Previous');
  expect(await screen.findByText('The page could not be turned. Your words are still here. Retry when your draft is saved.')).toBeVisible();
  expect(editor).toHaveValue('Fictional words that must remain on this page.');
  expect(await repository.getDiaryPages(diary.diaryId)).toHaveLength(3);
  expect((await repository.getLibrarySnapshot(diary.diaryId)).entries).toHaveLength(2);
});

it('preserves a staged correction while flipping, leaving the saved original and retellings unchanged', async () => {
  const { repository, diary, saved } = await setup();
  open(repository, `/today?entry=${saved.entryId}`); await screen.findByRole('heading', { name: 'Saved entry' });
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'What stayed with you today?' }), { target: { value: 'Fictional staged correction.' } });
  await turnPage('Previous'); await screen.findByText('Fictional fixture: Blue Door was closed.');
  await turnPage('Next'); await screen.findByText('Fictional fixture: I left a note.');
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('Fictional staged correction.');
  expect(await repository.getEntry(diary.diaryId, saved.entryId)).toMatchObject({ originalText: saved.originalText, draftText: 'Fictional staged correction.', revision: saved.revision });
});

it('rejects a late staged write after a workspace reset without creating pages or changing the sample', async () => {
  const { repository, diary, saved } = await setup();
  const sample = await repository.openWorkspace('mock', 'sample'); const before = await repository.getLibrarySnapshot(sample.diaryId);
  open(repository, `/today?entry=${saved.entryId}`); await screen.findByRole('heading', { name: 'Saved entry' });
  expect(turn('Next')).toBeDisabled(); await newPage();
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  await waitFor(() => expect(turn('Previous')).toBeEnabled());
  const write = repository.writeDraft.bind(repository); let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  vi.spyOn(repository, 'writeDraft').mockImplementation(async (...args) => { await pending; return write(...args); });
  fireEvent.change(editor, { target: { value: 'Fictional words from the removed workspace.' } });
  fireEvent.click(turn('Previous'));
  const fresh = await repository.resetWorkspace('mock', 'personal', diary.diaryId);
  await act(async () => { release(); });
  await screen.findByText('The page could not be turned. Your words are still here. Retry when your draft is saved.');
  expect(editor).toHaveValue('Fictional words from the removed workspace.');
  expect(await repository.getDiaryPages(fresh.diaryId)).toHaveLength(0);
  await expect(repository.getDiaryPages(diary.diaryId)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  expect(await repository.getLibrarySnapshot(sample.diaryId)).toEqual(before);
});

it('does not expose a draft through a saved-entry URL', async () => {
  const { repository, diary } = await setup();
  const draft = await repository.createDraft(diary.diaryId, localDate());
  await repository.writeDraft(diary.diaryId, draft.entryId, 'Fictional staged words.', 0, 0);
  open(repository, `/today?entry=${draft.entryId}`);
  expect(await screen.findByRole('heading', { name: 'That entry is no longer available.' })).toBeVisible();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});
