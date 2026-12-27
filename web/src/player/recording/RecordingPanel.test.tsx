import { Blob as NodeBlob } from 'node:buffer';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RecordingPanel } from './RecordingPanel';
import { installOfflineAudioContext } from './test-offline-audio';
const capabilities = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories', 'transcriptions', 'translations'], languages: ['en-IN', 'hi-IN'], csrfToken: null,
  story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
const FIXTURE = 'Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.';
let tracksStopped: number; let sent: { url: string; init?: RequestInit }[];
const stream = () => ({ getTracks: () => [{ stop() { tracksStopped++; } }] }) as unknown as MediaStream;
class Recorder {
  static isTypeSupported(type: string) { return type === 'audio/webm;codecs=opus'; }
  state = 'inactive'; mimeType = 'audio/webm;codecs=opus';
  ondataavailable: ((event: BlobEvent) => void) | null = null; onstop: (() => void) | null = null; onerror: (() => void) | null = null;
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3])], { type: this.mimeType }) } as BlobEvent); queueMicrotask(() => this.onstop?.()); }
}
function reply(init?: RequestInit) { return new Response(JSON.stringify({ transcript: FIXTURE, detectedLanguage: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init?.headers as Record<string, string>)['Idempotency-Key'] } }); }
beforeEach(() => {
  tracksStopped = 0; sent = [];
  vi.stubGlobal('Blob', NodeBlob); vi.stubGlobal('MediaRecorder', Recorder);
  installOfflineAudioContext();
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => stream() } });
  vi.stubGlobal('AudioContext', class { async decodeAudioData() { return { sampleRate: 16000, numberOfChannels: 1, getChannelData: () => new Float32Array(16000) }; } async close() {} });
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => { sent.push({ url, init }); return url.endsWith('capabilities') ? new Response(JSON.stringify(capabilities)) : reply(init); });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
function Harness({ isCurrent = async () => true, profile = 'mock' }: { isCurrent?: () => Promise<boolean>; profile?: 'mock' | 'local' | 'sarvam' }) {
  const [text, setText] = useState('Typed before recording.');
  return <><label>Typed entry<textarea value={text} onChange={event => setText(event.target.value)}/></label><RecordingPanel profile={profile} sourceKey="fictional-entry:1" isCurrent={isCurrent} onInsert={transcript => setText(previous => previous ? `${previous}\n\n${transcript}` : transcript)}/></>;
}
async function record() {
  fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  await screen.findByRole('button', { name: 'Stop recording' });
  fireEvent.click(screen.getByRole('button', { name: 'Stop recording' }));
  await screen.findByRole('button', { name: 'Transcribe' });
}
describe('explicit recording and transcript review', () => {
  it('explains the demo before Record and defaults the speech dropdown without uploading on selection', async () => {
    render(<Harness/>);
    expect(screen.getByRole('button', { name: 'Record' })).toHaveAccessibleDescription(/Demo: fixed transcript.*speech is not transcribed/i);
    await record();
    const language = screen.getByRole('combobox', { name: 'Speech language' });
    expect(language).toHaveValue('codemix');
    expect(screen.getByRole('button', { name: 'Transcribe' })).toHaveFocus();
    fireEvent.change(language, { target: { value: 'transcribe' } });
    expect(sent).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toHaveValue(FIXTURE);
    expect(sent.filter(request => request.init?.method === 'POST').map(request => request.url)).toEqual(['/api/v1/transcriptions?mode=transcribe']);
    expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('Typed before recording.');
  });
  it('shows a non-retryable transcription failure without offering another upload of the failed clip', async () => {
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init });
      return url.endsWith('capabilities') ? new Response(JSON.stringify(capabilities)) : new Response(JSON.stringify({ code: 'PROVIDER_REQUEST_REJECTED', message: 'Transcription is paused for operator review.', retryable: false, operationId: 'fictional-stop' }), { status: 503 });
    });
    render(<Harness/>); await record(); fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('paused for operator review');
    expect(screen.queryByRole('button', { name: 'Retry transcription' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Transcribe' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('Typed before recording.');
    expect(sent.filter(request => request.init?.method === 'POST')).toHaveLength(1);
  });
  it('discloses Sarvam only for explicit live capabilities and never sends a clip on session discovery', async () => {
    const live = { ...capabilities, serverProfile: 'sarvam', mode: 'sarvam', csrfToken: 'fictional-session', access: { operatorLoginAvailable: true, authenticated: true }, story: { provider: 'sarvam', model: 'sarvam-105b', available: true } };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init });
      return url.endsWith('capabilities') ? new Response(JSON.stringify(live)) : new Response(JSON.stringify({ transcript: FIXTURE, detectedLanguage: null }), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'saaras:v4', 'X-Operation-Id': (init?.headers as Record<string, string>)['Idempotency-Key'] } });
    });
    render(<Harness profile="sarvam"/>);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Record' })).toBeEnabled());
    await record();
    expect(screen.getByText(/this clip.*Sarvam/i)).toBeVisible();
    expect(sent.filter(item => item.init?.method === 'POST')).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toHaveValue(FIXTURE);
    expect(screen.getByText(/Transcribed by Sarvam/)).toBeVisible();
    expect(screen.queryByText(/Fictional transcript/)).not.toBeInTheDocument();
  });
  it('waits for consent, labels the fixed example, and appends the edited transcript to the latest draft', async () => {
    render(<Harness/>); await record();
    expect(sent).toEqual([]); expect(tracksStopped).toBe(1);
    expect(screen.getByText(/independent of what you recorded/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('textbox', { name: 'Transcript' })).toHaveValue(FIXTURE);
    fireEvent.change(screen.getByRole('textbox', { name: 'Typed entry' }), { target: { value: 'Words typed while reviewing.' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Transcript' }), { target: { value: 'Do pass hue. Teesra abhi fix nahi hua.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Insert transcript' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('Words typed while reviewing.\n\nDo pass hue. Teesra abhi fix nahi hua.'));
    const upload = sent.find(request => request.url.includes('transcriptions'))!;
    expect(upload.url).toBe('/api/v1/transcriptions?mode=codemix'); expect(upload.init?.body).toBeInstanceOf(Blob);
    expect((upload.init?.body as Blob).type).toBe('audio/wav'); expect((upload.init?.body as Blob).size).toBe(32044);
    expect(screen.queryByRole('textbox', { name: 'Transcript' })).not.toBeInTheDocument();
  });
  it('keeps typing available after permission denial', async () => {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } });
    render(<Harness/>); fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('keep typing');
    fireEvent.change(screen.getByRole('textbox', { name: 'Typed entry' }), { target: { value: 'The written path is still here.' } });
    expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('The written path is still here.'); expect(sent).toEqual([]);
  });
  it('can cancel the permission request and closes any late stream without upload', async () => {
    let grant!: (stream: MediaStream) => void;
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => new Promise<MediaStream>(resolve => { grant = resolve; }) } });
    render(<Harness/>); fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel recording' })); grant(stream());
    await waitFor(() => expect(tracksStopped).toBe(1)); expect(sent).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Transcribe' })).not.toBeInTheDocument();
  });
  it('cancellation while checking capabilities prevents the upload', async () => {
    let release!: (value: Response) => void;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => { sent.push({ url, init }); return new Promise<Response>(resolve => { release = resolve; }); });
    render(<Harness/>); await record(); fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel transcription' })); release(new Response(JSON.stringify(capabilities)));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Record' })).toBeVisible());
    expect(sent.filter(request => request.url.includes('transcriptions'))).toEqual([]);
  });
  it('discards a late transcript after cancellation even when transport ignores abort', async () => {
    let release!: (value: Response) => void; let upload: RequestInit | undefined;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init }); if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      upload = init; return new Promise<Response>(resolve => { release = resolve; });
    });
    render(<Harness/>); await record(); fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    await waitFor(() => expect(upload).toBeDefined());
    fireEvent.click(screen.getByRole('button', { name: 'Cancel transcription' })); release(reply(upload));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Record' })).toBeVisible());
    expect(upload?.signal?.aborted).toBe(true); expect(screen.queryByRole('textbox', { name: 'Transcript' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('Typed before recording.');
  });
  it('refuses a removed source and a changed mode before sending audio', async () => {
    const view = render(<Harness isCurrent={async () => false}/>); await record();
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/entry changed|entry is no longer/i); expect(sent).toEqual([]);
    view.unmount();
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => { sent.push({ url, init }); return new Response(JSON.stringify({ ...capabilities, serverProfile: 'local', mode: 'local' })); });
    render(<Harness/>); await record(); fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('mode changed'); expect(sent.filter(request => request.url.includes('transcriptions'))).toEqual([]);
  });
  it('retains a failed clip only for explicit retry and uses a fresh action ID', async () => {
    let uploads = 0;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init }); if (url.endsWith('capabilities')) return new Response(JSON.stringify(capabilities));
      uploads++; return uploads === 1 ? new Response(JSON.stringify({ code: 'UNAVAILABLE', message: 'The fictional transcript is unavailable.', retryable: true, operationId: 'fixture' }), { status: 503 }) : reply(init);
    });
    render(<Harness/>); await record(); fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    await screen.findByRole('button', { name: 'Retry transcription' }); expect(uploads).toBe(1);
    expect(screen.getByText(/only in memory/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry transcription' }));
    await screen.findByRole('textbox', { name: 'Transcript' }); expect(uploads).toBe(2);
    const operations = sent.filter(request => request.url.includes('transcriptions')).map(request => (request.init?.headers as Record<string, string>)['Idempotency-Key']);
    expect(operations[0]).not.toBe(operations[1]); expect(screen.queryByRole('button', { name: 'Discard recording' })).not.toBeInTheDocument();
  });
  it('bounds the consent preflight wait and does not upload after a timeout', async () => {
    render(<Harness/>); await record(); vi.useFakeTimers();
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => { sent.push({ url, init }); return new Promise((_resolve, reject) => init!.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))); });
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    await act(() => vi.advanceTimersByTimeAsync(20000));
    expect(screen.getByRole('alert')).toHaveTextContent('too long');
    expect(screen.getByRole('button', { name: 'Retry transcription' })).toBeVisible();
    expect(sent.filter(request => request.url.includes('transcriptions'))).toEqual([]);
  });
  it('keeps a reviewed transcript visible if the draft changes before insertion', async () => {
    let current = true; render(<Harness isCurrent={async () => current}/>); await record();
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe' }));
    const reviewed = await screen.findByRole('textbox', { name: 'Transcript' }); current = false;
    fireEvent.click(screen.getByRole('button', { name: 'Insert transcript' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('was not inserted');
    expect(reviewed).toHaveValue(FIXTURE); expect(screen.getByRole('textbox', { name: 'Typed entry' })).toHaveValue('Typed before recording.');
  });
});
