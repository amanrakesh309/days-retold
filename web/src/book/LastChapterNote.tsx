import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useWorkspace } from '../app/WorkspaceContext';
import type { BookSnapshot } from '../storage';
import './book.css';

export function LastChapterNote() {
  const { t } = useInterfaceLanguage();
  const { diary, repository, path } = useWorkspace();
  const [book, setBook] = useState<BookSnapshot | null>(null);
  useEffect(() => {
    setBook(null);
    if (!diary) return;
    const subscription = liveQuery(() => repository.getBookSnapshot(diary.diaryId)).subscribe({ next: setBook, error: () => setBook(null) });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  const head = book?.chapters.at(-1);
  if (!head || book?.diary.diaryId !== diary?.diaryId) return null;
  const excerpt = Array.from(head.take.scene).slice(0, 180).join('');
  const destination = new URLSearchParams(path('/book').split('?')[1]); destination.set('chapter', String(head.chapter.number));
  return <details className="last-chapter-note"><summary><Icon name="book"/>{t("From your last chapter")}<span aria-hidden="true">⌄</span></summary><p lang={head.take.language === 'hi-IN' ? 'hi' : 'en'}>{excerpt}{Array.from(head.take.scene).length > 180 ? '…' : ''}</p><Link className="text-link" to={`/book?${destination}`}>{t("Read chapter ")}{head.chapter.number}</Link></details>;
}
