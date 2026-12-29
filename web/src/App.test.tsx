import 'fake-indexeddb/auto';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiaryApp as App } from './App';
import { DiaryDatabase, DiaryRepository, StorageError } from './storage';

const databases: DiaryDatabase[] = [];
function testRepository() {
  const database = new DiaryDatabase(`days-retold-ui-${crypto.randomUUID()}`);
  databases.push(database);
  return { database, repository: new DiaryRepository(database) };
}
afterEach(async () => { vi.restoreAllMocks(); await Promise.all(databases.splice(0).map(database => database.delete())); });
function openApp(path = '/', repository = testRepository().repository) {
  return render(<MemoryRouter initialEntries={[path]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
}

async function openWritingPage(repository: DiaryRepository) {
  openApp('/today', repository);
  await userEvent.click(await screen.findByRole('button', { name: 'Skip and start writing' }));
  return screen.findByRole('textbox', { name: 'What stayed with you today?' });
}

async function failSave() {
  const { repository, database } = testRepository();
  const input = await openWritingPage(repository);
  fireEvent.change(input, { target: { value: 'A fictional rainstorm, kept in my own words.' } });
  await screen.findByText('Draft saved');
  vi.spyOn(repository, 'saveEntry').mockRejectedValue(new StorageError('STORAGE_UNAVAILABLE'));
  await userEvent.click(screen.getByRole('button', { name: 'Save entry' }));
  await screen.findByRole('alert');
  return { input, database };
}

describe('the local diary journey', () => {
  it('starts writing directly from the public landing and keeps the optional world in Settings', async () => {
    openApp();
    await userEvent.click(await screen.findByRole('link', { name: 'Start my diary' }));
    expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'World setting' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Settings' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Change world' }));
    expect(await screen.findByRole('textbox', { name: 'World setting' })).toBeVisible();
  });
  it('opens a separate labelled fictional sample without provider requests', async () => {
    const request = vi.spyOn(globalThis, 'fetch');
    const { repository, database } = testRepository();
    openApp('/', repository);
    await userEvent.click(await screen.findByRole('link', { name: /Try a sample/ }));
    expect(await screen.findByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
    expect(screen.getByText('Fictional sample')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Listen$/ })).toBeEnabled());
    expect(request).not.toHaveBeenCalled();
    expect((await database.diaries.where('workspaceKey').equals('mock:personal').first())?.setupComplete).toBe(false);
  });

  it('keeps the fictional original separate and returns to its originating destination', async () => {
    openApp('/sample');
    await screen.findByRole('heading', { name: 'A Knock in Reply' });
    await userEvent.click(screen.getByText('The moment behind the story'));
    expect(screen.getByText('“I finally let someone hear the story I wrote.”')).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Back to diary' }));
    expect(await screen.findByRole('article', { name: 'Saved original' })).toHaveTextContent('I finally let someone hear the story I wrote.');
  });

  it('provides the five destinations with the active page identified', async () => {
    openApp('/today');
    const nav = await screen.findByRole('navigation', { name: 'Your diary' });
    expect(nav).toBeVisible();
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('link', { name: 'My Book' }));
    expect(await screen.findByRole('heading', { name: /Your first chapter/ })).toBeVisible();
    expect(screen.getByRole('link', { name: 'My Book' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens an already accepted sample with local speech and no acceptance action', async () => {
    openApp('/sample');
    expect(await screen.findByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Listen$/ })).toBeEnabled());
    expect(screen.queryByRole('button', { name: /Add to my book|Save/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Browsing makes no provider request/)).toBeVisible();
    expect(screen.getByText('Chapter 2 of 2')).toBeVisible();
  });

  it('preserves literal control-like text as an original only after an explicit committed save', async () => {
    const { repository, database } = testRepository();
    const input = await openWritingPage(repository);
    const original = '  <whisper>मैंने प्रस्ताव नहीं भेजा। [SIGH]\nA fictional door.  ';
    fireEvent.change(input, { target: { value: original } });
    await screen.findByText('Draft saved');
    expect((await database.entries.toArray())[0].originalText).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    expect(await screen.findByText('Entry saved')).toBeVisible();
    expect((await database.entries.toArray())[0].originalText).toBe(original);
    expect(await database.chapters.count()).toBe(0);
  });

  it('keeps typed words visible and never claims a failed save succeeded', async () => {
    const { input, database } = await failSave();
    expect(input).toHaveValue('A fictional rainstorm, kept in my own words.');
    expect(screen.queryByText('Entry saved')).not.toBeInTheDocument();
    expect((await database.entries.toArray())[0].originalText).toBeNull();
  });

  it('retries opening a page after a temporary storage failure with the same workspace', async () => {
    const { repository } = testRepository();
    const diary = await repository.openWorkspace('mock', 'personal');
    await repository.completeSetup(diary.diaryId, '');
    vi.spyOn(repository, 'getTodayDraft').mockRejectedValueOnce(new StorageError('STORAGE_UNAVAILABLE'));
    openApp('/today', repository);
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Retry storage' }));
    await waitFor(() => {
      const field = screen.getByRole('textbox', { name: 'What stayed with you today?' });
      expect(field).toBeVisible();
      expect(field).not.toHaveAttribute('id', 'volatile-entry');
      expect(screen.queryByText('Opening your page…')).not.toBeInTheDocument();
    });
  });

  it('recovers volatile words into a separate page instead of overwriting an earlier draft', async () => {
    const { repository, database } = testRepository();
    const diary = await repository.openWorkspace('mock', 'personal');
    await repository.completeSetup(diary.diaryId, '');
    const earlier = await repository.getTodayDraft(diary.diaryId, '2026-12-25');
    await repository.writeDraft(diary.diaryId, earlier.entryId, 'An earlier fictional draft.', earlier.revision, earlier.draftRevision);
    vi.spyOn(repository, 'getTodayDraft').mockRejectedValueOnce(new StorageError('STORAGE_UNAVAILABLE'));
    openApp('/today', repository);
    await screen.findByRole('alert');
    fireEvent.change(screen.getByRole('textbox', { name: 'What stayed with you today?' }), { target: { value: 'Recovered fictional words.' } });
    await userEvent.click(screen.getByRole('button', { name: 'Retry storage' }));
    await screen.findByText('Draft saved');
    expect((await database.entries.get([diary.diaryId, earlier.entryId]))?.draftText).toBe('An earlier fictional draft.');
    expect((await database.entries.toArray()).some(entry => entry.entryId !== earlier.entryId && entry.draftText === 'Recovered fictional words.')).toBe(true);
  });

  it('does not import a known diary’s volatile words into its replacement after reset', async () => {
    const { repository, database } = testRepository();
    const diary = await repository.openWorkspace('mock', 'personal');
    await repository.completeSetup(diary.diaryId, '');
    vi.spyOn(repository, 'getTodayDraft').mockRejectedValueOnce(new StorageError('STORAGE_UNAVAILABLE'));
    openApp('/today', repository);
    await screen.findByRole('alert');
    fireEvent.change(screen.getByRole('textbox', { name: 'What stayed with you today?' }), { target: { value: 'OLD_DIARY_FICTIONAL_BUFFER' } });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await userEvent.click(screen.getByRole('button', { name: 'Retry storage' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Skip and start writing' }));
    expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('');
    expect(await screen.findByRole('button', { name: 'Copy earlier words' })).toBeVisible();
    expect((await database.entries.toArray()).some(entry => entry.draftText?.includes('OLD_DIARY_FICTIONAL_BUFFER'))).toBe(false);
  });

  it('requires an explicit discard before reopening a failed unsaved page', async () => {
    const { input } = await failSave();
    await userEvent.click(screen.getByRole('button', { name: 'Reopen diary' }));
    expect(await screen.findByRole('dialog', { name: 'Reopen this diary?' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(input).toHaveValue('A fictional rainstorm, kept in my own words.');
  });

  it('keeps a staged edit separate and cancel restores the saved original', async () => {
    const { repository, database } = testRepository();
    const diary = await repository.openWorkspace('mock', 'personal');
    await repository.completeSetup(diary.diaryId, '');
    const draft = await repository.getTodayDraft(diary.diaryId, '2026-12-25');
    const saved = await repository.saveEntry(diary.diaryId, draft.entryId, 'The fictional original.', draft.revision, draft.draftRevision);
    openApp(`/diary?entry=${saved.entryId}`, repository);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'What stayed with you today?' }), { target: { value: 'A changed draft.' } });
    await screen.findByText('Draft saved');
    expect((await database.entries.get([diary.diaryId, saved.entryId]))?.originalText).toBe('The fictional original.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel edit' }));
    await waitFor(() => expect(screen.getByRole('article', { name: 'Saved original' })).toHaveTextContent('The fictional original.'));
    expect((await database.entries.get([diary.diaryId, saved.entryId]))?.draftText).toBeNull();
  });

  it('opens a just-saved page for editing in the same session and preserves unfinished edits', async () => {
    const { repository, database } = testRepository();
    const input = await openWritingPage(repository);
    fireEvent.change(input, { target: { value: 'A fictional original, saved on Today.' } });
    await screen.findByText('Draft saved');
    await userEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    await screen.findByText('Entry saved');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
    expect(editor).toHaveValue('A fictional original, saved on Today.');
    fireEvent.change(editor, { target: { value: 'The unfinished fictional edit.' } });
    await screen.findByText('Draft saved');
    await userEvent.click(screen.getByRole('link', { name: 'Diary' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Resume edit' }));
    expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('The unfinished fictional edit.');
    expect((await database.entries.toArray())[0].originalText).toBe('A fictional original, saved on Today.');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('article', { name: 'Saved original' })).toHaveTextContent('The unfinished fictional edit.');
  });
});
