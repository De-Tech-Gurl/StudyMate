import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BellRing,
  BookOpen,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Library,
  LogOut,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import StudyMateLogo from '../ui/StudyMateLogo.jsx';
import { useAuth } from '../../hooks/useAuth.js';

const navGroups = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/library', label: 'My Library', icon: Library },
      { to: '/tracker', label: 'Reading Tracker', icon: BookOpen },
      { to: '/schedule', label: 'Study Schedule', icon: CalendarDays },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    ],
  },
  {
    label: 'Focus & Insights',
    items: [
      { to: '/reminders', label: 'Reminders', icon: BellRing },
      { to: '/activity', label: 'Activity History', icon: Activity },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError('');
    try {
      const { error } = await signOut();
      if (error) throw error;
    } catch (error) {
      setSignOutError(error.message || 'Could not sign out.');
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarInner = (
    <div className="flex h-full flex-col border-r border-[var(--border-color)] bg-white">
      <div className="flex h-[72px] items-center justify-between border-b border-[var(--border-color)] px-5">
        <Link to="/dashboard" onClick={onClose} className="focus:outline-none">
          <StudyMateLogo size={34} subtitle="STUDY OS · V1" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-primary)] lg:hidden"
        >
          <X size={16} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-5" aria-label="Workspace navigation">
        <div className="space-y-6">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="font-mono-label mb-2 px-2.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-[var(--ease-spring)] ${
                          isActive
                            ? 'bg-[var(--primary-purple)] text-white shadow-[0_8px_20px_-12px_rgba(148,103,227,0.85)]'
                            : 'text-[var(--text-primary)]/85 hover:translate-x-0.5 hover:bg-[var(--pale-lavender)] hover:text-[var(--text-primary)]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={17}
                            strokeWidth={isActive ? 2.2 : 1.9}
                            className={
                              isActive
                                ? 'text-white'
                                : 'text-[var(--text-primary)]/60 transition-colors group-hover:text-[var(--primary-purple)]'
                            }
                          />
                          <span className="truncate">{label}</span>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent-orange)]"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-[var(--border-color)] p-3.5 space-y-2.5">
        {signOutError && <p role="alert" className="px-1 text-[11px] text-[#9A3434]">{signOutError}</p>}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-color)] px-3 text-xs font-semibold text-[var(--text-primary)]/80 transition-colors hover:border-[var(--soft-lavender)] hover:bg-[var(--pale-lavender)]/60 hover:text-[var(--primary-purple)] disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut size={14} />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
        <Link
          to="/"
          onClick={onClose}
          className="flex items-center justify-between rounded-xl border border-[var(--border-color)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]/80 transition-colors hover:border-[var(--soft-lavender)] hover:bg-[var(--pale-lavender)]/60 hover:text-[var(--primary-purple)]"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles size={14} className="text-[var(--accent-orange)]" />
            Welcome Overview
          </span>
          <span aria-hidden="true" className="font-mono text-[10px]">
            ↗
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {sidebarInner}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close overlay"
            onClick={onClose}
            className="fixed inset-0 cursor-pointer bg-[var(--text-primary)]/35 backdrop-blur-[2px]"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarInner}</div>
        </div>
      )}
    </>
  );
}
