import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import ScrollButtons from './components/layout/ScrollButtons.jsx';
const AccountApp = lazy(() => import('./components/auth/AccountApp.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const Welcome = lazy(() => import('./pages/Welcome.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Library = lazy(() => import('./pages/Library.jsx'));
const ResourceDetails = lazy(() => import('./pages/ResourceDetails.jsx'));
const ReadingTracker = lazy(() => import('./pages/ReadingTracker.jsx'));
const StudySchedule = lazy(() => import('./pages/StudySchedule.jsx'));
const Tasks = lazy(() => import('./pages/Tasks.jsx'));
const Reminders = lazy(() => import('./pages/Reminders.jsx'));
const ActivityHistory = lazy(() => import('./pages/ActivityHistory.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));

export default function App() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div
            role="status"
            className="flex min-h-screen items-center justify-center text-sm text-[var(--text-secondary)]"
          >
            Loading StudyMate…
          </div>
        }
      >
        <>
          <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/auth" element={<Auth />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AccountApp />}>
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
              </Route>
            </Route>
          </Routes>
          <ScrollButtons />
        </>
      </Suspense>
    </AuthProvider>
  );
}
