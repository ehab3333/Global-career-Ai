-- Mirrors Supabase migration 20261203173942_add_guest_search_rate_limits.
create table if not exists private.guest_search_rate_limits (
  key_hash text primary key,
  minute_window timestamptz not null,
  minute_count integer not null default 0,
  hour_window timestamptz not null,
  hour_count integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint guest_search_rate_limits_key_hash_format check (key_hash ~ '^[0-9a-f]{64}$'),
  constraint guest_search_rate_limits_minute_count_nonnegative check (minute_count >= 0),
  constraint guest_search_rate_limits_hour_count_nonnegative check (hour_count >= 0)
);

alter table private.guest_search_rate_limits enable row level security;
revoke all on table private.guest_search_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_guest_search_rate_limit(
  p_key_hash text,
  p_per_minute integer default 4,
  p_per_hour integer default 60
)
returns table (
  allowed boolean,
  remaining_minute integer,
  remaining_hour integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_minute timestamptz := date_trunc('minute', v_now);
  v_hour timestamptz := date_trunc('hour', v_now);
  v_minute_count integer;
  v_hour_count integer;
  v_retry integer := 0;
begin
  if p_key_hash is null or p_key_hash !~ '^[0-9a-f]{64}$'
     or p_per_minute < 1 or p_per_minute > 100
     or p_per_hour < 1 or p_per_hour > 1000 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into private.guest_search_rate_limits as current_limit
    (key_hash, minute_window, minute_count, hour_window, hour_count, updated_at)
  values
    (p_key_hash, v_minute, 1, v_hour, 1, v_now)
  on conflict (key_hash) do update set
    minute_count = case when current_limit.minute_window < v_minute then 1 else current_limit.minute_count + 1 end,
    minute_window = case when current_limit.minute_window < v_minute then v_minute else current_limit.minute_window end,
    hour_count = case when current_limit.hour_window < v_hour then 1 else current_limit.hour_count + 1 end,
    hour_window = case when current_limit.hour_window < v_hour then v_hour else current_limit.hour_window end,
    updated_at = v_now
  returning minute_count, hour_count into v_minute_count, v_hour_count;

  if v_minute_count > p_per_minute then
    v_retry := greatest(1, ceil(extract(epoch from (v_minute + interval '1 minute' - v_now)))::integer);
  elsif v_hour_count > p_per_hour then
    v_retry := greatest(1, ceil(extract(epoch from (v_hour + interval '1 hour' - v_now)))::integer);
  end if;

  if random() < 0.01 then
    delete from private.guest_search_rate_limits where updated_at < v_now - interval '48 hours';
  end if;

  return query select
    (v_minute_count <= p_per_minute and v_hour_count <= p_per_hour),
    greatest(0, p_per_minute - v_minute_count),
    greatest(0, p_per_hour - v_hour_count),
    v_retry;
end;
$$;

revoke all on function public.consume_guest_search_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_guest_search_rate_limit(text, integer, integer) to service_role;
