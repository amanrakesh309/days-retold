import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';
import { useWorkspace } from '../app/WorkspaceContext';

export function Navigation() {
  const { path } = useWorkspace();
  return <nav className="page-navigation" aria-label="Your diary">
    <NavLink to={path('/today')}><Icon name="pen"/><span>Today</span></NavLink>
    <NavLink to={path('/diary')}><Icon name="diary"/><span>Diary</span></NavLink>
    <NavLink to={path('/book')}><Icon name="book"/><span>My Book</span></NavLink>
  </nav>;
}
