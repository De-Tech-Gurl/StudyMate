import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, BellRing, CalendarClock, CheckCircle2, Sparkles } from 'lucide-react';
import MonoBadge from '../ui/MonoBadge.jsx';
import { useApp } from '../../hooks/useApp.js';

const iconMap = {
  upcoming: CalendarClock,
  due: BellRing,
  overdue: AlertTriangle,
  milestone: Sparkles,
};

export default function NotificationBell() {
  const { notifications, markNotificationRead } = useApp();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  const visible = notifications.filter((item) => !item.dismissed);
  const unreadCount = visible.filter((item) => !item.readAt).length;
  const recent = visible.slice(0, 4);

  useEffect(() => {
    function handleOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEsc(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open notifications"
        aria-expanded={open}
        className={`relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 ease-[var(--ease-spring)] ${
          open
            ? 'border-[var(--primary-purple)] bg-[var(--pale-lavender)] text-[var(--primary-purple)]'
            : 'border-[var(--border-color)] bg-white text-[var(--text-primary)] hover:border-[var(--soft-lavender)] hover:bg-[var(--pale-lavender)]'
        }`}
      >
        <Bell size={18} strokeWidth={1.9} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--accent-orange)]"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Reminders"
          className="animate-sm-fade-up absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-[20px] border border-[var(--border-color)] bg-white shadow-[0_18px_40px_-20px_rgba(47,41,57,0.3)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--pale-lavender)]/60 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">Reminders</p>
              <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
                Live in-app alerts
              </p>
            </div>
            <MonoBadge tone={unreadCount > 0 ? 'orange' : 'lavender'} dot={unreadCount > 0}>
              {unreadCount} new
            </MonoBadge>
          </div>

          {recent.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-semibold text-[var(--text-primary)]">All caught up</p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Upcoming sessions and overdue targets appear here automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {recent.map((item) => {
                const Icon = iconMap[item.type] ?? CalendarClock;
                const unread = !item.readAt;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left hover:bg-[var(--pale-lavender)]/45 ${
                        unread ? 'bg-[var(--pale-lavender)]/25' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          item.type === 'overdue'
                            ? 'bg-[var(--accent-orange)]/20 text-[#9A5B09]'
                            : 'bg-[var(--pale-lavender)] text-[var(--primary-purple)]'
                        }`}
                      >
                        <Icon size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-primary)]/65">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-[var(--border-color)] px-4 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)]/60">
              <CheckCircle2 size={13} className="text-[var(--primary-purple)]" />
              In-app centre
            </span>
            <Link
              to="/reminders"
              onClick={() => setOpen(false)}
              className="font-mono-label text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
            >
              View all →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
