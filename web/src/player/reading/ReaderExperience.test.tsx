import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Blob as NodeBlob } from 'node:buffer';
import { App } from '../../App';
import { audioCacheKey, DiaryDatabase, DiaryRepository } from '../../storage';
const databases: DiaryDatabase[] = [];
afterEach(async () => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); await Promise.all(databases.splice(0).map(db => db.delete())); });
const caps = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories','translations','transcriptions'], languages: ['en-IN','hi-IN'], csrfToken: null, story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', provider: 'disabled', fixtureAvailable: false, paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
async function setup() {
  const db = new DiaryDatabase(`p3-reader-${crypto.randomUUID()}`); databases.push(db); const repository = new DiaryRepository(db);
  const diary = await repository.openWorkspace('mock','personal'); await repository.completeSetup(diary.diaryId,'A city of lanterns.');
  const draft = await repository.createDraft(diary.diaryId,'2026-12-25'); const entry = await repository.saveEntry(diary.diaryId,draft.entryId,'ORIGINAL_ONLY: I did not send the proposal.',0,0);
  const snapshot = await repository.getStorySnapshot(diary.diaryId,entry.entryId,'fantasy');
  const take = await repository.commitTake(snapshot.guard,'A fictional light.','en-IN',{story:{ title:'A Quiet Road',scene:'The traveller did not send the proposal.',proposal:{bookTitle:'The Road',alias:'The Traveller',detail:null,recap:'A proposal stayed unsent.',thread:null}},provider:'fixture',model:'fixture-v1',operationId:'fictional'});
  return {db,repository,diary,entry,take};
}
async function readHindi() { const button=await screen.findByRole('button',{name:'Read in Hindi'}); await waitFor(()=>expect(button).toBeEnabled()); await userEvent.click(button); }
describe('reader control and translation', () => {
  it('translates the scene only, preserves the title/original, returns to source and reuses the saved translation', async () => {
    const {db,repository,entry,take} = await setup(); const sent: unknown[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(caps));
      sent.push(JSON.parse(init!.body as string));
      return new Response(JSON.stringify({text:'यात्री ने प्रस्ताव नहीं भेजा।'}),{headers:{'X-Provider':'fixture','X-Model':'fixture-v1','X-Operation-Id':(init!.headers as Record<string,string>)['Idempotency-Key']}});
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await screen.findByRole('heading',{name:'A Quiet Road'})).toBeVisible();
    await readHindi();
    expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible();
    expect(sent).toEqual([{text:'The traveller did not send the proposal.',sourceLanguage:'en-IN',targetLanguage:'hi-IN'}]);
    expect(screen.getByRole('heading',{name:'A Quiet Road'})).toBeVisible();
    expect(screen.getByRole('button',{name:'Listen unavailable'})).toBeDisabled();
    await userEvent.click(screen.getByRole('button',{name:'Show original story'}));
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();
    await readHindi();
    expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible(); expect(sent).toHaveLength(1);
    expect((await db.takes.toArray())[0].takeId).toBe(take.takeId); expect((await db.entries.toArray())[0].originalText).toBe('ORIGINAL_ONLY: I did not send the proposal.'); expect(await db.chapters.count()).toBe(0);
  });
  it('keeps the source readable when no matching translation fixture exists', async () => {
    const {repository,entry} = await setup();
    vi.stubGlobal('fetch', async (url: string) => url.endsWith('capabilities') ? new Response(JSON.stringify(caps)) : new Response(JSON.stringify({code:'FIXTURE_UNAVAILABLE',message:'No matching translation example is available.',retryable:false,operationId:'fixture'}),{status:503}));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await readHindi();
    expect(await screen.findByRole('alert')).toHaveTextContent('No matching translation example');
    await waitFor(() => expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible());
  });
  it('replays exact saved fixture audio with fresh services disabled and remembers narrator selection', async () => {
    const {repository,diary,entry,take} = await setup(); let posts=0; let revoked=0;
    vi.spyOn(repository, 'touchAudio').mockRejectedValue(new Error('Synthetic replay annotation failure'));
    const bytes=new ArrayBuffer(52);const v=new DataView(bytes);const word=(offset:number,value:string)=>[...value].forEach((c,i)=>v.setUint8(offset+i,c.charCodeAt(0)));word(0,'RIFF');v.setUint32(4,44,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,8,true);
    const snapshot=await repository.getTakeSnapshot(diary.diaryId,take.takeId);
    for(const voiceId of ['fixture-a','fixture-b']) {const identity={diaryId:diary.diaryId,takeId:take.takeId,text:take.scene,language:take.language,voiceId,provider:'fixture',model:'test-recording',format:'wav',delivery:'plain' as const,rulesVersion:1,partIndex:0,finalScript:take.scene};const blob=new NodeBlob(voiceId==='fixture-a'?['invalid cached bytes']:[bytes],{type:'audio/wav'}) as unknown as Blob;await repository.saveAudio(snapshot.guard,{...identity,cacheKey:audioCacheKey(identity),blob,size:blob.size,lastPlayedAt:null});}
    await repository.setNarratorPreference(diary.diaryId,'fantasy','en-IN','fixture-b');
    vi.stubGlobal('fetch',async (_url:string,init?:RequestInit)=>{if(init?.method==='POST')posts++;return new Response(JSON.stringify(caps));});
    vi.stubGlobal('AudioContext',class {async decodeAudioData(){return {duration:1,numberOfChannels:1};}async close(){}});
    vi.stubGlobal('Audio',class {src='';currentTime=0;preload='';onended=null;onerror=null;async play(){}pause(){}load(){}removeAttribute(){this.src='';}});
    const OriginalURL=URL;vi.stubGlobal('URL',class extends OriginalURL {static createObjectURL(){return 'blob:isolated-fixture';}static revokeObjectURL(){revoked++;}});
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await waitFor(()=>expect(screen.getByRole('button',{name:'Replay'})).toBeEnabled());
    expect(screen.getByRole('button',{name:/Narrator.*fixture-b/})).toBeVisible();
    await userEvent.click(screen.getByRole('button',{name:'Replay'}));await userEvent.click(await screen.findByRole('button',{name:'Pause'}));expect(screen.getByRole('button',{name:'Resume'})).toBeVisible();
    await userEvent.click(screen.getByRole('button',{name:/Narrator.*fixture-b/}));await userEvent.click(screen.getByRole('radio',{name:/fixture-a/}));await userEvent.click(screen.getByRole('button',{name:'Done'}));
    await waitFor(async()=>expect(await repository.getNarratorPreference(diary.diaryId,'fantasy','en-IN')).toBe('fixture-a'));
    await waitFor(()=>expect(screen.getByRole('button',{name:'Listen'})).toBeDisabled());
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();expect(posts).toBe(0);expect(revoked).toBeGreaterThan(0);
  });
  it('restores the language-scoped narrator preference when the same voices support both languages', async () => {
    const {repository,diary,entry,take}=await setup();const start=await repository.getTakeSnapshot(diary.diaryId,take.takeId);
    await repository.saveTranslation(start.guard,{text:'यात्री ने प्रस्ताव नहीं भेजा।',language:'hi-IN',provider:'fixture',model:'fixture-v1'});
    await repository.setNarratorPreference(diary.diaryId,'fantasy','en-IN','fixture-a');await repository.setNarratorPreference(diary.diaryId,'fantasy','hi-IN','fixture-b');
    const metadata={...caps,narration:{...caps.narration,provider:'fixture',model:'test-recording',codec:'wav',voices:['en-IN','hi-IN'].flatMap(language=>[{id:'fixture-a',label:'Fixture A',language},{id:'fixture-b',label:'Fixture B',language}])}};
    vi.stubGlobal('fetch',async()=>new Response(JSON.stringify(metadata)));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await screen.findByRole('button',{name:/Narrator.*Fixture A/})).toBeVisible();await readHindi();
    expect(await screen.findByRole('button',{name:/Narrator.*Fixture B/})).toBeVisible();await userEvent.click(screen.getByRole('button',{name:'Show original story'}));expect(await screen.findByRole('button',{name:/Narrator.*Fixture A/})).toBeVisible();
  });
  it('bounds the full translation action when capability preflight stalls', async () => {
    const {repository,entry}=await setup();vi.stubGlobal('fetch',async()=>new Response(JSON.stringify(caps)));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    const button=await screen.findByRole('button',{name:'Read in Hindi'});await waitFor(()=>expect(button).toBeEnabled());
    vi.useFakeTimers();let posts=0;
    vi.stubGlobal('fetch',(_url:string,init:RequestInit)=>{if(init.method==='POST')posts++;return new Promise((_resolve,reject)=>init.signal!.addEventListener('abort',()=>reject(new DOMException('Cancelled','AbortError'))));});
    fireEvent.click(button);await act(async()=>{await vi.advanceTimersByTimeAsync(20_000);});
    expect(screen.getByRole('alert')).toHaveTextContent('translation took too long');expect(button).toBeEnabled();expect(posts).toBe(0);
  });
  it('does not borrow directed eligibility from another recording model', async () => {
    const {db,repository,diary,entry,take}=await setup();await db.takes.update([diary.diaryId,take.takeId],{cues:[{sentence:0,emotion:'whisper',soundAfter:null}]});
    const start=await repository.getTakeSnapshot(diary.diaryId,take.takeId);const identity={diaryId:diary.diaryId,takeId:take.takeId,text:take.scene,language:take.language,voiceId:'fixture-a',provider:'fixture',model:'older-recording',format:'wav',delivery:'directed' as const,rulesVersion:1,partIndex:0,finalScript:'<whisper>'+take.scene};const blob=new NodeBlob(['not a current recording'],{type:'audio/wav'}) as unknown as Blob;await repository.saveAudio(start.guard,{...identity,cacheKey:audioCacheKey(identity),blob,size:blob.size,lastPlayedAt:null});
    const metadata={...caps,narration:{...caps.narration,provider:'fixture',model:'current-recording',codec:'wav',voices:[{id:'fixture-a',label:'Fixture A',language:'en-IN'}]}};
    vi.stubGlobal('fetch',async()=>new Response(JSON.stringify(metadata)));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await screen.findByRole('button',{name:/Narrator.*Fixture A/})).toBeVisible();expect(screen.queryByRole('group',{name:'Delivery'})).not.toBeInTheDocument();
  });
});
