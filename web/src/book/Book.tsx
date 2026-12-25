import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useWorkspace } from '../app/WorkspaceContext';

export function Book() {
  const { path } = useWorkspace();
  return <div className="page-content empty-page book-empty">
    <p className="eyebrow">A WORLD THAT GROWS WITH YOU</p>
    <div className="book-ornament" aria-hidden="true"><Icon name="book"/></div>
    <h1>Your first chapter can begin with any entry.</h1>
    <p className="intro">One day, a memory. The next, a world.</p>
    <p className="empty-description">Only the stories you choose will belong here. Saving a diary entry leaves this book untouched.</p>
    <Link className="button button--midnight" to={path('/diary')}>Open Diary <span aria-hidden="true">↗</span></Link>
    <Link id="sample-opener" className="text-link book-sample-link" to="/sample">Explore the fictional sample</Link>
  </div>;
}
