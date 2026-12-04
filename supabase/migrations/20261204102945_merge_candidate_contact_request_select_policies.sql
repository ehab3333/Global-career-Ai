drop policy if exists candidate_requests_candidate_select on public.candidate_contact_requests;
drop policy if exists candidate_requests_employer_select on public.candidate_contact_requests;

create policy candidate_requests_select
on public.candidate_contact_requests
for select
to authenticated
using (
  candidate_user_id = (select auth.uid())
  or exists (
    select 1
    from public.employer_members m
    where m.organization_id = candidate_contact_requests.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);
