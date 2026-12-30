import type { FantasyContext, Language, StoryRequest, StoryStyle } from '../../../../contracts/api';
import { validateStoryRequest } from '../../api/stories';
/** Build exactly the content the writer sees; no local IDs or hidden history cross this boundary. */
export function reviewedRequest(excerpt: string, style: StoryStyle, language: Language, context: FantasyContext, withheldNames: string[]): StoryRequest {
  const request: StoryRequest = style === 'comedy' ? { excerpt, style, language } : { excerpt, style, language, context };
  if (style === 'fantasy') {
    const fields = [excerpt, context.setting, context.alias ?? '', context.recap ?? '', context.thread ?? '', context.nameHint ?? '', context.requiredDetail?.name ?? '', context.lastSceneEnding ?? '', ...(context.facts ?? []).flatMap(fact => [fact.name, fact.fact]), ...(context.recentChapters ?? []).flatMap(chapter => [chapter.title, chapter.opening]), ...(context.resolvedThreads ?? [])];
    const normalizedNames = withheldNames.map(name => name.normalize('NFKC').trim().toLocaleLowerCase()).filter(Boolean);
    const normalizedFields = fields.map(field => field.normalize('NFKC').toLocaleLowerCase());
    if (normalizedNames.some(name => normalizedFields.some(field => field.includes(name)))) throw new Error('A withheld name is still in the outgoing material. Remove it from the visible fields or include that detail again.');
  }
  validateStoryRequest(request);
  return request;
}
