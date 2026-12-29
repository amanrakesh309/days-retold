import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';
import { isoDay } from '../domain/calendar';

const databases: DiaryDatabase[] = [];
function repository() { const db = new DiaryDatabase(`journal-workspace-ui-${crypto.randomUUID()}`); databases.push(db); return new DiaryRepository(db); }
function Location() { const location = useLocation(), navigate = useNavigate(); return <><output aria-label="Test location">{location.pathname + location.search}</output><button onClick={() => navigate(-1)}>Test back</button></>; }
function open(route: string, data: DiaryRepository) { return render(<MemoryRouter initialEntries={[route]}><App repository={data} initialProfile="mock"/><Location/></MemoryRouter>); }
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); document.documentElement.lang = 'en'; });

it('starts on the public landing, saves directly in the spread, and reopens that original from the real calendar', async () => {
  const data = repository();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Fictional offline service')));
  open('/', data);
  expect(await screen.findByRole('navigation', { name: 'About Days Retold' })).toBeVisible();
  expect(screen.queryByRole('navigation', { name: 'Your diary' })).not.toBeInTheDocument();
  await userEvent.click(await screen.findByRole('link', { name: 'Start my diary' }));
  const words = 'Fictional fixture: Blue Door stayed closed today.';
  fireEvent.change(await screen.findByRole('textbox', { name: 'What stayed with you today?' }), { target: { value: words } });
  await userEvent.click(screen.getByRole('button', { name: 'Save entry' }));
  await screen.findByRole('heading', { name: 'Saved entry' });
  await userEvent.click(screen.getByRole('link', { name: 'Home' }));
  await screen.findByRole('heading', { name: 'Your days, kept close.' });
  const calendar = screen.getByRole('region', { name: 'Your calendar' });
  const savedDate = await within(calendar).findByRole('link', { name: /1 saved/ });
  expect(savedDate).toHaveAttribute('href', expect.stringContaining('entry='));
  await userEvent.click(savedDate);
  expect(await screen.findByText(words)).toBeVisible();
  expect(screen.getByRole('navigation', { name: 'Diary pages' })).toBeVisible();
  expect((await data.getLibrarySnapshot((await data.openWorkspace('mock', 'personal')).diaryId)).entries[0]).toMatchObject({ localDate: isoDay(), originalText: words });
  expect(vi.mocked(fetch).mock.calls.every(([, init]) => !init || init.method === 'GET')).toBe(true);
});

it('switches the app interface to Hindi and persists it without translating originals, titles or book memory', async () => {
  const data = repository(); const sample = await data.openWorkspace('mock', 'sample');
  const before = await data.getLibrarySnapshot(sample.diaryId);
  open('/book?workspace=sample', data);
  await screen.findByRole('heading', { name: before.chapters.at(-1)!.memory.bookTitle });
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Interface language' }), 'hi');
  expect(await screen.findByRole('link', { name: 'मेरी किताब' })).toBeVisible();
  expect(document.documentElement.lang).toBe('hi');
  expect(screen.getByRole('heading', { name: before.chapters.at(-1)!.memory.bookTitle })).toBeVisible();
  const after = await data.getLibrarySnapshot(sample.diaryId);
  expect(after.entries).toEqual(before.entries); expect(after.takes).toEqual(before.takes); expect(after.chapters).toEqual(before.chapters);
  expect(after.diary).toMatchObject({ interfaceLanguage: 'hi', bookRevision: before.diary.bookRevision });
  await userEvent.click(screen.getByRole('link', { name: 'सभी फ़ाइलें' }));
  expect(await screen.findByRole('heading', { name: 'सभी फ़ाइलें' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'फ़ाइलें खोजें' }));
  expect(screen.getByRole('searchbox', { name: 'अपनी फ़ाइलों में खोजें' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'फ़ाइलों के विकल्प बंद करें' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'इंटरफ़ेस की भाषा' }), 'en');
  await userEvent.click(await screen.findByRole('button', { name: 'Search files' }));
  expect(await screen.findByRole('searchbox', { name: 'Search your files' })).toBeVisible();
});

it('filters the local archive using real metadata, keeps private search out of URLs, and restores filters on back', async () => {
  const data = repository(); const diary = await data.openWorkspace('mock', 'sample');
  const library = await data.getLibrarySnapshot(diary.diaryId);
  open('/files?workspace=sample', data);
  await screen.findByRole('heading', { name: 'All files' });
  await waitFor(() => expect(document.querySelectorAll('.file-card')).toHaveLength(library.entries.length + library.takes.length + 1));
  await userEvent.click(screen.getByRole('button', { name: /^Stories/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Filter files' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Story style' }), 'fantasy');
  await userEvent.click(screen.getByRole('tab', { name: 'Search' }));
  const take = library.takes.find(item => item.style === 'fantasy')!;
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search your files' }), { target: { value: take.title } });
  expect(screen.getByLabelText('Test location')).not.toHaveTextContent(take.title);
  const heading = await screen.findByRole('heading', { name: take.title });
  await userEvent.click(heading.closest('a')!);
  await screen.findByRole('heading', { name: take.title });
  await userEvent.click(screen.getByRole('button', { name: 'Test back' }));
  await userEvent.click(screen.getByRole('button', { name: 'Search files' }));
  expect(await screen.findByRole('searchbox', { name: 'Search your files' })).toHaveValue(take.title);
  await userEvent.click(screen.getByRole('tab', { name: 'Filters' }));
  expect(screen.getByRole('combobox', { name: 'Story style' })).toHaveValue('fantasy');
  await userEvent.click(screen.getByRole('button', { name: 'Close file tools' }));
  await userEvent.click(screen.getByRole('button', { name: /^Diary entries/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Filter files' }));
  expect(screen.queryByRole('combobox', { name: 'Story style' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  await userEvent.click(screen.getByRole('button', { name: 'View results' }));
  await waitFor(() => expect(document.querySelectorAll('.file-card')).toHaveLength(library.entries.length));
});
