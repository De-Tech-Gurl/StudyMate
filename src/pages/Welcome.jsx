import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import ArchCard from '../components/ui/ArchCard.jsx';
import FolderCard from '../components/ui/FolderCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import StudyMateLogo from '../components/ui/StudyMateLogo.jsx';
import StudyDeskMatrix from '../components/welcome/StudyDeskMatrix.jsx';
import { useAuth } from '../hooks/useAuth.js';

const rotatingPhrases = [
  'reading goals',
  'study schedule',
  'course library',
  'active focus',
];

const distractionPills = [
  { text: 'Where did I stop reading?', style: 'animate-sm-float' },
  { text: 'Open tab ≠ studying', style: 'animate-sm-float-alt' },
  { text: 'Exam is in 3 days', style: 'animate-sm-float' },
  { text: 'Missed yesterday’s chapter', style: 'animate-sm-float-alt' },
  { text: 'Too many PDF tabs open', style: 'animate-sm-float' },
];

const folderShowcase = [
  {
    tab: '01 · LIBRARY',
    tone: 'lavender',
    title: 'Your books, notes & slides',
    text: 'Keep your books, class notes, and study files organized together in one private library.',
    points: ['PDF, DOCX, PPTX & notes', 'Searchable shelf & detail view'],
  },
  {
    tab: '02 · TRACKER',
    tone: 'purple',
    title: 'Every page accounted for',
    text: 'Pick up where you left off with page or chapter progress, reading notes, and session history.',
    points: ['Resume from exact page', 'Session reading summaries'],
  },
  {
    tab: '03 · SCHEDULE',
    tone: 'orange',
    title: 'Plans that fit real weeks',
    text: 'Build a realistic weekly plan with recurring sessions, study targets, and gentle reminders.',
    points: ['Daily & weekday routines', 'Calendar & agenda views'],
  },
  {
    tab: '04 · ACTIVITY',
    tone: 'pale',
    title: 'Honest study-time totals',
    text: 'Understand the difference between time in StudyMate and time spent in an active study session.',
    points: ['Daily and weekly totals', 'Recover sessions after interruptions'],
  },
];

export default function Welcome() {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % rotatingPhrases.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      {/* Floating pill navigation bar */}
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border border-[var(--border-color)] bg-white/85 px-3 py-2 pl-4 shadow-[0_10px_30px_-22px_rgba(47,41,57,0.35)] backdrop-blur-md">
          <Link to="/" className="shrink-0">
            <StudyMateLogo size={30} />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--text-primary)]/80 md:flex">
            <a href="#desk" className="transition-colors hover:text-[var(--primary-purple)]">
              Study Desk
            </a>
            <a href="#why" className="transition-colors hover:text-[var(--primary-purple)]">
              Why StudyMate
            </a>
            <a href="#modules" className="transition-colors hover:text-[var(--primary-purple)]">
              Modules
            </a>
          </nav>

          {authLoading ? (
            <span role="status" className="px-2 text-[10px] text-[var(--text-secondary)] sm:px-3 sm:text-xs">
              Loading…
            </span>
          ) : user ? (
            <>
              <Link
                to="/dashboard"
                aria-label="Enter workspace"
                className="rounded-full bg-[var(--text-primary)] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[var(--primary-purple)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-purple)] sm:hidden"
              >
                Open
              </Link>
              <span className="hidden sm:block">
                <SplitPillButton
                  label="Enter Workspace"
                  to="/dashboard"
                  size="sm"
                  variant="ink"
                />
              </span>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/auth"
                className="rounded-full px-2.5 py-2 text-[11px] font-semibold text-[var(--text-primary)]/75 transition hover:bg-[var(--pale-lavender)] hover:text-[var(--primary-purple)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-purple)] sm:px-3 sm:text-xs"
              >
                Sign in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="rounded-full bg-[var(--text-primary)] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[var(--primary-purple)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-purple)] sm:hidden"
              >
                Sign up
              </Link>
              <span className="hidden sm:block">
                <SplitPillButton
                  label="Create account"
                  to="/auth?mode=signup"
                  size="sm"
                  variant="ink"
                />
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Hero section */}
      <section id="desk" className="bg-grid-paper-subtle border-b border-[var(--border-color)]">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="mb-10 grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.04em] text-[var(--text-primary)] sm:text-6xl">
                One quiet place for your
                <span className="mt-1 block h-[1.15em] overflow-hidden text-[var(--primary-purple)]">
                  <span
                    key={rotatingPhrases[phraseIndex]}
                    className="animate-sm-word-in inline-block"
                  >
                    {rotatingPhrases[phraseIndex]}
                  </span>
                </span>
              </h1>
            </div>

            <div className="space-y-4 lg:col-span-4 lg:pb-1">
              <p className="text-sm leading-relaxed text-[var(--text-primary)]/70 sm:text-[15px]">
                Organize coursework, track every page you read, plan realistic study blocks, and understand your focus in one private workspace. Your account keeps your data available across devices.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <SplitPillButton
                  label={user ? 'Open dashboard' : 'Create your account'}
                  to={user ? '/dashboard' : '/auth?mode=signup'}
                  size="md"
                  variant="purple"
                  pulse
                />
                <a
                  href="#modules"
                  className="rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]/75 transition hover:bg-white hover:text-[var(--primary-purple)]"
                >
                  Explore features
                </a>
              </div>
            </div>
          </div>

          <StudyDeskMatrix />
        </div>
      </section>

      {/* Parenthetical distraction strip inspired by Loopsii */}
      <section id="why" className="border-b border-[var(--border-color)] bg-[var(--text-primary)] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <MonoBadge tone="orange" dot>
                The Problem
              </MonoBadge>
              <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                Too many tabs pulling you away
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/70">
                Students juggle PDFs, sticky notes, reminders, and open timers — then wonder how much real studying actually happened.
              </p>
            </div>

            <div className="relative flex items-center justify-center gap-2 py-4 lg:col-span-8">
              <span aria-hidden="true" className="hidden text-8xl font-extralight text-white/25 select-none sm:inline">
                (
              </span>
              <div className="flex max-w-xl flex-wrap items-center justify-center gap-2.5">
                {distractionPills.map((pill) => (
                  <span
                    key={pill.text}
                    className={`rounded-full border border-white/15 bg-white px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-sm sm:text-sm ${pill.style}`}
                  >
                    {pill.text}
                  </span>
                ))}
              </div>
              <span aria-hidden="true" className="hidden text-8xl font-extralight text-white/25 select-none sm:inline">
                )
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Folder-tab modules overview */}
      <section id="modules" className="bg-grid-paper border-b border-[var(--border-color)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">
                what&apos;s inside
              </p>
              <h2 className="mt-1 text-3xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
                Built around real student workflows
              </h2>
            </div>
            <MonoBadge tone="outline">Private account · Offline-friendly</MonoBadge>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {folderShowcase.map((item) => (
              <FolderCard key={item.tab} tabLabel={item.tab} tabTone={item.tone}>
                <div className="flex h-full flex-col">
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]/70">
                    {item.text}
                  </p>
                  <ul className="mt-4 divide-y divide-[var(--border-color)] border-t border-[var(--border-color)] text-xs text-[var(--text-primary)]/80">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-center gap-2 py-2">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 bg-[var(--text-primary)]"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={user ? '/dashboard' : '/auth?mode=signup'}
                    className="font-mono-label mt-4 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                  >
                    {user ? 'Open dashboard' : 'Create account to explore'}
                    <ArrowUpRight size={12} />
                  </Link>
                </div>
              </FolderCard>
            ))}
          </div>
        </div>
      </section>

      {/* Architectural closing CTA */}
      <footer className="bg-[var(--background)] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-4xl">
          <ArchCard hairlines dotColor="var(--primary-purple)" className="px-6 py-12 text-center sm:px-12 sm:py-16">
            <MonoBadge tone="lavender" dot>
              Your private study workspace
            </MonoBadge>
            <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              Start your study loop here
            </h2>
            <p className="font-hand mt-2 text-2xl font-medium text-[var(--primary-purple)] sm:text-3xl">
              Keep your study life organized, wherever you sign in
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <SplitPillButton
                label={user ? 'Open dashboard' : 'Create your account'}
                to={user ? '/dashboard' : '/auth?mode=signup'}
                size="lg"
                variant="purple"
                pulse
              />
              {!user && (
                <SplitPillButton label="Sign in" to="/auth" size="lg" variant="soft" />
              )}
            </div>
            <p className="mt-8 text-xs text-[var(--text-secondary)]">
              Your study data is private to your account and syncs when you&apos;re online.
            </p>
          </ArchCard>
        </div>
      </footer>
    </div>
  );
}
