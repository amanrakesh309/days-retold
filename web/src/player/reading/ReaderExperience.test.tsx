import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Blob as NodeBlob } from 'node:buffer';
import { DiaryApp as App } from '../../App';
import { audioCacheKey, DiaryDatabase, DiaryRepository } from '../../storage';
const databases: DiaryDatabase[] = [];
afterEach(async () => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); await Promise.all(databases.splice(0).map(db => db.delete())); });
const caps = { schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories','translations','transcriptions'], languages: ['en-IN','hi-IN'], csrfToken: null, story: { provider: 'fixture', model: 'fixture-v1', available: true }, narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', provider: 'disabled', fixtureAvailable: false, paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } } };
async function setup(profile: 'mock' | 'sarvam' = 'mock') {
  const db = new DiaryDatabase(`p3-reader-${crypto.randomUUID()}`); databases.push(db); const repository = new DiaryRepository(db);
  const diary = await repository.openWorkspace(profile,'personal'); await repository.completeSetup(diary.diaryId,'A city of lanterns.');
  const draft = await repository.createDraft(diary.diaryId,'2026-12-25'); const entry = await repository.saveEntry(diary.diaryId,draft.entryId,'ORIGINAL_ONLY: I did not send the proposal.',0,0);
  const snapshot = await repository.getStorySnapshot(diary.diaryId,entry.entryId,'fantasy');
  const take = await repository.commitTake(snapshot.guard,'A fictional light.','en-IN',{story:{ title:'A Quiet Road',scene:'The traveller did not send the proposal.',proposal:{bookTitle:'The Road',alias:'The Traveller',detail:null,recap:'A proposal stayed unsent.',thread:null}},provider: profile === 'sarvam' ? 'sarvam' : 'fixture',model: profile === 'sarvam' ? 'sarvam-105b' : 'fixture-v1',operationId:'fictional'});
  return {db,repository,diary,entry,take};
}
async function readHindi() { const button=await screen.findByRole('button',{name:'Read in Hindi'}); await waitFor(()=>expect(button).toBeEnabled()); await userEvent.click(button); }
describe('reader control and translation', () => {
  it('refreshes an older scene-only translation only after confirmation and retains it for reference', async () => {
    const { repository, diary, entry, take } = await setup(); let posts = 0;
    const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(guard, { text: 'पुराना अनुवाद।', language: 'hi-IN', provider: 'fixture', model: 'fixture-v1' });
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(caps));
      posts++;
      return new Response(JSON.stringify({ title: 'शांत राह', text: 'यात्री ने प्रस्ताव नहीं भेजा।' }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init!.headers as Record<string,string>)['Idempotency-Key'] } });
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await readHindi(); expect(await screen.findByText('पुराना अनुवाद।')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Translate title and story again' }));
    const dialog = screen.getByRole('dialog', { name: 'Replace saved translation?' });
    expect(dialog).toHaveTextContent('title and scene'); expect(posts).toBe(0);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.getByText('पुराना अनुवाद।')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Translate title and story again' }));
    await userEvent.click(screen.getByRole('button', { name: 'Replace translation' }));
    expect(await screen.findByRole('heading', { name: 'शांत राह' })).toBeVisible(); expect(posts).toBe(1);
    expect((await repository.getTakeSnapshot(diary.diaryId, take.takeId)).take.translation).toMatchObject({ previousText: 'पुराना अनुवाद।', title: 'शांत राह' });
  });
  it('edits saved Hindi in a restricted session without any processing request and preserves provider words', async () => {
    const { repository, diary, entry, take } = await setup('sarvam'); let posts = 0;
    const before = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(before.guard, { text: 'यात्री ने प्रस्ताव नहीं भेजा।', language: 'hi-IN', provider: 'sarvam', model: 'mayura:v1' });
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') posts++;
      return new Response(JSON.stringify({ ...caps, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [] }));
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit saved translation' }));
    const field = screen.getByRole('textbox', { name: 'Hindi translation' }); expect(field).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Source story' })).toHaveTextContent(take.scene);
    fireEvent.change(field, { target: { value: 'यात्री ने वह प्रस्ताव नहीं भेजा।' } });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Edit saved translation' })).toHaveFocus();
    expect((await repository.getTakeSnapshot(diary.diaryId, take.takeId)).take.translation?.text).toBe('यात्री ने प्रस्ताव नहीं भेजा।');
    await userEvent.click(screen.getByRole('button', { name: 'Edit saved translation' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Hindi translation' }), { target: { value: 'यात्री ने वह प्रस्ताव नहीं भेजा।' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save local changes' }));
    expect(await screen.findByText('Translation changes saved in this browser. No credits used.')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit saved translation' })).toHaveFocus());
    await userEvent.click(screen.getByText('About this translation · edited locally'));
    expect(screen.getByText(/Translated with Sarvam.*Edited locally/)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Show original story' }));
    expect(screen.getByText(take.scene)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Edit saved translation' }));
    await userEvent.click(screen.getByText('Original provider translation'));
    expect(screen.getByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible(); expect(posts).toBe(0);
  });

  it('keeps an unsaved local draft when a competing translation makes its guard stale', async () => {
    const { repository, diary, entry, take } = await setup();
    const before = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(before.guard, { text: 'यात्री ने प्रस्ताव नहीं भेजा।', language: 'hi-IN', provider: 'fixture', model: 'fixture-v1' });
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(caps)));
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit saved translation' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Hindi translation' }), { target: { value: 'मेरी स्थानीय समीक्षा।' } });
    await act(async () => { const latest = await repository.getTakeSnapshot(diary.diaryId, take.takeId); await repository.correctTranslation(latest.guard, 'दूसरी स्थानीय समीक्षा।'); });
    await userEvent.click(screen.getByRole('button', { name: 'Save local changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('These changes were not saved');
    expect(screen.getByRole('textbox', { name: 'Hindi translation' })).toHaveValue('मेरी स्थानीय समीक्षा।');
    expect((await repository.getTakeSnapshot(diary.diaryId, take.takeId)).take.translation?.text).toBe('दूसरी स्थानीय समीक्षा।');
  });

  it('surfaces a changed live session and blocks fresh narration until the story is reopened', async () => {
    const { repository, entry } = await setup('sarvam'); let posts = 0;
    const live = { ...caps, serverProfile: 'sarvam', mode: 'sarvam', csrfToken: 'fictional-session', access: { operatorLoginAvailable: true, authenticated: true }, allowedOperations: ['narrations'], story: { provider: 'sarvam', model: 'sarvam-105b', available: true }, narration: { ...caps.narration, provider: 'sarvam', paidAvailable: true, codec: 'mp3', voices: [{ id: 'fictional-verified', label: 'Fictional verified', language: 'en-IN' }], defaults: { fantasy: 'fictional-verified', comedy: null } } };
    vi.stubGlobal('fetch', async (url: string) => { if (url.endsWith('capabilities')) return new Response(JSON.stringify(live)); posts++; return new Response('{}', { status: 403 }); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    const listen = await screen.findByRole('button', { name: 'Listen' }); await waitFor(() => expect(listen).toBeEnabled());
    await userEvent.click(listen);
    expect(await screen.findByRole('alert')).toHaveTextContent(/refresh.*review/i);
    expect(screen.getByRole('button', { name: 'Retry missing audio' })).toBeDisabled(); expect(posts).toBe(1);
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();
  });
  it('shows explicit live disclosure and requests matching live narration only on Listen', async () => {
    const { repository, entry } = await setup('sarvam'); let posts = 0;
    const live = { ...caps, serverProfile: 'sarvam', mode: 'sarvam', csrfToken: 'fictional-session', access: { operatorLoginAvailable: true, authenticated: true }, allowedOperations: ['stories', 'translations', 'narrations'], story: { provider: 'sarvam', model: 'sarvam-105b', available: true }, narration: { ...caps.narration, provider: 'sarvam', paidAvailable: true, codec: 'mp3', voices: [{ id: 'fictional-verified', label: 'Fictional verified', language: 'en-IN' }], defaults: { fantasy: 'fictional-verified', comedy: null } } };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(live));
      posts++; return new Response(new Uint8Array([73, 68, 51, 0]), { headers: { 'Content-Type': 'audio/mpeg', 'X-Provider': 'sarvam', 'X-Model': 'bulbul:v4-pro', 'X-Operation-Id': (init?.headers as Record<string, string>)['Idempotency-Key'] } });
    });
    vi.stubGlobal('AudioContext', class { async decodeAudioData() { return { duration: 1, numberOfChannels: 1 }; } async close() {} });
    vi.stubGlobal('Audio', class { src = ''; currentTime = 0; preload = ''; onended = null; onerror = null; async play() {} pause() {} load() {} removeAttribute() { this.src = ''; } });
    const OriginalURL = URL; vi.stubGlobal('URL', class extends OriginalURL { static createObjectURL() { return 'blob:synthetic-live-test'; } static revokeObjectURL() {} });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    await userEvent.click(await screen.findByText('About this story'));
    expect(screen.getByText(/Generated with Sarvam/)).toBeVisible();
    expect(await screen.findByText(/Listen sends.*Sarvam/)).toBeVisible();
    const listen = await screen.findByRole('button', { name: 'Listen' });
    await waitFor(() => expect(listen).toBeEnabled()); expect(posts).toBe(0);
    await userEvent.click(listen); await screen.findByRole('button', { name: 'Pause' }); expect(posts).toBe(1);
  });

  it('names the live destination in an explicit story review without submitting it', async () => {
    const { repository, entry } = await setup('sarvam'); let posts = 0;
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => { if (init?.method === 'POST') posts++; return new Response(JSON.stringify({ ...caps, serverProfile: 'sarvam', mode: 'sarvam', csrfToken: 'fictional-session', access: { operatorLoginAvailable: true, authenticated: true }, story: { provider: 'sarvam', model: 'sarvam-105b', available: true } })); });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=review&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    expect(await screen.findByText(/Sarvam.*app server/i)).toBeVisible(); expect(screen.getByRole('region', { name: 'Sharing review' })).toHaveTextContent('may use paid credits'); expect(posts).toBe(0);
  });
  it('switches the title with its translated scene and restores both originals without another request', async () => {
    const {db,repository,entry,take} = await setup(); const sent: unknown[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(caps));
      sent.push(JSON.parse(init!.body as string));
      return new Response(JSON.stringify({title:'एक शांत राह',text:'यात्री ने प्रस्ताव नहीं भेजा।'}),{headers:{'X-Provider':'fixture','X-Model':'fixture-v1','X-Operation-Id':(init!.headers as Record<string,string>)['Idempotency-Key']}});
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
    expect(await screen.findByRole('heading',{name:'A Quiet Road'})).toBeVisible();
    await readHindi();
    expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible();
    expect(sent).toEqual([{title:'A Quiet Road',text:'The traveller did not send the proposal.',sourceLanguage:'en-IN',targetLanguage:'hi-IN',preserveNames:[]}]);
    expect(screen.getByRole('heading',{name:'एक शांत राह'})).toHaveAttribute('lang','hi');
    expect(screen.queryByRole('button',{name:'Listen unavailable'})).not.toBeInTheDocument();
    expect(screen.getByText(/No approved recording matches/)).not.toBeVisible();
    await userEvent.click(screen.getByText('Audio unavailable'));
    expect(screen.getByText(/No approved recording matches/)).toBeVisible();
    await userEvent.click(screen.getByRole('button',{name:'Show original story'}));
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();
    expect(screen.getByRole('heading',{name:'A Quiet Road'})).toBeVisible();
    await readHindi();
    expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible(); expect(sent).toHaveLength(1);
    expect(screen.getByRole('heading',{name:'एक शांत राह'})).toBeVisible();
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
  it('pauses a failed paid translation without saving it or sending another request', async () => {
    const { repository, diary, entry, take } = await setup('sarvam'); let posts = 0;
    const live = { ...caps, serverProfile: 'sarvam', mode: 'sarvam', csrfToken: 'fictional-session', access: { operatorLoginAvailable: true, authenticated: true }, allowedOperations: ['translations'] };
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.endsWith('capabilities')) return new Response(JSON.stringify(live));
      posts++;
      return new Response(JSON.stringify({ code: 'PROVIDER_REQUEST_REJECTED', message: 'The provider rejected this request. Processing is paused for operator review; your saved writing remains available.', retryable: false, operationId: (init?.headers as Record<string, string>)['Idempotency-Key'] }), { status: 503 });
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    await readHindi();
    expect(await screen.findByRole('alert')).toHaveTextContent('paused for operator review');
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();
    expect(screen.getByText('Translation is paused for review. Your saved story remains readable.')).toBeVisible();
    const button = screen.getByRole('button', { name: 'Read in Hindi' }); expect(button).toBeDisabled();
    await userEvent.click(button); expect(posts).toBe(1);
    expect((await repository.getTakeSnapshot(diary.diaryId, take.takeId)).take.translation).toBeNull();
  });
  it('explains unavailable live translation accurately in a restricted session', async () => {
    const { repository, entry } = await setup('sarvam'); let posts = 0;
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') posts++;
      return new Response(JSON.stringify({ ...caps, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [] }));
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    expect(await screen.findByText('Translation is unavailable in this session. Your saved story remains readable.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Read in Hindi' })).toBeDisabled();
    expect(screen.queryByText(/Mock and local mode use/)).not.toBeInTheDocument(); expect(posts).toBe(0);
  });
  it('opens an exact saved Hindi translation while paid processing is restricted', async () => {
    const { repository, diary, entry, take } = await setup('sarvam'); let posts = 0;
    const before = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(before.guard, { text: 'यात्री ने प्रस्ताव नहीं भेजा।', language: 'hi-IN', provider: 'sarvam', model: 'mayura:v1' });
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') posts++;
      return new Response(JSON.stringify({ ...caps, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [] }));
    });
    render(<MemoryRouter initialEntries={[`/diary?entry=${entry.entryId}&view=story&style=fantasy`]}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
    await readHindi(); expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Show original story' }));
    expect(screen.getByText('The traveller did not send the proposal.')).toBeVisible();
    await readHindi(); expect(await screen.findByText('यात्री ने प्रस्ताव नहीं भेजा।')).toBeVisible(); expect(posts).toBe(0);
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
    fireEvent.click(button);await act(async()=>{await vi.advanceTimersByTimeAsync(40_000);});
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
