import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WorkspaceProvider } from '../app/WorkspaceContext';
import { DiaryDatabase, DiaryRepository, type MemorySnapshot, type Take } from '../storage';
import { Book } from './Book';

const databases: DiaryDatabase[] = [];
const capabilities = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: [], languages: ['en-IN', 'hi-IN'], csrfToken: 'fictional-csrf', story: { provider: 'fixture', model: 'fixture-v1', available: false }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', provider: 'disabled', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(capabilities)))));
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });

async function setup(chapters = 2) {
  const db = new DiaryDatabase(`p5-book-ui-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db); const diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, 'A fictional city of doors.');
  const memory: MemorySnapshot = { bookTitle: 'The Lantern Book', alias: 'The Keeper', facts: [{ id: 'fictional-door', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'The Keeper chose a door.', thread: 'A quiet knock waits.' };
  const takes: Take[] = [];
  for (let number = 1; number <= chapters; number++) {
    const draft = await repository.createDraft(diary.diaryId, number === 1 ? '2026-12-29' : '2026-12-25');
    const entry = await repository.saveEntry(diary.diaryId, draft.entryId, `PRIVATE_ORIGINAL_${number}`, 0, 0);
    const take: Take = { diaryId: diary.diaryId, takeId: crypto.randomUUID(), entryId: entry.entryId, sourceRevision: entry.revision, reviewedExcerpt: `PRIVATE_EXCERPT_${number}`, style: 'fantasy', baseBookRevision: number - 1, language: 'en-IN', title: number === 1 ? 'A Knock in Reply' : 'The Returning Light', scene: number === 1 ? 'The fictional Keeper chose the Blue Door.' : 'The fictional light returned after a quiet gap.', proposal: null, provider: 'fixture', model: 'fixture-v1' };
    takes.push(take); await db.takes.add(take);
    await db.chapters.add({ diaryId: diary.diaryId, number, entryId: entry.entryId, takeId: take.takeId, acceptedAt: `2026-12-${number === 1 ? '29' : '30'}T00:00:00Z`, memory });
  }
  await db.diaries.update(diary.diaryId, { latestChapterNumber: chapters, bookRevision: chapters });
  return { db, repository, diary, takes };
}
function open(repository: DiaryRepository, route = '/book') {
  return render(<MemoryRouter initialEntries={[route]}><WorkspaceProvider repository={repository} initialProfile="mock"><Book/></WorkspaceProvider></MemoryRouter>);
}

describe('a book of accepted chapters', () => {
  it('shows accepted titles in acceptance order without exposing original or reviewed source words', async () => {
    const { repository } = await setup(); open(repository);
    expect(await screen.findByRole('heading', { name: 'The Lantern Book' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Saved storybook' })).not.toBeInTheDocument();
    expect(screen.getByText('The Keeper')).toBeVisible();
    const links = screen.getAllByRole('link', { name: /Chapter [12]/ });
    expect(links[0]).toHaveTextContent('A Knock in Reply'); expect(links[1]).toHaveTextContent('The Returning Light');
    expect(within(links[1]).getByText('The fictional light returned after a quiet gap.')).toBeVisible();
    fireEvent.click(screen.getByText('What your book remembers'));
    expect(within(screen.getByText('What your book remembers').closest('details')!).getByText('The Keeper chose a door.')).toBeVisible();
    expect(screen.queryByText(/PRIVATE_ORIGINAL|PRIVATE_EXCERPT/)).not.toBeInTheDocument();
    expect(vi.mocked(fetch).mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });
  it('reuses the reader with chapter badges and previous and next chapter navigation', async () => {
    const { repository } = await setup(); open(repository, '/book?chapter=2');
    expect(await screen.findByRole('heading', { name: 'The Returning Light' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Saved storybook' })).toBeVisible();
    expect(screen.getByText('Page 2 of 2')).toBeVisible();
    expect(screen.getByText('Chapter 2', { exact: true })).toBeVisible();
    expect(screen.getByText('The fictional light returned after a quiet gap.')).toBeVisible();
    expect(screen.queryByText('Preview', { exact: true })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: /Previous chapter/ }));
    expect(await screen.findByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
    expect(screen.getByText('Page 1 of 2')).toBeVisible();
    expect(screen.getByRole('link', { name: /Next chapter/ })).toBeVisible();
    expect(screen.queryByText(/PRIVATE_ORIGINAL|PRIVATE_EXCERPT/)).not.toBeInTheDocument();
  });
  it('removes a rolled-back open chapter without substituting a different scene', async () => {
    const { repository, db, diary, takes } = await setup(); open(repository, '/book?chapter=2');
    await screen.findByRole('heading', { name: 'The Returning Light' });
    await db.transaction('rw', db.chapters, db.takes, db.diaries, async () => {
      await db.chapters.delete([diary.diaryId, 2]); await db.takes.delete([diary.diaryId, takes[1].takeId]);
      await db.diaries.update(diary.diaryId, { latestChapterNumber: 1, bookRevision: 3 });
    });
    await waitFor(() => expect(screen.queryByText('The fictional light returned after a quiet gap.')).not.toBeInTheDocument());
    expect(await screen.findByText(/This chapter is no longer in your book/)).toBeVisible();
    expect(screen.queryByText('The fictional Keeper chose the Blue Door.')).not.toBeInTheDocument();
  });
  it('links each chapter to its exact original, including entries sharing a date, and retains the contents return', async () => {
    const { repository, db, diary, takes } = await setup();
    await db.entries.update([diary.diaryId, takes[1].entryId], { localDate: '2026-12-29' });
    open(repository, '/book?chapter=2');
    await screen.findByRole('heading', { name: 'The Returning Light' });
    expect(screen.getByRole('link', { name: 'View original diary entry' })).toHaveAttribute('href', `/diary?entry=${takes[1].entryId}`);
    expect(screen.getByRole('link', { name: 'Back to my book' })).toHaveAttribute('href', '/book');
    fireEvent.click(screen.getByRole('link', { name: /Previous chapter/ }));
    await screen.findByRole('heading', { name: 'A Knock in Reply' });
    expect(screen.getByRole('link', { name: 'View original diary entry' })).toHaveAttribute('href', `/diary?entry=${takes[0].entryId}`);
    expect(screen.queryByText(/PRIVATE_ORIGINAL|PRIVATE_EXCERPT/)).not.toBeInTheDocument();
  });
  it('keeps source-entry links inside the sample workspace', async () => {
    const { repository } = await setup(0);
    open(repository, '/book?workspace=sample&chapter=2');
    await screen.findByRole('heading', { name: 'A Knock in Reply' });
    const link = screen.getByRole('link', { name: 'View original diary entry' });
    const url = new URL(link.getAttribute('href')!, 'http://localhost');
    expect(url.searchParams.get('workspace')).toBe('sample');
    const sampleBook = await repository.getBookSnapshot((await repository.openWorkspace('mock', 'sample')).diaryId);
    expect(url.searchParams.get('entry')).toBe(sampleBook.chapters[1].chapter.entryId);
  });
  it('keeps the empty state without inventing a title or past', async () => {
    const { repository } = await setup(0); open(repository);
    expect(await screen.findByRole('heading', { name: 'Your first chapter can begin with any entry.' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Open Diary/ })).toBeVisible();
    expect(screen.queryByText('The Keeper')).not.toBeInTheDocument();
  });
});
