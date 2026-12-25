import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import blueDoor from '../assets/blue-door.svg';
import sample from '../../../fixtures/blue-door-comparison.json';
import { useWorkspace } from '../app/WorkspaceContext';

export function SampleReader() {
  const { diary, repository, path } = useWorkspace();
  const [entryId, setEntryId] = useState<string>();
  useEffect(() => {
    if (!diary) return;
    let active = true;
    repository.listEntries(diary.diaryId).then(entries => {
      const original = entries.find(entry => entry.originalText === sample.sourceEntry) ?? entries.at(-1);
      if (active) setEntryId(original?.entryId);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [diary?.diaryId, repository]);
  const from = path('/diary', entryId);
  return <article className="sample-reader" aria-labelledby="chapter-title">
    <div className="reader-illustration">
      <img src={blueDoor} alt="An illuminated blue door above quiet rooftops in a moonlit city." width="760" height="370"/>
      <header className="reader-topbar"><Link className="back-link" to={from} state={{ returnFocus: 'sample-opener' }}><Icon name="arrow"/>Back to diary</Link><span className="sample-badge">Prepared scene</span></header>
    </div>
    <div className="reader-content">
      <p className="eyebrow">THE CITY OF DOORS · EPIC FANTASY</p>
      <div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>
      <h1 id="chapter-title">{sample.title}</h1>
      <p className="story-prose">{sample.scene}</p>
      <div className="narration-unavailable"><Icon name="sound"/><div><p>Narration is not available yet.</p><span>This sample is ready to read. No audio has been generated.</span></div></div>
      <details className="source-entry"><summary>The moment behind the story</summary><p className="note-label">FICTIONAL ORIGINAL</p><blockquote>“{sample.sourceEntry}”</blockquote></details>
      <p className="sample-disclosure">A prepared fictional scene. Opening it makes no AI request and adds nothing to your book.</p>
      <Link className="text-link" to={from} state={{ returnFocus: 'sample-opener' }}><Icon name="arrow"/>Return to the diary</Link>
    </div>
  </article>;
}
