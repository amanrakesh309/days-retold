import 'fake-indexeddb/auto';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';
import type { RecordingPreferences } from '../domain/preferences';

const databases: DiaryDatabase[] = [];
const caps = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories', 'translations'], languages: ['en-IN', 'hi-IN'], csrfToken: null,
  story: { provider: 'fixture', model: 'fixture-v1', available: true }, access: { operatorLoginAvailable: false, authenticated: false },
  narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });
async function setup(route = '/settings', recordingPreferences?: RecordingPreferences) {
  const db = new DiaryDatabase(`settings-${crypto.randomUUID()}`); databases.push(db); const repository = new DiaryRepository(db);
  const personal = await repository.openWorkspace('mock', 'personal'); await repository.completeSetup(personal.diaryId, 'A fictional city of paper lanterns.');
  if (recordingPreferences) await repository.setPreferences(personal.diaryId, { recordingPreferences });
  const draft = await repository.createDraft(personal.diaryId, '2026-12-26');
  await repository.saveEntry(personal.diaryId, draft.entryId, 'A fictional paper boat waited by the window.', 0, 0);
  const sample = await repository.openWorkspace('mock', 'sample');
  render(<MemoryRouter initialEntries={[route]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
  await screen.findByRole('heading', { name: route.includes('tab=guide') ? 'How to use Days Retold' : 'Settings' }); return { db, personal, sample };
}
describe('workspace settings', () => {
  it('keeps duplicate recording dropdowns out of Settings and preserves recording choices when artwork changes', async () => {
    let posts = 0;
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { if (init?.method === 'POST') posts++; return new Response(JSON.stringify(caps)); });
    const recordingPreferences: RecordingPreferences = { languageCode: 'hi-IN', mode: 'transcribe', autoTranscribe: true };
    const { db, personal } = await setup('/settings', recordingPreferences);
    expect(screen.queryByRole('combobox', { name: 'Default speech language' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Transcript format' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Transcribe automatically after stopping' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Quiet pages' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }));
    await screen.findByText('Preferences saved in this browser.');
    const saved = await db.diaries.get(personal.diaryId);
    expect(saved?.bookArtwork).toBe('quiet');
    expect(saved?.recordingPreferences).toEqual(recordingPreferences);
    expect((await db.entries.toArray()).find(entry => entry.diaryId === personal.diaryId)?.originalText).toBe('A fictional paper boat waited by the window.');
    expect(posts).toBe(0);
  });
  it('shows the active world and real access state without sending diary content', async () => {
    const requests: { url: string; method: string }[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => { requests.push({ url, method: init?.method ?? 'GET' }); return new Response(JSON.stringify(caps)); });
    const { db, personal } = await setup();
    expect(await screen.findByText('A fictional city of paper lanterns.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to writing' })).toHaveAttribute('href', '/today');
    expect(screen.getByRole('button', { name: 'Clear my diary' })).toBeEnabled();
    expect(screen.queryByText(/Demo|fixture-v1/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'How to use' }));
    await screen.findByRole('heading', { name: 'How to use Days Retold' });
    expect(screen.getByText('fixture-v1')).not.toBeVisible();
    await userEvent.click(screen.getByText('Service details', { exact: true }));
    expect(screen.getByText('fixture-v1')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Manage processing access' })).not.toBeInTheDocument();
    expect(requests).toEqual([{ url: '/api/v1/capabilities', method: 'GET' }]);
    expect((await db.entries.toArray()).find(entry => entry.diaryId === personal.diaryId)?.originalText).toBe('A fictional paper boat waited by the window.');
  });
  it('confirms only a sample reset, rotates its ID and preserves the personal diary', async () => {
    let posts = 0; vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { if (init?.method === 'POST') posts++; return new Response(JSON.stringify(caps)); });
    const { db, personal, sample } = await setup('/settings?workspace=sample');
    const before = (await db.entries.toArray()).filter(entry => entry.diaryId === personal.diaryId);
    expect(screen.getByRole('link', { name: 'Back to writing' })).toHaveAttribute('href', '/today?workspace=sample');
    expect(screen.queryByRole('button', { name: 'Clear my diary' })).not.toBeInTheDocument();
    const reset = screen.getByRole('button', { name: 'Reset sample' }); await userEvent.click(reset);
    let dialog = await screen.findByRole('dialog', { name: 'Reset the sample?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' })); expect(reset).toHaveFocus();
    expect((await db.diaries.toArray()).find(diary => diary.purpose === 'sample')?.diaryId).toBe(sample.diaryId);
    await userEvent.click(reset); dialog = await screen.findByRole('dialog', { name: 'Reset the sample?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reset sample' }));
    await screen.findByRole('heading', { name: 'A Knock in Reply' });
    expect((await db.diaries.toArray()).find(diary => diary.purpose === 'sample')?.diaryId).not.toBe(sample.diaryId);
    expect((await db.entries.toArray()).filter(entry => entry.diaryId === personal.diaryId)).toEqual(before);
    expect(posts).toBe(0);
  });
  it('keeps local controls available when access details fail, without implying an authenticated session', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error('Fictional unavailable service'); });
    await setup();
    expect(screen.getByRole('button', { name: 'Clear my diary' })).toBeEnabled();
    await userEvent.click(screen.getByRole('link', { name: 'How to use' }));
    await userEvent.click(screen.getByText('Service details', { exact: true }));
    expect(await screen.findByText('Service details are unavailable. Your saved writing stays in this browser.')).toBeVisible();
    expect(screen.queryByText('Signed in as the operator.')).not.toBeInTheDocument();
  });
  it('deep-links to service details while retaining sample scope and sends no content', async () => {
    let posts = 0; vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { if (init?.method === 'POST') posts++; return new Response(JSON.stringify(caps)); });
    await setup('/settings?workspace=sample&tab=guide#processing-details');
    await waitFor(() => expect(screen.getByText('fixture-v1')).toBeVisible());
    expect(screen.getByRole('link', { name: 'Diary settings' })).toHaveAttribute('href', '/settings?workspace=sample');
    expect(screen.queryByRole('link', { name: 'Manage processing access' })).not.toBeInTheDocument();
    expect(posts).toBe(0);
  });
});
