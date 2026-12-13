import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const link = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-ink/5'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <NavLink to="/" className="font-display text-xl font-extrabold tracking-tight">
          Stubhub<span className="text-stub"> Lite</span>
        </NavLink>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
          <NavLink to="/" end className={link}>Events</NavLink>
          <NavLink to="/bookings" className={link}>My bookings</NavLink>
          {isAdmin && <NavLink to="/admin" className={link}>Manage events</NavLink>}
          <span className="mx-2 hidden text-sm text-ink-soft sm:inline">{user.name}</span>
          <button
            className="btn-ghost !py-1.5"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
