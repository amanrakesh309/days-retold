import { expect, it } from 'vitest';
import { validateStoryRequest } from './stories';
it('allows a 500-character world while retaining the 2000-character excerpt limit',()=>{const base={excerpt:'क'.repeat(2000),style:'fantasy' as const,language:'hi-IN' as const,context:{setting:'🌿'.repeat(500)}};expect(()=>validateStoryRequest(base)).not.toThrow();expect(()=>validateStoryRequest({...base,context:{setting:'🌿'.repeat(501)}})).toThrow();expect(()=>validateStoryRequest({...base,excerpt:'क'.repeat(2001)})).toThrow();});
