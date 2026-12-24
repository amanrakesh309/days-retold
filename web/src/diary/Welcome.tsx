import { Link } from 'react-router-dom';

function DiaryDate() {
  const now = new Date();
  return <time dateTime={[now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')}>
    {new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)}
  </time>;
}

export function Welcome() {
  return <div className="page-content welcome">
    <div className="date-line"><DiaryDate/><span aria-hidden="true">✦</span></div>
    <p className="eyebrow welcome-label">AN ORDINARY DAY. ANOTHER KIND OF STORY.</p>
    <h1>What stayed with<br className="desktop-break"/> you today?</h1>
    <p className="intro">A small moment can open a whole new world.</p>
    <div className="sample-note">
      <span className="note-label">A MOMENT FROM OUR FICTIONAL DIARY</span>
      <blockquote>“I finally let someone hear<br className="desktop-break"/> the story I wrote.”</blockquote>
      <div className="writing-rule" aria-hidden="true"/>
      <p>In another telling, a letter slips beneath a blue door.<br className="desktop-break"/> And someone knocks back.</p>
    </div>
    <div className="welcome-action"><Link id="sample-opener" className="button" to="/sample" state={{ from: '/today' }}>Try a sample <span aria-hidden="true">↗</span></Link><span>A fictional scene, ready to read.</span></div>
    <aside className="privacy-note"><p>This early edition opens with a fictional sample. Personal writing and saving are coming next.</p><p>Your diary will live in this browser. Anyone sharing it can see your entries; clearing site data removes them. Cloud processing will require your choice to share.</p></aside>
  </div>;
}
