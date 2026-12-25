import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserMedia, withPlaybackLock } from './browser-media';
afterEach(() => vi.unstubAllGlobals());
describe('browser clip resources', () => {
  it('keeps pause position, advances separate clips and revokes URLs on change or disposal', async () => {
    const instances: FakeAudio[] = []; const revoked: string[] = []; let created = 0;
    class FakeAudio { src = ''; currentTime = 0; onended: (()=>void)|null = null; onerror: (()=>void)|null = null; preload = ''; paused = true; constructor(){ instances.push(this); } async play(){this.paused=false;} pause(){this.paused=true;} load(){} removeAttribute(){this.src='';} }
    vi.stubGlobal('Audio',FakeAudio); vi.stubGlobal('URL',{createObjectURL:()=>`blob:fixture-${++created}`,revokeObjectURL:(url:string)=>revoked.push(url)});
    const media = browserMedia(); let ended = 0;
    media.load([new Blob(['part one']),new Blob(['part two'])],()=>{ended++;});
    expect(created).toBe(0); await media.play(0); instances[0].currentTime=3; media.pause(); await media.play(0);
    expect(instances[0].currentTime).toBe(3); expect(created).toBe(1);
    instances[0].onended?.(); expect(ended).toBe(1);
    await media.play(1); expect(instances[0].currentTime).toBe(0); expect(revoked).toEqual(['blob:fixture-1']);
    media.dispose(); expect(revoked).toEqual(['blob:fixture-1','blob:fixture-2']); expect(instances[0].src).toBe('');
  });
  it('serializes same-setting work and never starts cancelled queued work', async () => {
    let release!:()=>void; const held = new Promise<void>(resolve=>{release=resolve;}); const order:number[]=[];
    const first=withPlaybackLock('fixture-lock',new AbortController().signal,async()=>{order.push(1);await held;order.push(2);});
    const cancellation=new AbortController(); const second=withPlaybackLock('fixture-lock',cancellation.signal,async()=>{order.push(3);}).catch(()=>undefined);
    await Promise.resolve(); cancellation.abort(); release(); await Promise.all([first,second]); expect(order).toEqual([1,2]);
  });
  it('reports a late audio error and ignores ended callbacks from an older playlist', async () => {
    let audio!: { onended:(()=>void)|null; onerror:(()=>void)|null }; let count=0;
    class FakeAudio { src='';currentTime=0;preload='';onended:(()=>void)|null=null;onerror:(()=>void)|null=null;constructor(){audio=this;}async play(){}pause(){}load(){}removeAttribute(){} }
    vi.stubGlobal('Audio',FakeAudio); vi.stubGlobal('URL',{createObjectURL:()=>`blob:fixture-${++count}`,revokeObjectURL:()=>{}});
    const media=browserMedia(); let failures=0; let oldEnded=0; let newEnded=0;
    media.load([new Blob(['one'])],()=>{oldEnded++;},()=>{failures++;}); await media.play(0); const stale=audio.onended;
    audio.onerror?.(); expect(failures).toBe(1);
    media.load([new Blob(['two'])],()=>{newEnded++;}); await media.play(0); stale?.(); expect(oldEnded).toBe(0); expect(newEnded).toBe(0);
    audio.onended?.(); expect(newEnded).toBe(1); media.dispose();
  });
});
