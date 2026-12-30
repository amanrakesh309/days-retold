import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';
import type { ServerProfile, StoryRequest, StoryResponse } from '../../../contracts/api';
const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(db => db.delete())); });
const capabilities = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories'], languages: ['en-IN','hi-IN'], csrfToken: null, story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: false, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
async function setup(profile: ServerProfile = 'mock') {
  const db = new DiaryDatabase(`p2-story-ui-${crypto.randomUUID()}`); databases.push(db);
  const repository = new DiaryRepository(db); const diary = await repository.openWorkspace(profile,'personal'); await repository.completeSetup(diary.diaryId, 'A city of lanterns.');
  const draft = await repository.createDraft(diary.diaryId, '2026-12-25'); const entry = await repository.saveEntry(diary.diaryId, draft.entryId, 'A fictional afternoon. OMIT_MARKER in my original.', 0, 0);
  return { db, repository, diary, entry };
}
const fantasyStory: StoryResponse = { title: 'The Chosen Door', scene: 'The Architect waited beside the Blue Door.', proposal: { bookTitle: 'The Lantern City', alias: 'The Architect', detail: { kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }, recap: 'The Architect found the Blue Door.', thread: null } };
function storyResponse(story: StoryResponse, init: RequestInit) {
  return new Response(JSON.stringify(story), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init.headers as Record<string, string>)['Idempotency-Key'] } });
}
function outgoingFields(): StoryRequest { return JSON.parse(screen.getByLabelText('Outgoing story fields').textContent!); }
async function seedPriorTake(db: DiaryDatabase, diaryId: string) {
  await db.takes.add({ diaryId, takeId: 'prior-fictional-take', entryId: 'prior-fictional-entry', sourceRevision: 1,
    reviewedExcerpt: 'A fictional earlier afternoon.', reviewedContext: { setting: 'A city of lanterns.' },
    style: 'fantasy', baseBookRevision: 0, language: 'en-IN', ...fantasyStory, provider: 'fixture', model: 'fixture-v1' });
}
async function requiredDetail() {
  const summary = await screen.findByText('Advanced story options', { exact: true });
  if (!summary.closest('details')!.open) await userEvent.click(summary);
  return screen.getByRole('checkbox', { name: 'Keep a named detail in this story' });
}
async function openStorySettings() {
  const summary = await screen.findByText('Story settings', { exact: true });
  if (!summary.closest('details')!.open) await userEvent.click(summary);
}
function ReviewEntryLink({ entryId }: { entryId: string }) {
  const navigate = useNavigate();
  return <button onClick={() => navigate(`/diary?entry=${entryId}&view=review&style=fantasy`)}>Review another entry</button>;
}
describe('explicit story review', () => {
  it('uses the selected local model from reviewed capabilities and preserves its saved identity', async () => {
    const { db, repository, entry } = await setup('local');
    const selected = 'muse-glimmer-1.5:30b';
    const local = { ...capabilities, serverProfile: 'local', mode: 'local', story: { provider: 'ollama', model: selected, available: true } };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => url.endsWith('capabilities')
      ? new Response(JSON.stringify(local))
      : new Response(JSON.stringify(fantasyStory), { headers: { 'X-Provider': 'ollama', 'X-Model': selected, 'X-Operation-Id': (init!.headers as Record<string,string>)['Idempotency-Key'] } }));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="local"/></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Create story' }));
    expect(await screen.findByRole('heading', { name: fantasyStory.title })).toBeVisible();
    expect((await db.takes.toArray())[0]).toMatchObject({ provider: 'ollama', model: selected, scene: fantasyStory.scene });
    expect((await repository.getEntry(entry.diaryId, entry.entryId))?.originalText).toBe(entry.originalText);
  });
  it('keeps the original intact while creating comedy from the reviewed Hindi excerpt only', async () => {
    const { db, repository, entry } = await setup(); const sent: Record<string, unknown>[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string));
      return new Response(JSON.stringify({ title: 'चम्मच की बैठक', scene: 'उसने चम्मच खोजने के लिए बैठक बुला ली।', proposal: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init!.headers as Record<string,string>)['Idempotency-Key'] } });
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await screen.findByRole('link', { name: 'Twist this' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: 'A fictional afternoon.' } });
    await userEvent.click(screen.getByRole('radio', { name: 'Dry comedy' })); await userEvent.click(screen.getByRole('radio', { name: 'Hindi' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    expect(await screen.findByRole('heading', { name: 'चम्मच की बैठक' })).toBeVisible();
    expect(sent).toEqual([{ excerpt: 'A fictional afternoon.', style: 'comedy', language: 'hi-IN' }]);
    expect((await db.entries.toArray())[0].originalText).toContain('OMIT_MARKER'); expect(await db.chapters.count()).toBe(0);
    await userEvent.click(screen.getByRole('link', { name: 'Try epic fantasy' }));
    expect(await screen.findByRole('textbox', { name: 'Words to retell' })).toHaveValue('A fictional afternoon.');
  });
  it('retains the last good take and reviewed words when a confirmed replacement fails', async () => {
    const { db, repository, diary, entry } = await setup();
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy');
    const take = await repository.commitTake(snapshot.guard, 'Earlier excerpt.', 'en-IN', { story: { title: 'Earlier title', scene: 'They appointed a committee.', proposal: null }, provider: 'fixture', model: 'fixture-v1', operationId: 'fixture' });
    vi.stubGlobal('fetch', async (url: string) => url.endsWith('capabilities') ? new Response(JSON.stringify(capabilities)) : new Response(JSON.stringify({ code: 'LOCAL_MODEL_UNAVAILABLE', message: 'Your entry is saved. Try again later.', retryable: true, operationId: 'fixture' }), { status: 503 }));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=comedy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: 'A replacement excerpt.' } });
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Replace retelling' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your entry is saved.');
    expect(screen.getByRole('textbox', { name: 'Words to retell' })).toHaveValue('A replacement excerpt.');
    await waitFor(async () => expect((await db.takes.toArray())[0].takeId).toBe(take.takeId));
    expect(screen.getByText('Earlier title')).toBeVisible();
  });
});

describe('optional named detail review', () => {
  it('explains the selected kind as a place, character or tangible item for the writer to review', async () => {
    const { db, repository, entry } = await setup(); let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await requiredDetail());
    const name = screen.getByRole('textbox', { name: 'Name to keep' });
    const kind = screen.getByRole('combobox', { name: 'Detail kind' });
    expect(name).toHaveAccessibleDescription(/Place means a physical location in the fantasy scene.*fact grounded in that scene.*model can miss the meaning.*review the scene and proposed fact before adding/i);
    expect(kind).toHaveAccessibleDescription(/Place means a physical location/i);
    await userEvent.selectOptions(kind, 'person');
    expect(name).toHaveAccessibleDescription(/Person means a character in the fantasy scene.*fact grounded in what they do/i);
    expect(kind).toHaveAccessibleDescription(/Person means a character/i);
    expect(name).not.toHaveAccessibleDescription(/Place means/);
    await userEvent.selectOptions(kind, 'object');
    expect(name).toHaveAccessibleDescription(/Object means a tangible item in the fantasy scene.*fact grounded in how it appears or is used/i);
    expect(kind).toHaveAccessibleDescription(/Object means a tangible item/i);
    expect(name).not.toHaveAccessibleDescription(/Person means/);
    await userEvent.selectOptions(kind, 'place');
    expect(kind).toHaveAccessibleDescription(/Place means a physical location/i);
    expect(name).toHaveValue(''); expect(stories).toBe(0); expect(await db.chapters.count()).toBe(0);
    expect((await db.entries.toArray())[0].originalText).toBe(entry.originalText);
  });

  it('keeps the existing fantasy payload when the writer has not opted in', async () => {
    const { db, repository, entry } = await setup(); const sent: StoryRequest[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string)); return storyResponse(fantasyStory, init!);
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await requiredDetail()).not.toBeChecked();
    expect(screen.queryByRole('textbox', { name: 'Name to keep' })).not.toBeInTheDocument();
    expect(outgoingFields()).toEqual({ excerpt: entry.originalText, style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.' } });
    expect(sent).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await screen.findByRole('heading', { name: fantasyStory.title });
    expect(sent).toEqual([{ excerpt: entry.originalText, style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.' } }]);
    expect(await db.chapters.count()).toBe(0);
  });

  it('sends only the explicitly reviewed name and kind, retaining the form across style changes without sending automatically', async () => {
    const { db, repository, entry } = await setup(); const sent: StoryRequest[] = [];
    const story: StoryResponse = { ...fantasyStory, scene: 'The Architect turned the Silver Key.', proposal: { ...fantasyStory.proposal!, detail: { kind: 'object', name: 'Silver Key', fact: 'It fits the lantern gate.' } } };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string)); return storyResponse(story, init!);
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: 'I carried the Silver Key.' } });
    await userEvent.click(await requiredDetail());
    expect(screen.getByRole('textbox', { name: 'Name to keep' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Detail kind' })).toHaveValue('place');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name to keep' }), { target: { value: 'Silver Key' } });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Detail kind' }), 'object');
    const expected: StoryRequest = { excerpt: 'I carried the Silver Key.', style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.', requiredDetail: { kind: 'object', name: 'Silver Key' } } };
    expect(outgoingFields()).toEqual(expected);
    expect(screen.getByRole('textbox', { name: 'Name to keep' })).toHaveAccessibleDescription(/exact name.*reviewed excerpt or selected approved details.*80 characters.*propose a fact.*prior preview stays/i);
    await userEvent.click(screen.getByRole('radio', { name: 'Dry comedy' }));
    expect(screen.queryByRole('checkbox', { name: 'Keep a named detail in this story' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Name to keep' })).not.toBeInTheDocument();
    expect(outgoingFields()).toEqual({ excerpt: 'I carried the Silver Key.', style: 'comedy', language: 'en-IN' });
    await userEvent.click(screen.getByRole('radio', { name: 'Epic fantasy' }));
    expect(await requiredDetail()).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Name to keep' })).toHaveValue('Silver Key');
    expect(screen.getByRole('combobox', { name: 'Detail kind' })).toHaveValue('object');
    await userEvent.click(await requiredDetail());
    expect(outgoingFields()).toEqual({ excerpt: 'I carried the Silver Key.', style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.' } });
    await userEvent.click(await requiredDetail());
    expect(sent).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await screen.findByRole('heading', { name: fantasyStory.title });
    expect(sent).toEqual([expected]);
    expect((await db.entries.toArray())[0].originalText).toBe(entry.originalText); expect(await db.chapters.count()).toBe(0);
  });

  it('blocks empty, absent, oversized and conflicting names before any story request', async () => {
    const { repository, entry } = await setup(); let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    const longName = 'A'.repeat(81);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: `I chose the Blue Door beside ${longName}.` } });
    await userEvent.click(await requiredDetail());
    const name = screen.getByRole('textbox', { name: 'Name to keep' }); const create = screen.getByRole('button', { name: 'Create story' });
    expect(create).toBeDisabled();
    fireEvent.change(name, { target: { value: 'Red Gate' } }); expect(create).toBeDisabled();
    fireEvent.change(name, { target: { value: longName } }); expect(create).toBeDisabled();
    fireEvent.change(name, { target: { value: 'Blue Door' } }); expect(create).toBeEnabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Optional name correction' }), { target: { value: 'Red Gate' } }); expect(create).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Optional name correction' }), { target: { value: 'Blue Door' } }); expect(create).toBeEnabled();
    expect(stories).toBe(0);
  });

  it('omits the opted-in fantasy requirement from an explicitly created comedy', async () => {
    const { db, repository, entry } = await setup(); const sent: StoryRequest[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string)); return storyResponse({ title: 'A Door Committee', scene: 'They held a meeting about opening a door.', proposal: null }, init!);
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: 'I chose the Blue Door.' } });
    await userEvent.click(await requiredDetail());
    fireEvent.change(screen.getByRole('textbox', { name: 'Name to keep' }), { target: { value: 'Blue Door' } });
    await userEvent.click(screen.getByRole('radio', { name: 'Dry comedy' }));
    expect(sent).toEqual([]);
    const create = screen.getByRole('button', { name: 'Create story' });
    await waitFor(() => expect(create).toBeEnabled());
    await userEvent.click(create);
    await screen.findByRole('heading', { name: 'A Door Committee' });
    expect(sent).toEqual([{ excerpt: 'I chose the Blue Door.', style: 'comedy', language: 'en-IN' }]);
    expect((await db.takes.toArray())[0].reviewedContext).toBeUndefined(); expect(await db.chapters.count()).toBe(0);
  });

  it('resets the opt-in and name when another entry opens', async () => {
    const { repository, diary, entry } = await setup(); let stories = 0;
    const nextDraft = await repository.createDraft(diary.diaryId, '2026-12-26');
    const nextEntry = await repository.saveEntry(diary.diaryId, nextDraft.entryId, 'Another fictional entry.', 0, 0);
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><ReviewEntryLink entryId={nextEntry.entryId}/><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await requiredDetail());
    fireEvent.change(screen.getByRole('textbox', { name: 'Name to keep' }), { target: { value: 'Blue Door' } });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Detail kind' }), 'object');
    await userEvent.click(screen.getByRole('button', { name: 'Review another entry' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Words to retell' })).toHaveValue(nextEntry.originalText));
    expect(await requiredDetail()).not.toBeChecked();
    expect(outgoingFields()).toEqual({ excerpt: nextEntry.originalText, style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.' } });
    await userEvent.click(await requiredDetail());
    expect(screen.getByRole('textbox', { name: 'Name to keep' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Detail kind' })).toHaveValue('place'); expect(stories).toBe(0);
  });

  it('allows a selected approved name but blocks its requirement or correction after omission', async () => {
    const { db, repository, diary, entry } = await setup(); let stories = 0;
    await seedPriorTake(db, diary.diaryId);
    await db.diaries.update(diary.diaryId, { latestChapterNumber: 1, bookRevision: 1 });
    await db.chapters.add({ diaryId: diary.diaryId, number: 1, entryId: 'prior-fictional-entry', takeId: 'prior-fictional-take', acceptedAt: '2026-12-25T00:00:00Z', memory: { bookTitle: 'The City', alias: 'The Architect', facts: [{ id: 'door', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'The Architect chose the Blue Door.', thread: 'Who waits behind the Blue Door?' } });
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await requiredDetail());
    fireEvent.change(screen.getByRole('textbox', { name: 'Name to keep' }), { target: { value: 'Blue Door' } });
    expect(screen.getByRole('button', { name: 'Create story' })).toBeEnabled();
    await openStorySettings();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Include Blue Door' }));
    expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled();
    expect(screen.getByText(/A withheld name is still in the outgoing material/)).toBeVisible();
    await userEvent.click(await requiredDetail());
    expect(screen.getByRole('button', { name: 'Create story' })).toBeEnabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Optional name correction' }), { target: { value: 'Blue Door' } });
    expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled();
    expect(stories).toBe(0);
  });

  it('does not restore a previous take’s name requirement and preserves that take, translation and audio if a replacement misses the reviewed name', async () => {
    const { db, repository, diary, entry } = await setup(); const sent: StoryRequest[] = [];
    const take = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard, 'I chose the Blue Door.', 'en-IN', { story: fantasyStory, provider: 'fixture', model: 'fixture-v1', operationId: 'earlier-fictional-operation' }, undefined, { setting: 'A city of lanterns.', nameHint: 'Blue Door', requiredDetail: { kind: 'place', name: 'Blue Door' } });
    await db.takes.update([diary.diaryId, take.takeId], { translation: { text: 'काल्पनिक दरवाज़ा।', language: 'hi-IN' } });
    await db.audio.add({ cacheKey: 'fictional-saved-audio', diaryId: diary.diaryId, takeId: take.takeId, text: take.scene, language: 'en-IN', voiceId: 'fictional-voice', model: 'fixture-audio', provider: 'fixture', format: 'audio/wav', delivery: 'plain', rulesVersion: 1, partIndex: 0, finalScript: take.scene, blob: new Blob(['fictional-audio']), size: 15, lastPlayedAt: null });
    const preserved = await db.takes.get([diary.diaryId, take.takeId]);
    const missedName: StoryResponse = { ...fantasyStory, title: 'Unusable replacement', scene: 'The Architect watched a red gate.', proposal: { ...fantasyStory.proposal!, detail: { kind: 'place', name: 'Red Gate', fact: 'It closes at dawn.' } } };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      sent.push(JSON.parse(init!.body as string)); return storyResponse(missedName, init!);
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await requiredDetail()).not.toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Optional name correction' })).toHaveValue('');
    expect(outgoingFields()).toEqual({ excerpt: 'I chose the Blue Door.', style: 'fantasy', language: 'en-IN', context: { setting: 'A city of lanterns.' } });
    await userEvent.click(await requiredDetail());
    fireEvent.change(screen.getByRole('textbox', { name: 'Name to keep' }), { target: { value: 'Blue Door' } });
    await userEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Replace retelling' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The story did not include the named detail you asked to keep. Your saved entry and earlier retelling are still here.');
    expect(screen.getByRole('textbox', { name: 'Name to keep' })).toHaveValue('Blue Door');
    expect(screen.getByRole('link', { name: fantasyStory.title })).toBeVisible();
    expect(screen.queryByRole('heading', { name: missedName.title })).not.toBeInTheDocument();
    expect(await db.takes.toArray()).toEqual([preserved]); expect(await db.audio.count()).toBe(1); expect(await db.chapters.count()).toBe(0);
    expect((await db.entries.toArray())[0].originalText).toBe(entry.originalText); expect(sent).toHaveLength(1);
  });
});

describe('approved continuity review', () => {
  it('clears recap and thread on omission and blocks a withheld name until the visible excerpt is corrected', async () => {
    const { db, repository, diary, entry } = await setup();
    await seedPriorTake(db, diary.diaryId);
    await db.diaries.update(diary.diaryId, { latestChapterNumber: 1, bookRevision: 1 });
    await db.chapters.add({ diaryId: diary.diaryId, number: 1, entryId: 'prior-fictional-entry', takeId: 'prior-fictional-take', acceptedAt: '2026-12-25T00:00:00Z', memory: { bookTitle: 'The City', alias: 'The Architect', facts: [{ id: 'door', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'The Architect chose the Blue Door.', thread: 'Who waits behind the Blue Door?', resolvedThreads: ['What opens the Blue Door?'] } });
    let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Words to retell' }), { target: { value: 'The Blue Door opened.' } });
    await openStorySettings();
    expect(outgoingFields()).toMatchObject({ context: { lastSceneEnding: fantasyStory.scene, recentChapters: [{ title: fantasyStory.title, opening: fantasyStory.scene }], resolvedThreads: ['What opens the Blue Door?'] } });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Include Blue Door' }));
    expect(screen.getByRole('textbox', { name: 'Recap' })).toHaveValue(''); expect(screen.getByRole('textbox', { name: 'Unfinished thread' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Words to retell' }), { target: { value: 'A fictional afternoon.' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create story' })).toBeEnabled());
    await userEvent.click(screen.getByText('Sharing details'));
    expect(screen.getByLabelText('Outgoing story fields')).not.toHaveTextContent('Blue Door');
    expect(screen.getByLabelText('Outgoing story fields')).not.toHaveTextContent('recap');
    expect(outgoingFields()).toMatchObject({ context: { setting: 'A city of lanterns.' } });
    if (outgoingFields().style === 'fantasy') expect(Object.keys((outgoingFields() as Extract<StoryRequest, { style: 'fantasy' }>).context)).toEqual(['setting', 'alias', 'facts']);
    expect((await db.chapters.toArray())[0].memory.resolvedThreads).toEqual(['What opens the Blue Door?']); expect(stories).toBe(0);
  });
});

describe('review revision ownership', () => {
  it('requires a fresh review when the saved source changes before Create', async () => {
    const { repository, diary, entry } = await setup(); let stories = 0;
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('stories')) stories++; return new Response(JSON.stringify(capabilities)); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await screen.findByRole('textbox', { name: 'Words to retell' });
    await repository.saveEntry(diary.diaryId, entry.entryId, 'The updated fictional original.', entry.revision, entry.draftRevision);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create story' })).toBeDisabled());
    await userEvent.click(screen.getByRole('button', { name: 'Reopen story review' }));
    expect(await screen.findByRole('textbox', { name: 'Words to retell' })).toHaveValue('The updated fictional original.'); expect(stories).toBe(0);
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
