import type { StoryRequest, StoryResponse } from '../../../../contracts/api';

export type StoryQualityIssue = 'STORY_RECAP_UNCHANGED' | 'STORY_CUE_TEXT_UNEXPECTED' | 'STORY_UNREVIEWED_DETAIL' | 'STORY_LANGUAGE_MISMATCH';
const sounds = /(?<![\p{L}\p{N}_])(?:LAUGH|CRY|SIGH|COUGH)(?![\p{L}\p{N}_])/gu;
const normalized = (text: string) => text.normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase();
const numbers: Record<string, string> = { पांच: '5' };
['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].forEach((word, i) => { numbers[word] = String(i); });
['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'].forEach((word, i) => { numbers[word] = String(i); });
const units = [
  ['second', 'seconds?|सेकंड|सेकण्ड|सेकेंड'], ['minute', 'minutes?|मिनट'], ['hour', 'hours?|घंटा|घंटे|घंटों'],
  ['day', 'days?|दिन|दिनों|din'], ['week', 'weeks?|सप्ताह|हफ्ता|हफ्ते|हफ्तों|hafta|hafte'],
  ['month', 'months?|महीना|महीने|महीनों|mahina|mahine'], ['year', 'years?|साल|वर्ष|saal'],
] as const;
const duration = new RegExp(`(?<![\\p{L}\\p{N}_])(?<quantity>[0-9०-९]+|${Object.keys(numbers).sort((a, b) => b.length - a.length).join('|')})[\\s-]+(?:${units.map(([key, values]) => `(?<${key}>${values})`).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
function soundWords(text: string): Set<string> { return new Set([...text.matchAll(sounds)].map(match => match[0])); }
function durations(text: string): Set<string> {
  const result = new Set<string>();
  for (const match of normalized(text).matchAll(duration)) {
    const raw = match.groups!.quantity;
    const quantity = numbers[raw] ?? [...raw].map(char => char >= '०' && char <= '९' ? String(char.charCodeAt(0) - '०'.charCodeAt(0)) : char).join('').replace(/^0+(?!$)/u, '');
    const unit = units.find(([key]) => match.groups![key])?.[0];
    if (unit) result.add(`${quantity}:${unit}`);
  }
  return result;
}
/** Reject a new result without modifying it or requesting a repair. */
export function storyQualityIssue(response: StoryResponse, request: StoryRequest): StoryQualityIssue | null {
  const context = request.style === 'fantasy' ? request.context : null;
  if (context?.recap?.trim() && normalized(response.proposal!.recap) === normalized(context.recap)) return 'STORY_RECAP_UNCHANGED';
  const reviewed = [request.excerpt];
  if (context) {
    reviewed.push(context.setting, context.alias ?? '', context.recap ?? '', context.thread ?? '', context.nameHint ?? '', context.requiredDetail?.name ?? '');
    for (const fact of context.facts ?? []) reviewed.push(fact.name, fact.fact);
  }
  const core = [response.title, response.scene];
  if (response.proposal) {
    const proposal = response.proposal;
    core.push(proposal.bookTitle ?? '', proposal.alias ?? '', proposal.recap, proposal.thread ?? '', proposal.detail?.name ?? '', proposal.detail?.fact ?? '');
  }
  const allowed = soundWords(reviewed.join('\n'));
  if ([...soundWords(core.join('\n'))].some(word => !allowed.has(word))) return 'STORY_CUE_TEXT_UNEXPECTED';
  if (request.style === 'comedy') {
    const reviewedDurations = durations(request.excerpt);
    if ([...durations(core.join('\n'))].some(value => !reviewedDurations.has(value))) return 'STORY_UNREVIEWED_DETAIL';
  }
  if (request.language === 'hi-IN') {
    const names = [context?.alias, context?.nameHint, context?.requiredDetail?.name, ...(context?.facts?.map(fact => fact.name) ?? [])];
    const hindiTitle = (title: string) => /[\u0904-\u0939\u0958-\u0961\u0971-\u097F]/u.test(title) || names.includes(title.trim());
    if (!hindiTitle(response.title) || response.proposal?.bookTitle && !hindiTitle(response.proposal.bookTitle)) return 'STORY_LANGUAGE_MISMATCH';
  }
  return null;
}
