# StudyMate

StudyMate is a React study-planning prototype for managing learning resources, reading progress, recurring study schedules, reminders, and study activity. Resources, reading logs, schedules, notifications, application sessions, study sessions, and activity events are stored locally in IndexedDB.

## Run locally

```sh
npm install
# Terminal 1
npm run worker:dev
# Terminal 2
npm run dev
```

Use `npm run lint`, `npm run test`, and `npm run build` to check the project.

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

Application presence is counted only while the StudyMate tab is visible. Active study time is counted only in a study session explicitly started from the Reading Tracker, while the page is visible and before the configurable inactivity threshold (five minutes by default). Hiding the tab or reaching that threshold pauses the study session; the first interaction resumes an automatic pause, while manual pauses require an explicit resume. Activity preferences and history stay on this device. After an interruption, open sessions are recovered at their last saved time, so offline time is not added. These signals estimate engagement and do not prove attention or comprehension.

## Online book previews

Open Library imports retain ISBNs so StudyMate can look up an authorized Internet Archive reading preview on the resource detail page. When available, the reader can be opened in StudyMate; the source page provides any downloads it permits. Some books require sign-in or borrowing, and some editions have no online reader or download.

## Resource-based lookup suggestions

The Reading Tracker's concept and dictionary suggestions are drawn from each resource's title, subject, description, and saved reading-log notes. An active study session takes priority; otherwise, a resource explicitly selected in the tracker (or passed in the tracker URL) is used. Suggestions contain up to five distinct terms. With no focused resource, they are sampled across the library, with at most one term per resource and each source title shown. Use Shuffle to pick another set. Attached file contents are not analyzed.

## Phase 8: analytics and tasks

Academic tasks support local create, edit, complete/reopen, delete, due dates, categories, priorities, and status/priority filters. The dashboard surfaces the nearest open deadlines. Analytics compares active study intervals with visible app presence for today, this week, and this month; shows a 7-day comparison chart; and summarizes pages/chapters read, session lengths, task completion, and average library progress. Records remain in this browser's IndexedDB.

## JSONPlaceholder API demonstration

The Tasks page fetches and displays five sample todos from JSONPlaceholder with loading, error, and retry states. These are read-only mock records, separate from StudyMate's IndexedDB tasks; JSONPlaceholder does not persist writes.

## Remaining proposal work

The proposal's Phase 9 is end-to-end acceptance/edge-case testing, responsive UI checks, and presentation/report preparation. Run the local checks above before that review.
