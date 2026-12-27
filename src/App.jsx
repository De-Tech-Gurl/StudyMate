import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import Welcome from './pages/Welcome.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Library from './pages/Library.jsx';
import ResourceDetails from './pages/ResourceDetails.jsx';
import ReadingTracker from './pages/ReadingTracker.jsx';
import StudySchedule from './pages/StudySchedule.jsx';
import Tasks from './pages/Tasks.jsx';
import Reminders from './pages/Reminders.jsx';
import ActivityHistory from './pages/ActivityHistory.jsx';
import Settings from './pages/Settings.jsx';

const Analytics = lazy(() => import('./pages/Analytics.jsx'));

export default function App() {
  return (
    <AppProvider>
      <Suspense fallback={<div className="p-8 text-sm text-[var(--text-secondary)]">Loading analytics…</div>}>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<ResourceDetails />} />
          <Route path="/tracker" element={<ReadingTracker />} />
          <Route path="/schedule" element={<StudySchedule />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/activity" element={<ActivityHistory />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Suspense>
    </AppProvider>
  );
}
