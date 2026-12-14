-- Run as the project owner in the Supabase SQL Editor.
-- Exclude the single labelled event used to verify setup.
with names(event) as (
    values ('test_clicked'), ('test_worked'), ('test_failed'),
           ('coffee_clicked'), ('review_clicked'), ('timer_started')
)
select names.event, count(events.id) as total
from names
left join public.events on events.event = names.event
    and events.version <> 'setup-verification'
group by names.event
order by names.event;

select
    count(*) filter (where event = 'test_worked') as test_worked,
    count(*) filter (where event = 'test_failed') as test_failed,
    round(100.0 * count(*) filter (where event = 'test_worked') /
        nullif(count(*) filter (where event in ('test_worked', 'test_failed')), 0), 1)
        as reported_success_percent
from public.events
where version <> 'setup-verification';

select event, source, version, count(*) as total
from public.events
where version <> 'setup-verification'
group by event, source, version
order by event, source, version;

-- Timer starts per calendar day in Europe/London, including zero-count days.
-- Change the date range here as needed. Uses server receipt timestamps.
with days as (
    select generate_series(0, 29) as days_ago
), daily_counts as (
    select (created_at at time zone 'Europe/London')::date as day,
           count(*) as timers_started
    from public.events
    where event = 'timer_started' and version <> 'setup-verification'
      and created_at >= (((now() at time zone 'Europe/London')::date - 29)
          at time zone 'Europe/London')
    group by 1
)
select (now() at time zone 'Europe/London')::date - days.days_ago as day,
       coalesce(daily_counts.timers_started, 0) as timers_started
from days
left join daily_counts on daily_counts.day =
    (now() at time zone 'Europe/London')::date - days.days_ago
order by day desc;
