import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';
import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DiaryApp as App } from '../../App';
import { DiaryDatabase, DiaryRepository } from '../../storage';
import { installOfflineAudioContext } from './test-offline-audio';
let database: DiaryDatabase | undefined;
afterEach(async () => { vi.unstubAllGlobals(); await database?.delete(); });
async function openEditor() {
  database = new DiaryDatabase(`recording-editor-${crypto.randomUUID()}`); const repository = new DiaryRepository(database);
  const diary = await repository.openWorkspace('mock', 'personal'); await repository.completeSetup(diary.diaryId, '');
  vi.stubGlobal('Blob', NodeBlob);
  installOfflineAudioContext();
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
  vi.stubGlobal('MediaRecorder', class {
    static isTypeSupported(type: string): boolean { return type === 'audio/webm;codecs=opus'; }
    state = 'inactive'; mimeType = 'audio/webm;codecs=opus'; ondataavailable: ((event: BlobEvent) => void) | null = null; onstop: (() => void) | null = null;
    start() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob([new Uint8Array([1])]) } as BlobEvent); queueMicrotask(() => this.onstop?.()); }
  });
  vi.stubGlobal('AudioContext', class { async decodeAudioData() { return { sampleRate: 16000, numberOfChannels: 1, getChannelData: () => new Float32Array(16000) }; } async close() {} });
  let uploads = 0;
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.endsWith('capabilities')) return new Response(JSON.stringify({ schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories','transcriptions','translations'], languages: ['en-IN','hi-IN'], csrfToken: null,
      story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } }));
    uploads++; return new Response(JSON.stringify({ transcript: 'Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.', detectedLanguage: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init?.headers as Record<string, string>)['Idempotency-Key'] } });
  });
  render(<MemoryRouter initialEntries={['/today']}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  return { editor, repository, uploads: () => uploads };
}
it('inserts reviewed words into the current recoverable draft without persisting a recording or saving the original', async () => {
  const { editor } = await openEditor();
  fireEvent.change(editor, { target: { value: 'The earlier fictional words.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Transcribe' }));
  const transcript = await screen.findByRole('textbox', { name: 'Transcript' });
  fireEvent.change(editor, { target: { value: 'The latest fictional words.' } });
  fireEvent.change(transcript, { target: { value: 'Sthira: two tests passed. The third is not fixed.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Insert transcript' }));
  const expected = 'The latest fictional words.\n\nSthira: two tests passed. The third is not fixed.';
  await waitFor(() => expect(editor).toHaveValue(expected));
  await waitFor(async () => expect((await database!.entries.toArray())[0].draftText).toBe(expected));
  expect((await database!.entries.toArray())[0].originalText).toBeNull();
  expect(await database!.audio.count()).toBe(0); expect(await database!.takes.count()).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
  await waitFor(async () => expect((await database!.entries.toArray())[0].originalText).toBe(expected));
});

it.each(['before upload', 'before insertion'])('rejects another tab’s staged draft %s without overwriting either copy', async phase => {
  const { editor, repository, uploads } = await openEditor();
  fireEvent.change(editor, { target: { value: 'This editor’s fictional words.' } });
  await waitFor(async () => expect((await database!.entries.toArray())[0].draftText).toBe('This editor’s fictional words.'));
  fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
  await screen.findByRole('button', { name: 'Transcribe' });
  if (phase === 'before insertion') {
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    await screen.findByRole('textbox', { name: 'Transcript' });
  }
  const current = (await database!.entries.toArray())[0];
  await repository.writeDraft(current.diaryId, current.entryId, 'The other tab’s fictional words.', current.revision, current.draftRevision);
  fireEvent.click(screen.getByRole('button', { name: phase === 'before upload' ? 'Transcribe' : 'Insert transcript' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('entry changed');
  expect(editor).toHaveValue('This editor’s fictional words.');
  expect((await database!.entries.toArray())[0].draftText).toBe('The other tab’s fictional words.');
  expect(uploads()).toBe(phase === 'before upload' ? 0 : 1);
  if (phase === 'before insertion') expect(screen.getByRole('textbox', { name: 'Transcript' })).toHaveValue('Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.');
  expect(await database!.audio.count()).toBe(0);
});

it('keeps diary page turns unavailable while a temporary clip is active and requires finishing the clip before saving', async () => {
  const { editor, uploads } = await openEditor();
  fireEvent.change(editor, { target: { value: 'Fictional earlier page.' } });
  fireEvent.click(screen.getByRole('button',{name:'Save entry'}));await screen.findByRole('heading',{name:'Saved entry'});
  await waitFor(()=>expect(screen.getByRole('button',{name:'New entry'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'New entry'}));
  const current=await screen.findByRole('textbox',{name:'What stayed with you today?'});
  fireEvent.change(current,{target:{value:'Fictional words beside Blue Door.'}});
  const previous = screen.getByRole('button', { name: 'Previous' });
  await waitFor(() => expect(previous).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  await screen.findByRole('button', { name: 'Stop recording' });
  expect(previous).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Stop recording' }));
  await screen.findByRole('button', { name: 'Transcribe' });
  expect(previous).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Discard recording' }));
  await waitFor(() => expect(previous).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Stop recording' }));
  await screen.findByRole('button', { name: 'Transcribe' });
  expect(screen.getByRole('button', { name: 'Save entry' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Discard recording' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save entry' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
  await screen.findByRole('heading', { name: 'Saved entry' });
  expect(screen.getByRole('button',{name:'Next'})).toBeDisabled();
  await waitFor(()=>expect(screen.getByRole('button',{name:'New entry'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'New entry'}));
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('');
  expect(uploads()).toBe(0);
});
