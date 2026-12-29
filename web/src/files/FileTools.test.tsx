import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';

const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.restoreAllMocks(); await Promise.all(databases.splice(0).map(db => db.delete())); });
function Location() { const location = useLocation(); return <output aria-label="Test location">{location.pathname + location.search}</output>; }
async function open() {
  const db = new DiaryDatabase(`file-tools-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db), diary = await repository.openWorkspace('mock', 'sample');
  const before = await repository.getLibrarySnapshot(diary.diaryId);
  render(<MemoryRouter initialEntries={['/files?workspace=sample']}><App repository={repository} initialProfile="mock"/><Location/></MemoryRouter>);
  await screen.findByRole('heading', { name: 'All files' });
  await waitFor(() => expect(document.querySelectorAll('.file-card')).toHaveLength(7));
  return { repository, diary, before };
}

it('keeps the archive compact and opens an editable local search with focus restoration and no data writes', async () => {
  const { repository, diary, before } = await open();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument(); expect(screen.queryByRole('combobox', { name: 'Story style' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Search files' }));
  const dialog = screen.getByRole('dialog', { name: 'Search files' }), search = within(dialog).getByRole('searchbox', { name: 'Search your files' });
  expect(search).toHaveFocus(); expect(document.body.style.overflow).toBe('hidden');
  fireEvent.change(search, { target: { value: 'A Knock in Reply' } });
  expect(screen.getByLabelText('Test location')).not.toHaveTextContent('Knock');
  expect(within(dialog).getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'View results' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Search files' })).toHaveFocus();
  expect(document.body.style.overflow).not.toBe('hidden');
  expect(document.querySelectorAll('.file-card')).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Search files' }));
  expect(screen.getByRole('searchbox')).toHaveValue('A Knock in Reply');
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Search files' })).toHaveFocus();
  expect(await repository.getLibrarySnapshot(diary.diaryId)).toEqual(before);
});

it('uses the current file type for filter choices and retains selections when the tool is reopened', async () => {
  await open(); await userEvent.click(screen.getByRole('button', { name: /^Stories/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Filter files' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Story style' }), 'fantasy');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Saved language' }), 'hi-IN');
  await userEvent.click(screen.getByRole('button', { name: 'View results' }));
  expect(screen.getByRole('button', { name: 'Filter files' })).toHaveAccessibleDescription('2 filters active');
  await userEvent.click(screen.getByRole('button', { name: 'Filter files' }));
  expect(screen.getByRole('combobox', { name: 'Story style' })).toHaveValue('fantasy');
  expect(screen.getByRole('combobox', { name: 'Saved language' })).toHaveValue('hi-IN');
  await userEvent.click(screen.getByRole('button', { name: 'Close file tools' }));
  await userEvent.click(screen.getByRole('button', { name: /^Diary entries/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Filter files' }));
  expect(screen.queryByRole('combobox', { name: 'Story style' })).not.toBeInTheDocument();
  expect(screen.queryByRole('combobox', { name: 'Saved language' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  await userEvent.click(screen.getByRole('button', { name: 'View results' }));
  expect(document.querySelectorAll('.file-card')).toHaveLength(2);
});

it('supports keyboard tool tabs, traps focus and applies chronological sort without changing saved files', async () => {
  const { repository, diary, before } = await open();
  await userEvent.click(screen.getByRole('button', { name: 'Sort files' }));
  expect(screen.getByRole('radio', { name: 'Newest first' })).toHaveFocus();
  await userEvent.click(screen.getByRole('radio', { name: 'Oldest first' }));
  const view = screen.getByRole('button', { name: 'View results' }); view.focus();
  await userEvent.tab(); expect(screen.getByRole('button', { name: 'Close file tools' })).toHaveFocus();
  await userEvent.tab({ shift: true }); expect(view).toHaveFocus();
  const sort = screen.getByRole('tab', { name: 'Sort' }); sort.focus();
  await userEvent.keyboard('{ArrowRight}'); expect(screen.getByRole('tab', { name: 'Search' })).toHaveFocus();
  expect(screen.getByRole('searchbox')).toBeVisible();
  await userEvent.keyboard('{End}'); expect(screen.getByRole('tab', { name: 'Sort' })).toHaveFocus();
  expect(screen.getByRole('radio', { name: 'Oldest first' })).toBeChecked();
  await userEvent.click(view);
  const dates = [...document.querySelectorAll('.file-card time')].map(element => element.getAttribute('datetime'));
  expect(dates).toEqual([...dates].sort());
  expect(screen.getByRole('button', { name: 'Sort files' })).toHaveAccessibleDescription('Oldest first');
  expect(await repository.getLibrarySnapshot(diary.diaryId)).toEqual(before);
});
