import { Link } from 'react-router-dom';
import { DiaryDate } from './DiaryDate';

export function Welcome() {
  return <div className="page-content welcome">
    <DiaryDate/>
    <p className="eyebrow welcome-label">AN ORDINARY DAY. ANOTHER KIND OF STORY.</p>
    <h1>What stayed with<br className="desktop-break"/> you today?</h1>
    <p className="intro">A small moment can open a whole new world.</p>
    <div className="sample-note">
      <span className="note-label">A MOMENT FROM OUR FICTIONAL DIARY</span>
      <blockquote>“I finally let someone hear<br className="desktop-break"/> the story I wrote.”</blockquote>
      <div className="writing-rule" aria-hidden="true"/>
      <p>In another telling, a letter slips beneath a blue door.<br className="desktop-break"/> And someone knocks back.</p>
    </div>
    <div className="welcome-action"><Link className="button" to="/today">Start my diary <span aria-hidden="true">↗</span></Link><Link id="sample-opener" className="text-link" to="/sample">Try a sample</Link></div>
    <aside className="privacy-note"><p>Your diary stays in this browser. Anyone sharing this browser profile can see your entries; clearing site data removes them.</p><p>Writing and saving make no AI request. Future cloud processing will require your choice to share.</p></aside>
  </div>;
}
