create or replace function public.is_test_account_for_edge(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, private
as $$
  select exists (
    select 1
    from private.test_accounts ta
    where ta.user_id = p_user_id
      and ta.enabled = true
  );
$$;

revoke all on function public.is_test_account_for_edge(uuid) from public, anon, authenticated;
grant execute on function public.is_test_account_for_edge(uuid) to service_role;
