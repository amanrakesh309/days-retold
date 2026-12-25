import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';
const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });
const capabilities = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories'], languages: ['en-IN','hi-IN'], csrfToken: null, story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: false, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
async function setup() {
  const db = new DiaryDatabase(`p2-story-ui-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db); const diary = await repository.openWorkspace('mock','personal'); await repository.completeSetup(diary.diaryId, 'A city of lanterns.');
  const draft = await repository.createDraft(diary.diaryId, '2026-12-25'); const entry = await repository.saveEntry(diary.diaryId, draft.entryId, 'A fictional afternoon. OMIT_MARKER in my original.', 0, 0);
  return { db, repository, diary, entry };
}
describe('explicit story review', () => {
  it('keeps the original intact while creating comedy from the reviewed Hindi excerpt only', async () => {
    const { db, repository, entry } = await setup(); const sent: Record<string, unknown>[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string));
      return new Response(JSON.stringify({ title: 'चम्मच की बैठक', scene: 'उसने चम्मच खोजने के लिए बैठक बुला ली।', proposal: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init!.headers as Record<string,string>)['Idempotency-Key'] } });
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await screen.findByRole('link', { name: 'Twist this' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Story excerpt' }), { target: { value: 'A fictional afternoon.' } });
    await userEvent.click(screen.getByRole('radio', { name: 'Dry comedy' })); await userEvent.click(screen.getByRole('radio', { name: 'Hindi' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    expect(await screen.findByRole('heading', { name: 'चम्मच की बैठक' })).toBeVisible();
    expect(sent).toEqual([{ excerpt: 'A fictional afternoon.', style: 'comedy', language: 'hi-IN' }]);
    expect((await db.entries.toArray())[0].originalText).toContain('OMIT_MARKER'); expect(await db.chapters.count()).toBe(0);
    await userEvent.click(screen.getByRole('link', { name: 'Try epic fantasy' }));
    expect(await screen.findByRole('textbox', { name: 'Story excerpt' })).toHaveValue('A fictional afternoon.');
  });
  it('retains the last good take and reviewed words when a confirmed replacement fails', async () => {
    const { db, repository, diary, entry } = await setup();
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy');
    const take = await repository.commitTake(snapshot.guard, 'Earlier excerpt.', 'en-IN', { story: { title: 'Earlier title', scene: 'They appointed a committee.', proposal: null }, provider: 'fixture', model: 'fixture-v1', operationId: 'fixture' });
    vi.stubGlobal('fetch', async (url: string) => url.endsWith('capabilities') ? new Response(JSON.stringify(capabilities)) : new Response(JSON.stringify({ code: 'LOCAL_MODEL_UNAVAILABLE', message: 'Your entry is saved. Try again later.', retryable: true, operationId: 'fixture' }), { status: 503 }));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=comedy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Story excerpt' }), { target: { value: 'A replacement excerpt.' } });
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Replace retelling' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your entry is saved.');
    expect(screen.getByRole('textbox', { name: 'Story excerpt' })).toHaveValue('A replacement excerpt.');
    await waitFor(async () => expect((await db.takes.toArray())[0].takeId).toBe(take.takeId));
    expect(screen.getByText('Earlier title')).toBeVisible();
  });
});

describe('approved continuity review', () => {
  it('clears recap and thread on omission and blocks a withheld name until the visible excerpt is corrected', async () => {
    const { db, repository, diary, entry } = await setup();
    await db.diaries.update(diary.diaryId, { latestChapterNumber: 1, bookRevision: 1 });
    await db.chapters.add({ diaryId: diary.diaryId, number: 1, entryId: 'prior-fictional-entry', takeId: 'prior-fictional-take', acceptedAt: '2026-12-25T00:00:00Z', memory: { bookTitle: 'The City', alias: 'The Architect', facts: [{ id: 'door', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'The Architect chose the Blue Door.', thread: 'Who waits behind the Blue Door?' } });
    let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Story excerpt' }), { target: { value: 'The Blue Door opened.' } });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Include Blue Door' }));
    expect(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue(''); expect(screen.getByRole('textbox', { name: 'Unfinished thread' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Story excerpt' }), { target: { value: 'A fictional afternoon.' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create story' })).toBeEnabled());
    await userEvent.click(screen.getByText('Review the exact outgoing fields'));
    expect(screen.getByLabelText('Outgoing story fields')).not.toHaveTextContent('Blue Door');
    expect(screen.getByLabelText('Outgoing story fields')).not.toHaveTextContent('recap'); expect(stories).toBe(0);
  });
});

describe('review revision ownership', () => {
  it('requires a fresh review when the saved source changes before Create', async () => {
    const { repository, diary, entry } = await setup(); let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await screen.findByRole('textbox', { name: 'Story excerpt' });
    await repository.saveEntry(diary.diaryId, entry.entryId, 'The updated fictional original.', entry.revision, entry.draftRevision);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled());
    await userEvent.click(screen.getByRole('button', { name: 'Reopen story review' }));
    expect(await screen.findByRole('textbox', { name: 'Story excerpt' })).toHaveValue('The updated fictional original.'); expect(stories).toBe(0);
  });
});

describe('derived text after a source edit', () => {
  it('removes a displayed take when a changed original purges it in another tab', async () => {
    const { repository, diary, entry } = await setup();
    await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy')).guard, 'A fictional afternoon.', 'en-IN', { story: { title: 'A Deleted Retelling', scene: 'They waited for a committee.', proposal: null }, provider: 'fixture', model: 'fixture-v1', operationId: 'fixture' });
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(capabilities)));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=comedy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await screen.findByRole('heading', { name: 'A Deleted Retelling' });
    await repository.saveEntry(diary.diaryId, entry.entryId, 'A revised fictional original.', entry.revision, entry.draftRevision);
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'A Deleted Retelling' })).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled();
  });
});
