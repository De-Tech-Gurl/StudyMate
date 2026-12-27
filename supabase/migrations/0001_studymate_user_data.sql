create table if not exists public.studymate_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection text not null check (
    collection in (
      'resources',
      'readingLogs',
      'schedules',
      'notifications',
      'appSessions',
      'studySessions',
      'activityEvents',
      'tasks'
    )
  ),
  record_id text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, record_id)
);

create index if not exists studymate_records_user_collection_updated_idx
  on public.studymate_records (user_id, collection, updated_at desc);

alter table public.studymate_records enable row level security;
revoke all on table public.studymate_records from anon;
grant select, insert, update, delete on table public.studymate_records to authenticated;

drop policy if exists "Users can read their StudyMate records"
  on public.studymate_records;
create policy "Users can read their StudyMate records"
  on public.studymate_records
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their StudyMate records"
  on public.studymate_records;
create policy "Users can create their StudyMate records"
  on public.studymate_records
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their StudyMate records"
  on public.studymate_records;
create policy "Users can update their StudyMate records"
  on public.studymate_records
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their StudyMate records"
  on public.studymate_records;
create policy "Users can delete their StudyMate records"
  on public.studymate_records
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public)
values ('studymate-files', 'studymate-files', false)
on conflict (id) do update
  set public = false;

drop policy if exists "Users can read their StudyMate files"
  on storage.objects;
create policy "Users can read their StudyMate files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'studymate-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can upload their StudyMate files"
  on storage.objects;
create policy "Users can upload their StudyMate files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'studymate-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update their StudyMate files"
  on storage.objects;
create policy "Users can update their StudyMate files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'studymate-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'studymate-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete their StudyMate files"
  on storage.objects;
create policy "Users can delete their StudyMate files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'studymate-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
