import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import blueDoor from '../assets/blue-door.svg';
import sample from '../../../fixtures/blue-door-comparison.json';

export function SampleReader() {
  const location = useLocation();
  const requestedFrom: unknown = location.state?.from;
  const from = typeof requestedFrom === 'string' && ['/today', '/diary', '/book'].includes(requestedFrom) ? requestedFrom : '/today';
  return <article className="sample-reader" aria-labelledby="chapter-title">
    <div className="reader-illustration">
      <img src={blueDoor} alt="An illuminated blue door above quiet rooftops in a moonlit city." width="760" height="370"/>
      <header className="reader-topbar"><Link className="back-link" to={from} state={{ returnFocus: 'sample-opener' }}><Icon name="arrow"/>Back to diary</Link><span className="sample-badge">Fictional sample</span></header>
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
