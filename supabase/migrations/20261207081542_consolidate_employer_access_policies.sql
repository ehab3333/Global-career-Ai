-- Consolidate permissive policies by table/action and restrict application writes
-- to the two fields used by the employer/candidate status workflow.
DROP POLICY IF EXISTS employer_job_applications_candidate_select ON public.employer_job_applications;
DROP POLICY IF EXISTS employer_job_applications_employer_select ON public.employer_job_applications;
CREATE POLICY employer_job_applications_select_scoped
ON public.employer_job_applications
FOR SELECT TO authenticated
USING (
  candidate_user_id=(SELECT auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.employer_jobs j
    JOIN public.employer_members m ON m.organization_id=j.organization_id
    WHERE j.id=employer_job_applications.employer_job_id
      AND m.user_id=(SELECT auth.uid())
      AND m.member_status='active'
      AND m.member_role IN ('owner','admin','recruiter')
  )
);

DROP POLICY IF EXISTS employer_job_applications_candidate_withdraw ON public.employer_job_applications;
DROP POLICY IF EXISTS employer_job_applications_employer_update ON public.employer_job_applications;
CREATE POLICY employer_job_applications_update_scoped
ON public.employer_job_applications
FOR UPDATE TO authenticated
USING (
  (
    candidate_user_id=(SELECT auth.uid())
    AND status=ANY(ARRAY['submitted','reviewing','shortlisted','interview']::text[])
  )
  OR EXISTS (
    SELECT 1 FROM public.employer_jobs j
    JOIN public.employer_members m ON m.organization_id=j.organization_id
    WHERE j.id=employer_job_applications.employer_job_id
      AND m.user_id=(SELECT auth.uid())
      AND m.member_status='active'
      AND m.member_role IN ('owner','admin','recruiter')
  )
)
WITH CHECK (
  (candidate_user_id=(SELECT auth.uid()) AND status='withdrawn')
  OR EXISTS (
    SELECT 1 FROM public.employer_jobs j
    JOIN public.employer_members m ON m.organization_id=j.organization_id
    WHERE j.id=employer_job_applications.employer_job_id
      AND m.user_id=(SELECT auth.uid())
      AND m.member_status='active'
      AND m.member_role IN ('owner','admin','recruiter')
  )
);

REVOKE UPDATE ON TABLE public.employer_job_applications FROM authenticated;
GRANT UPDATE (status,updated_at) ON TABLE public.employer_job_applications TO authenticated;

DROP POLICY IF EXISTS employer_jobs_public_published_select ON public.employer_jobs;
DROP POLICY IF EXISTS employer_jobs_select_member ON public.employer_jobs;
CREATE POLICY employer_jobs_select_public_or_member
ON public.employer_jobs
FOR SELECT TO anon,authenticated
USING (
  (
    status='published'
    AND EXISTS (
      SELECT 1 FROM public.employer_organizations o
      WHERE o.id=employer_jobs.organization_id AND o.verification_status='verified'
    )
  )
  OR (
    (SELECT auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.employer_members m
      WHERE m.organization_id=employer_jobs.organization_id
        AND m.user_id=(SELECT auth.uid())
        AND m.member_status='active'
    )
  )
);
