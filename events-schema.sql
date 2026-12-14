create table public.events (
 id bigint generated always as identity primary key,
 event text not null check (event in ('test_clicked', 'test_worked', 'test_failed', 'coffee_clicked', 'review_clicked', 'timer_started')),
 source text not null check (source in ('welcome', 'popup')),
 version text not null check (char_length(version) between 1 and 64),
 created_at timestamptz not null default now()
);
alter table public.events enable row level security;
revoke all on table public.events from public, anon, authenticated;
revoke all on sequence public.events_id_seq from public, anon, authenticated;
grant usage on schema public to anon;
grant insert (event, source, version) on public.events to anon;
grant usage on sequence public.events_id_seq to anon;
create policy "Anonymous event inserts only" on public.events
 for insert to anon with check (
 (source = 'welcome' and event in ('test_clicked', 'test_worked', 'test_failed', 'coffee_clicked'))
 or (source = 'popup' and event in ('coffee_clicked', 'review_clicked', 'timer_started'))
 );
