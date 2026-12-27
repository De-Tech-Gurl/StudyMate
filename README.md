# StudyMate

StudyMate is a React study-planning prototype for managing learning resources, reading progress, recurring study schedules, reminders, and study activity. Signed-in users' data is cached in account-specific IndexedDB databases and synchronized to their private Supabase account when online.

## Run locally

```sh
npm install
# Terminal 1
npm run worker:dev
# Terminal 2
npm run dev
```

Use `npm run lint`, `npm run test`, and `npm run build` to check the project.

## Supabase accounts and data sync

Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. In the Supabase dashboard, run [`supabase/migrations/0001_studymate_user_data.sql`](./supabase/migrations/0001_studymate_user_data.sql) in the SQL Editor. It creates the user-owned records table, row-level security policies, and private file bucket used by the app. Do not put a Supabase service-role key in the frontend.

Set the Supabase Auth Site URL to `http://localhost:5173` and add `http://localhost:5173/auth` to the allowed redirect URLs for local development. Use the deployed app's origin and auth callback URL when deploying.

IndexedDB remains the local cache and keeps queued changes while offline; the app syncs them when connectivity returns. Signing out does not delete the account's local database or pending sync queue. On the next sign-in to that account, queued changes are sent before cloud records are restored. On the first sign-in in a browser with existing anonymous StudyMate data, the app asks whether to import it into the account or start fresh. Starting fresh does not delete that anonymous browser data. Uploaded files use the private Supabase Storage bucket. Records and files are isolated by account.

## Global book API (Cloudflare Workers)

Book search and preview metadata are served through a narrow Cloudflare Worker proxy. It only forwards fixed Open Library endpoints, validates search and preview inputs, and enables Cloudflare edge caching for successful public responses. The browser no longer contacts Open Library directly for these operations.

For local development, start the Worker and Vite in separate terminals:

```sh
npm run worker:dev
npm run dev
```

Deploy the Worker after authenticating Wrangler with your Cloudflare account:

```sh
npm run worker:deploy
```

Set `VITE_BOOK_API_BASE_URL` to the deployed Worker origin (for example, `https://studymate-books-api.<your-account>.workers.dev`) in the frontend build environment, then rebuild and deploy the frontend. The preview reader and any downloads remain subject to Internet Archive availability, lending, and rights rules.

## Scheduling and reminders

Schedules can recur daily or on selected weekdays, and appear in agenda and weekly calendar views. StudyMate checks for reminders while the app is open; reminders are not delivered while the browser is closed. Optional browser notifications require browser permission.

Reminder preferences are saved in this browser. Advance notice is configured per schedule, while due-session, unfinished-target, and overdue-resource reminders can be toggled in Settings. To check these preferences, log reading from a schedule link so the progress is associated with that scheduled session.

## Phase 7: automatic activity tracking

Application presence is counted only while the StudyMate tab is visible. Active study time is counted only in a study session explicitly started from the Reading Tracker, while the page is visible and before the configurable inactivity threshold (five minutes by default). Hiding the tab or reaching that threshold pauses the study session; the first interaction resumes an automatic pause, while manual pauses require an explicit resume. Signed-in activity history syncs with the account; activity preferences are saved per account in this browser. After an interruption, open sessions are recovered at their last saved time, so offline time is not added. These signals estimate engagement and do not prove attention or comprehension.

## Online book previews

Open Library imports retain ISBNs so StudyMate can look up an authorized Internet Archive reading preview on the resource detail page. When available, the reader can be opened in StudyMate; the source page provides any downloads it permits. Some books require sign-in or borrowing, and some editions have no online reader or download.

## Resource-based lookup suggestions

The Reading Tracker's concept and dictionary suggestions are drawn from each resource's title, subject, description, and saved reading-log notes. An active study session takes priority; otherwise, a resource explicitly selected in the tracker (or passed in the tracker URL) is used. Suggestions contain up to five distinct terms. With no focused resource, they are sampled across the library, with at most one term per resource and each source title shown. Use Shuffle to pick another set. Attached file contents are not analyzed.

## Phase 8: analytics and tasks

Academic tasks support create, edit, complete/reopen, delete, due dates, categories, priorities, and status/priority filters. The dashboard surfaces the nearest open deadlines. Analytics compares active study intervals with visible app presence for today, this week, and this month; shows a 7-day comparison chart; and summarizes pages/chapters read, session lengths, task completion, and average library progress. Signed-in records are cached in this browser's IndexedDB and synchronized to Supabase; anonymous records remain local.

## JSONPlaceholder API demonstration

The Tasks page fetches and displays five sample todos from JSONPlaceholder with loading, error, and retry states. These are read-only mock records, separate from StudyMate's IndexedDB tasks; JSONPlaceholder does not persist writes.

## Phase 9: testing and demonstration

The Phase 9 acceptance report and demo run-through are in [`docs/phase-9-acceptance-report.md`](./docs/phase-9-acceptance-report.md). The report separates automated/local checks from live account checks that still need a real Supabase sign-in. Run the local checks above before a demonstration.
