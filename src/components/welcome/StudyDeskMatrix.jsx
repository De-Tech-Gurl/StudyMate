import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

function formatShortDuration(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const studyTiles = [
  {
    id: 'library',
    index: '01',
    title: 'Study Library',
    meta: 'PDFs · Notes · Books',
    caption: 'Keep every textbook, slide deck, and course file in one indexed shelf.',
    to: '/library',
    bg: 'bg-[var(--pale-lavender)]',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <path
          d="M16 20C16 15.58 19.58 12 24 12H56V78H24C19.58 78 16 74.42 16 70V20Z"
          fill="#9467E3"
        />
        <path
          d="M64 12H96C100.42 12 104 15.58 104 20V70C104 74.42 100.42 78 96 78H64V12Z"
          fill="#FFFFFF"
          stroke="#DCD3ED"
          strokeWidth="2.5"
        />
        <rect x="74" y="28" width="20" height="5" rx="2.5" fill="#DCD3ED" />
        <rect x="74" y="40" width="14" height="5" rx="2.5" fill="#DCD3ED" />
        <circle cx="36" cy="45" r="9" fill="#F5F1FB" />
        <path d="M56 12H64V78H56V12Z" fill="#2F2939" />
      </svg>
    ),
  },
  {
    id: 'tracker',
    index: '02',
    title: 'Reading Tracker',
    meta: 'Pages · Chapters',
    caption: 'Log the last page you finished and watch remaining units calculate automatically.',
    to: '/tracker',
    bg: 'bg-white',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <circle cx="60" cy="45" r="30" stroke="#E9E4F2" strokeWidth="14" />
        <path
          d="M60 15 A30 30 0 0 1 86 60"
          stroke="#9467E3"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <circle cx="60" cy="45" r="8" fill="#F4A340" />
      </svg>
    ),
  },
  {
    id: 'schedule',
    index: '03',
    title: 'Study Schedule',
    meta: 'Mon · Wed · Fri',
    caption: 'Turn large books into calm recurring sessions with clear daily targets.',
    to: '/schedule',
    bg: 'bg-[var(--soft-lavender)]/60',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <rect x="18" y="16" width="24" height="24" rx="7" fill="#9467E3" />
        <rect x="48" y="16" width="24" height="24" rx="7" fill="#FFFFFF" />
        <rect x="78" y="16" width="24" height="24" rx="7" fill="#F4A340" />
        <rect x="18" y="48" width="24" height="24" rx="12" fill="#FFFFFF" />
        <rect x="48" y="48" width="54" height="24" rx="12" fill="#2F2939" />
        <circle cx="64" cy="60" r="4" fill="#F5F1FB" />
      </svg>
    ),
  },
  {
    id: 'bookmark',
    index: '04',
    title: 'Resume Spot',
    meta: 'Last Page Saved',
    caption: 'Never wonder where you stopped — jump straight back into your active chapter.',
    to: '/library',
    bg: 'bg-[var(--accent-orange)]/18',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <path
          d="M36 10H84V78L60 60L36 78V10Z"
          fill="#F4A340"
        />
        <rect x="48" y="24" width="24" height="6" rx="3" fill="#2F2939" />
        <circle cx="60" cy="43" r="6" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: 'tasks',
    index: '05',
    title: 'Task Manager',
    meta: 'Due Dates · Priority',
    caption: 'Track assignments, deadlines, priorities, and coursework categories in one place.',
    to: '/tasks',
    bg: 'bg-white',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <rect x="18" y="14" width="22" height="22" rx="6" fill="#9467E3" />
        <path d="M24 25L28 29L35 21" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="48" y="21" width="52" height="8" rx="4" fill="#DCD3ED" />
        <rect x="18" y="48" width="22" height="22" rx="6" fill="#F5F1FB" stroke="#9467E3" strokeWidth="2.5" />
        <rect x="48" y="55" width="38" height="8" rx="4" fill="#2F2939" />
      </svg>
    ),
  },
  {
    id: 'reminders',
    index: '06',
    title: 'Smart Reminders',
    meta: 'Due · Unfinished',
    caption: 'Gentle in-app nudges when a session starts or a daily target is unfinished.',
    to: '/reminders',
    bg: 'bg-[var(--pale-lavender)]',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <circle cx="60" cy="46" r="34" stroke="#DCD3ED" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="60" cy="46" r="24" fill="#DCD3ED" />
        <path d="M60 28C51 28 45 34 45 43V54L40 59H80L75 54V43C75 34 69 28 60 28Z" fill="#2F2939" />
        <circle cx="75" cy="30" r="7" fill="#F4A340" stroke="#F5F1FB" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'chapters',
    index: '07',
    title: 'Chapter Goals',
    meta: 'Daily Targets',
    caption: 'Stack small reading wins into measurable weekly completion streaks.',
    to: '/tracker',
    bg: 'bg-[var(--soft-lavender)]/45',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <rect x="18" y="58" width="84" height="14" rx="7" fill="#2F2939" />
        <rect x="28" y="38" width="64" height="14" rx="7" fill="#9467E3" />
        <rect x="40" y="18" width="40" height="14" rx="7" fill="#F4A340" />
      </svg>
    ),
  },
  {
    id: 'analytics',
    index: '08',
    title: 'Study Analytics',
    meta: 'Active vs Presence',
    caption: 'Compare real active focus intervals against raw open-tab presence.',
    to: '/analytics',
    bg: 'bg-white',
    renderShape: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-24" fill="none" aria-hidden="true">
        <rect x="22" y="48" width="16" height="28" rx="6" fill="#DCD3ED" />
        <rect x="44" y="32" width="16" height="44" rx="6" fill="#9467E3" />
        <rect x="66" y="40" width="16" height="36" rx="6" fill="#DCD3ED" />
        <rect x="88" y="16" width="16" height="60" rx="6" fill="#F4A340" />
      </svg>
    ),
  },
];

export default function StudyDeskMatrix() {
  const [activeTile, setActiveTile] = useState(null);
  const [visibleSeconds, setVisibleSeconds] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [lastAwaySeconds, setLastAwaySeconds] = useState(null);
  const hiddenAtRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setVisibleSeconds((prev) => prev + 1);
      }
    }, 1000);

    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
      } else if (hiddenAtRef.current !== null) {
        const away = Math.max(1, Math.round((Date.now() - hiddenAtRef.current) / 1000));
        hiddenAtRef.current = null;
        setLastAwaySeconds(away);
        setTabSwitches((prev) => prev + 1);
      }
    }

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const currentInfo = activeTile
    ? studyTiles.find((item) => item.id === activeTile)
    : null;

  const firstRow = studyTiles.slice(0, 4);
  const secondRow = studyTiles.slice(4, 8);

  return (
    <div className="relative rounded-[28px] border border-[var(--border-color)] bg-white p-4 sm:p-6 lg:p-8">
      {/* Architectural corner dots */}
      <span aria-hidden="true" className="absolute top-3 left-3 h-1.5 w-1.5 bg-[var(--text-primary)]" />
      <span aria-hidden="true" className="absolute top-3 right-3 h-1.5 w-1.5 bg-[var(--text-primary)]" />
      <span aria-hidden="true" className="absolute bottom-3 left-3 h-1.5 w-1.5 bg-[var(--text-primary)]" />
      <span aria-hidden="true" className="absolute right-3 bottom-3 h-1.5 w-1.5 bg-[var(--text-primary)]" />

      {/* Top mono metadata rail */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
        <span className="font-mono-label text-[10px] text-[var(--text-primary)]/60">
          Interactive Study Desk · Hover or click any tile
        </span>
        <span className="font-mono-label inline-flex items-center gap-1.5 text-[10px] font-semibold text-[var(--primary-purple)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-orange)]" />
          08 Modules · 01 Live Presence Demo
        </span>
      </div>

      {/* 3-row architectural grid: 4 tiles / live presence centerpiece / 4 tiles */}
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {firstRow.map((tile) => (
            <TileCard
              key={tile.id}
              tile={tile}
              isActive={activeTile === tile.id}
              onEnter={() => setActiveTile(tile.id)}
              onLeave={() => setActiveTile(null)}
            />
          ))}
        </div>

        {/* Unexpected centerpiece: LIVE Page Visibility demo */}
        <Link
          to="/activity"
          onMouseEnter={() => setActiveTile(null)}
          className="group relative flex flex-col items-center justify-between gap-5 overflow-hidden rounded-[22px] border border-[var(--soft-lavender)] bg-[var(--text-primary)] px-5 py-6 text-white transition-transform duration-300 ease-[var(--ease-spring)] hover:-translate-y-0.5 sm:flex-row sm:px-8"
        >
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10">
              <span
                aria-hidden="true"
                className="animate-sm-ring-spin absolute inset-0 rounded-full border-2 border-dashed border-[var(--accent-orange)]/75"
              />
              <span className="font-mono text-xs font-semibold text-white tabular-nums">
                {formatShortDuration(visibleSeconds)}
              </span>
            </div>
            <div>
              <p className="font-mono-label inline-flex items-center gap-1.5 text-[10px] text-[var(--accent-orange)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-orange)]" />
                Live Page Visibility Demo
              </p>
              <p className="mt-1 text-lg font-bold tracking-[-0.02em] sm:text-xl">
                {lastAwaySeconds !== null
                  ? `Welcome back — we paused ${lastAwaySeconds}s away.`
                  : 'Open tab ≠ active studying.'}
              </p>
              <p className="mt-0.5 text-xs text-white/70">
                {tabSwitches > 0
                  ? `${tabSwitches} tab switch${tabSwitches === 1 ? '' : 'es'} detected automatically right here on the cover.`
                  : 'Try switching to another browser tab for a few seconds and come back.'}
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-orange)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-105">
            See Activity Tracking
            <ArrowUpRight size={14} strokeWidth={2.5} />
          </span>
        </Link>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {secondRow.map((tile) => (
            <TileCard
              key={tile.id}
              tile={tile}
              isActive={activeTile === tile.id}
              onEnter={() => setActiveTile(tile.id)}
              onLeave={() => setActiveTile(null)}
            />
          ))}
        </div>
      </div>

      {/* Live caption rail */}
      <div className="mt-4 flex min-h-[28px] items-center justify-between gap-3 border-t border-[var(--border-color)] pt-3">
        <p className="text-xs text-[var(--text-primary)]/75">
          {currentInfo ? (
            <>
              <span className="font-mono mr-2 font-semibold text-[var(--primary-purple)]">
                {currentInfo.index}/08
              </span>
              <span className="font-semibold text-[var(--text-primary)]">{currentInfo.title}:</span>{' '}
              {currentInfo.caption}
            </>
          ) : (
            <span className="font-hand text-lg leading-none text-[var(--primary-purple)]">
              Every block maps to a real StudyMate module — click any tile to step inside.
            </span>
          )}
        </p>
        <span className="font-mono-label hidden shrink-0 text-[10px] text-[var(--text-secondary)] sm:inline">
          Presence: {formatShortDuration(visibleSeconds)}
        </span>
      </div>
    </div>
  );
}

function TileCard({ tile, isActive, onEnter, onLeave }) {
  return (
    <Link
      to={tile.to}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[18px] border border-[var(--border-color)] p-4 transition-all duration-300 ease-[var(--ease-spring)] hover:-translate-y-1 hover:border-[var(--primary-purple)] ${tile.bg} ${
        isActive ? 'ring-2 ring-[var(--primary-purple)]/25' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold text-[var(--text-primary)]/50">
          {tile.index}
        </span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)] opacity-70 transition-all duration-300 ease-[var(--ease-spring)] group-hover:rotate-12 group-hover:bg-[var(--primary-purple)] group-hover:text-white group-hover:opacity-100">
          <ArrowUpRight size={12} strokeWidth={2.4} />
        </span>
      </div>

      <div className="my-3 flex items-center justify-center transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-105">
        {tile.renderShape()}
      </div>

      <div>
        <p className="text-sm font-bold tracking-[-0.01em] text-[var(--text-primary)]">
          {tile.title}
        </p>
        <p className="font-mono-label mt-0.5 text-[9px] text-[var(--text-primary)]/55">
          {tile.meta}
        </p>
      </div>
    </Link>
  );
}
