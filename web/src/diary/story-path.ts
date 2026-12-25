import type { StoryStyle } from '../../../contracts/api';
export function storyPath(base: string, view: 'review' | 'story', style: StoryStyle, from?: StoryStyle) {
  const [pathname, search = ''] = base.split('?'); const query = new URLSearchParams(search);
  query.set('view', view); query.set('style', style); if (from) query.set('from', from); else query.delete('from');
  return `${pathname}?${query}`;
}
const diaryPositions = new Map<string, number>();
export function rememberDiaryPosition(path: string) { diaryPositions.set(path, window.scrollY); }
export function diaryPosition(path: string) { return diaryPositions.get(path) ?? 0; }
