import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import NotificationBell from '../notifications/NotificationBell.jsx';
import SplitPillButton from '../ui/SplitPillButton.jsx';

export default function Topbar({ title, eyebrow = 'Workspace', onMenuClick }) {
  const [searchValue, setSearchValue] = useState('');
  const navigate = useNavigate();

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchValue.trim();
    if (!trimmed) return;
    navigate(`/library?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-[var(--border-color)] bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)] hover:bg-[var(--pale-lavender)] lg:hidden"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <p className="font-mono-label truncate text-[10px] font-medium text-[var(--primary-purple)]">
            {eyebrow}
          </p>
          <h1 className="truncate text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-xl">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search global books..."
            aria-label="Search global books on Open Library"
            className="h-10 w-56 rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/60 pr-4 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-colors focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none lg:w-64"
          />
        </form>

        <NotificationBell />

        <div className="hidden sm:block">
          <SplitPillButton label="Start Studying" to="/tracker" size="sm" variant="purple" />
        </div>
      </div>
    </header>
  );
}
