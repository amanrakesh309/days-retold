import type { FantasyContext, RecentChapter } from '../../../../contracts/api';
import type { MemorySnapshot } from '../../storage/models';

/** Start the visible review from the accepted head, without IDs, full past chapters or rejected previews. */
export function approvedFantasyContext(setting: string, memory: MemorySnapshot | null, recentChapters: RecentChapter[] = [], lastSceneEnding?: string): FantasyContext {
  return {
    setting,
    ...(memory ? {
      alias: memory.alias,
      facts: memory.facts.map(({ kind, name, fact }) => ({ kind, name, fact })),
      recap: memory.recap,
      ...(memory.thread ? { thread: memory.thread } : {}),
      ...(memory.resolvedThreads?.length ? { resolvedThreads: [...memory.resolvedThreads] } : {}),
      ...(recentChapters.length ? { recentChapters: recentChapters.map(chapter => ({ ...chapter })) } : {}),
      ...(lastSceneEnding ? { lastSceneEnding } : {}),
    } : {}),
  };
}

/** Exact tail excerpt; accepted prose is never rewritten or stored a second time. */
export function sceneEnding(scene: string): string {
  const sentences = scene.trim().match(/[^.!?।॥]+(?:[.!?।॥]+[”’"']*|$)/gu);
  const ending = sentences?.filter(sentence => sentence.trim()).at(-1)?.trim() ?? scene.trim();
  return Array.from(ending).slice(-160).join('');
}

/** Explicitly labelled excerpt only; never shortens the accepted chapter itself. */
export function recentChapter(take: { title: string; scene: string }): RecentChapter {
  const sentence = take.scene.match(/^.*?[.!?।॥](?:[”’"']*)(?=\s|$)/u)?.[0] ?? take.scene;
  return { title: take.title, opening: Array.from(sentence).slice(0, 160).join('') };
}
