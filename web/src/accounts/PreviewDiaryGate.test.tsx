import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { DiaryApp } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';

const databases: DiaryDatabase[] = [];
const owner = '11111111-1111-4111-8111-111111111111';
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });
async function setup() {
  const db = new DiaryDatabase(`fictional-preview-gate-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db);
  const preview = await repository.openWorkspace('mock', 'personal', owner);
  await repository.completeSetup(preview.diaryId, 'A fictional city of paper kites.');
  const draft = await repository.createDraft(preview.diaryId, '2026-12-30');
  await repository.saveEntry(preview.diaryId, draft.entryId, 'A fictional paper kite waited by the window.', 0, 0);
  let posts = 0;
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { if (init?.method === 'POST') posts++; throw new Error('Fictional unavailable processing'); });
  render(<MemoryRouter initialEntries={['/today?start=writing']}><DiaryApp repository={repository} initialProfile="sarvam" ownerId={owner}/></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Your earlier diary is still here' });
  return { db, repository, preview, posts: () => posts };
}
it('requires a choice before a direct writing link can create a new live diary', async () => {
  const { repository, preview, posts } = await setup();
  const target = await repository.openWorkspace('sarvam', 'personal', owner);
  expect(target.setupComplete).toBe(false);
  expect((await repository.getLibrarySnapshot(preview.diaryId)).entries[0].originalText).toBe('A fictional paper kite waited by the window.');
  await userEvent.click(screen.getByRole('button', { name: 'Move my demo diary here' }));
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Your earlier diary is still here' })).not.toBeInTheDocument());
  await userEvent.click(screen.getByRole('link', { name: 'Diary' }));
  for (const copy of await screen.findAllByText('A fictional paper kite waited by the window.')) expect(copy).toBeVisible();
  expect(posts()).toBe(0);
});
it('preserves the earlier diary when the writer explicitly starts a separate one', async () => {
  const { repository, preview, posts } = await setup();
  const before = await repository.getLibrarySnapshot(preview.diaryId);
  await userEvent.click(screen.getByRole('button', { name: 'Start a separate diary' }));
  await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  expect(await repository.getLibrarySnapshot(preview.diaryId)).toEqual(before);
  expect((await repository.openWorkspace('sarvam', 'personal', owner)).setupComplete).toBe(true);
  expect(posts()).toBe(0);
});
