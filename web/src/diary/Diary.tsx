import { Link } from 'react-router-dom';

export function Diary() {
  return <div className="page-content empty-page">
    <p className="eyebrow">THE WORDS YOU KEEP</p>
    <h1>Your days, in your own words.</h1>
    <p className="intro">A place for the things you want to remember.</p>
    <div className="quiet-rule" aria-hidden="true"/>
    <p className="empty-description">Your diary is waiting for its first entry. Writing and saving arrive in the next edition.</p>
    <Link id="sample-opener" className="text-link" to="/sample" state={{ from: '/diary' }}>Read a fictional diary & story <span aria-hidden="true">→</span></Link>
  </div>;
}
