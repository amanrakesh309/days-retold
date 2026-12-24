import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';

export function Book() {
  return <div className="page-content empty-page book-empty">
    <p className="eyebrow">A WORLD THAT GROWS WITH YOU</p>
    <div className="book-ornament" aria-hidden="true"><Icon name="book"/></div>
    <h1>Your first chapter can begin with any entry.</h1>
    <p className="intro">One day, a memory. The next, a world.</p>
    <p className="empty-description">Only the stories you choose will belong here. For now, step into The City of Doors in our fictional sample.</p>
    <Link id="sample-opener" className="button button--midnight" to="/sample" state={{ from: '/book' }}>Open the sample book <span aria-hidden="true">↗</span></Link>
  </div>;
}
