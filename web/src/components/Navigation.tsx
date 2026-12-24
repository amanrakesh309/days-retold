import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';

export function Navigation() {
  return <nav className="page-navigation" aria-label="Your diary">
    <NavLink to="/today"><Icon name="pen"/><span>Today</span></NavLink>
    <NavLink to="/diary"><Icon name="diary"/><span>Diary</span></NavLink>
    <NavLink to="/book"><Icon name="book"/><span>My Book</span></NavLink>
  </nav>;
}
