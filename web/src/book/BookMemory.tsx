import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import type { MemorySnapshot } from '../storage';

/** Read-only approved history; readers receive the selected chapter's snapshot. */
export function BookMemory({ memory }: { memory: MemorySnapshot }) {
  const { t } = useInterfaceLanguage();
  return <details className="book-memory">
    <summary>{t("What your book remembers")}</summary>
    <p className="book-recap">{memory.recap}</p>
    {memory.facts.length ? <ul>{memory.facts.map(fact => <li key={fact.id}><strong>{fact.name}</strong><span>{fact.fact}</span></li>)}</ul> : <p>{t("No recurring details are saved.")}</p>}
    {memory.thread && <p><span className="note-label">{t("UNFINISHED THREAD")}</span><br/>{memory.thread}</p>}
    {Boolean(memory.resolvedThreads?.length) && <details><summary>{t('Resolved threads')}</summary><ul>{memory.resolvedThreads!.map((thread, index) => <li key={index}>{thread}</li>)}</ul></details>}
  </details>;
}
