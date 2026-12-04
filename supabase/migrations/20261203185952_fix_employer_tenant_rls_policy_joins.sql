
drop policy if exists employer_org_select_member on public.employer_organizations;
create policy employer_org_select_member
on public.employer_organizations
for select to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_organizations.id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);

drop policy if exists employer_org_update_owner_admin on public.employer_organizations;
create policy employer_org_update_owner_admin
on public.employer_organizations
for update to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_organizations.id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
      and m.member_role in ('owner','admin')
  )
)
with check (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_organizations.id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
      and m.member_role in ('owner','admin')
  )
);

drop policy if exists employer_jobs_select_member on public.employer_jobs;
create policy employer_jobs_select_member
on public.employer_jobs
for select to authenticated
using (
  exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);

drop policy if exists candidate_requests_employer_select on public.candidate_contact_requests;
create policy candidate_requests_employer_select
on public.candidate_contact_requests
for select to authenticated
using (
  exists (
    select 1 from public.employer_members m
    where m.organization_id = candidate_contact_requests.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);

