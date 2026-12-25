import type { FantasyContext, Language, StoryRequest, StoryStyle } from '../../../../contracts/api';
import { validateStoryRequest } from '../../api/stories';
/** Build exactly the content the writer sees; no local IDs or hidden history cross this boundary. */
export function reviewedRequest(excerpt: string, style: StoryStyle, language: Language, context: FantasyContext, withheldNames: string[]): StoryRequest {
  const request: StoryRequest = style === 'comedy' ? { excerpt, style, language } : { excerpt, style, language, context };
  if (style === 'fantasy') {
    const fields = [excerpt, context.setting, context.alias ?? '', context.recap ?? '', context.thread ?? '', context.nameHint ?? '', ...(context.facts ?? []).flatMap(fact => [fact.name, fact.fact])];
    if (withheldNames.some(name => name.trim() && fields.some(field => field.normalize('NFKC').toLocaleLowerCase().includes(name.normalize('NFKC').toLocaleLowerCase())))) throw new Error('A withheld name is still in the outgoing material. Remove it from the visible fields or include that detail again.');
  }
  validateStoryRequest(request);
  return request;
}
