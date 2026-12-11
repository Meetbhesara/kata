import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  function linkClass({ isActive }) {
    return isActive
      ? 'text-sm font-medium text-slate-900 border-b-2 border-slate-900 pb-0.5'
      : 'text-sm text-slate-600 hover:text-slate-900 pb-0.5';
  }

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3.5">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            EventHub
          </h1>

          {isAuthenticated && (
            <nav className="flex items-center gap-6">
              <NavLink to="/events" className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <span className="text-sm text-slate-600">
                {user.name}{' '}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign Out
              </button>
            </>
          ) : (
            <nav className="flex items-center gap-4">
              <NavLink to="/login" className={linkClass}>
                Sign In
              </NavLink>
              <NavLink
                to="/register"
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Register
              </NavLink>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
