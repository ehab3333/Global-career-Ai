-- Realign candidate/employer access around free discovery and paid disclosure.
-- Applied to production as migration version 20261207081022.

CREATE OR REPLACE FUNCTION private.has_active_candidate_entitlement(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions s
    WHERE s.user_id=p_user_id AND s.status IN ('active','trialing')
      AND s.current_period_end IS NOT NULL AND s.current_period_end>pg_catalog.now()
  );
$function$;
REVOKE ALL ON FUNCTION private.has_active_candidate_entitlement(uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION private.can_request_candidate_contact(p_organization_id uuid,p_candidate_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT p_candidate_user_id IS NOT NULL
    AND p_candidate_user_id<>(SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.employer_members m
      JOIN public.employer_organizations o ON o.id=m.organization_id
      WHERE m.organization_id=p_organization_id AND m.user_id=(SELECT auth.uid())
        AND m.member_status='active' AND m.member_role IN ('owner','admin','recruiter')
        AND o.verification_status='verified'
    )
    AND EXISTS (
      SELECT 1 FROM public.candidate_visibility_settings v
      JOIN public.career_profiles cp ON cp.user_id=v.user_id
      WHERE v.user_id=p_candidate_user_id AND v.searchable_by_verified_employers IS TRUE
        AND cp.data_confirmed_at IS NOT NULL
    );
$function$;

CREATE OR REPLACE FUNCTION public.search_employer_candidates(
  p_organization_id uuid,p_keyword text DEFAULT NULL,p_country text DEFAULT NULL,
  p_industry text DEFAULT NULL,p_min_experience numeric DEFAULT NULL,
  p_page integer DEFAULT 1,p_page_size integer DEFAULT 20
)
RETURNS TABLE(candidate_ref uuid,headline text,summary text,skills text[],country text,
  industry text,specialty text,target_role text,experience_years numeric,match_score integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid(); v_keyword text:=lower(btrim(coalesce(p_keyword,'')));
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  IF p_organization_id IS NULL THEN RAISE EXCEPTION 'Select a company first' USING errcode='22023'; END IF;
  IF length(v_keyword)<2 THEN RAISE EXCEPTION 'Enter at least two characters to search candidates' USING errcode='22023'; END IF;
  IF length(v_keyword)>120 THEN RAISE EXCEPTION 'Search keyword is too long' USING errcode='22023'; END IF;
  IF p_min_experience IS NOT NULL AND (p_min_experience<0 OR p_min_experience>60) THEN RAISE EXCEPTION 'Experience filter must be between 0 and 60' USING errcode='22023'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.employer_members m
    JOIN public.employer_organizations o ON o.id=m.organization_id
    WHERE m.organization_id=p_organization_id AND m.user_id=v_user AND m.member_status='active'
      AND m.member_role IN ('owner','admin','recruiter') AND o.verification_status='verified'
  ) THEN RAISE EXCEPTION 'Verified employer membership required' USING errcode='42501'; END IF;
  RETURN QUERY
  WITH eligible AS (
    SELECT cp.user_id,
      coalesce(nullif(cp.headline,''),nullif(p.target_role,''),'Professional') AS h,
      left(coalesce(cp.summary,''),280) AS s,
      coalesce(cp.skills[1:5],ARRAY[]::text[]) AS sk,
      nullif(p.country,'') AS ctry,nullif(p.industry,'') AS ind,
      nullif(p.specialty,'') AS spec,nullif(p.target_role,'') AS role,
      p.experience_years AS yrs,
      lower(concat_ws(' ',cp.headline,cp.summary,array_to_string(cp.skills,' '),
        cp.experience::text,cp.education::text,p.industry,p.specialty,p.target_role)) AS haystack
    FROM public.career_profiles cp
    JOIN public.candidate_visibility_settings v ON v.user_id=cp.user_id AND v.searchable_by_verified_employers=true
    JOIN public.profiles p ON p.id=cp.user_id
    WHERE cp.data_confirmed_at IS NOT NULL AND cp.user_id<>v_user
      AND (coalesce(p_country,'')='' OR lower(coalesce(p.country,'')) LIKE '%'||lower(btrim(p_country))||'%')
      AND (coalesce(p_industry,'')='' OR lower(coalesce(p.industry,'')) LIKE '%'||lower(btrim(p_industry))||'%')
      AND (p_min_experience IS NULL OR coalesce(p.experience_years,0)>=p_min_experience)
  )
  SELECT e.user_id,e.h,e.s,e.sk,e.ctry,e.ind,e.spec,e.role,e.yrs,
    ((CASE WHEN lower(e.h)=v_keyword THEN 100 ELSE 0 END)
    +(CASE WHEN lower(e.h) LIKE '%'||v_keyword||'%' THEN 55 ELSE 0 END)
    +(CASE WHEN lower(e.role) LIKE '%'||v_keyword||'%' THEN 45 ELSE 0 END)
    +(CASE WHEN lower(e.spec) LIKE '%'||v_keyword||'%' THEN 35 ELSE 0 END)
    +(CASE WHEN lower(e.ind) LIKE '%'||v_keyword||'%' THEN 25 ELSE 0 END)
    +(CASE WHEN lower(array_to_string(e.sk,' ')) LIKE '%'||v_keyword||'%' THEN 40 ELSE 0 END)
    +(CASE WHEN e.haystack LIKE '%'||v_keyword||'%' THEN 15 ELSE 0 END))::integer
  FROM eligible e WHERE e.haystack LIKE '%'||v_keyword||'%'
  ORDER BY 10 DESC,e.yrs DESC NULLS LAST
  LIMIT greatest(1,least(coalesce(p_page_size,20),50))
  OFFSET (greatest(1,coalesce(p_page,1))-1)*greatest(1,least(coalesce(p_page_size,20),50));
END;
$function$;
GRANT EXECUTE ON FUNCTION public.search_employer_candidates(uuid,text,text,text,numeric,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_employer_job_for_review(p_job_id uuid,p_actor_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_job public.employer_jobs%rowtype;
BEGIN
  IF (SELECT auth.jwt()->>'role') IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service role required' USING errcode='42501'; END IF;
  IF p_job_id IS NULL OR p_actor_user_id IS NULL THEN RAISE EXCEPTION 'Job and actor are required' USING errcode='22023'; END IF;
  SELECT * INTO v_job FROM public.employer_jobs WHERE id=p_job_id FOR UPDATE;
  IF NOT FOUND OR v_job.status<>'draft' OR v_job.created_by<>p_actor_user_id THEN RAISE EXCEPTION 'Draft job not found or not owned by this user' USING errcode='42501'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.employer_members m WHERE m.organization_id=v_job.organization_id
      AND m.user_id=p_actor_user_id AND m.member_status='active' AND m.member_role IN ('owner','admin')
  ) THEN RAISE EXCEPTION 'Active employer owner/admin membership required' USING errcode='42501'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.employer_organizations o WHERE o.id=v_job.organization_id AND o.verification_status='verified'
  ) THEN RAISE EXCEPTION 'Verified employer organization required' USING errcode='42501'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.employer_terms_acceptances t WHERE t.organization_id=v_job.organization_id
      AND t.user_id=p_actor_user_id AND t.terms_version='2026-12-03-v1'
  ) THEN RAISE EXCEPTION 'Current employer declaration acceptance required' USING errcode='42501'; END IF;
  UPDATE public.employer_jobs SET status='pending_review',updated_at=pg_catalog.now() WHERE id=p_job_id;
  RETURN pg_catalog.jsonb_build_object('ok',true,'status','pending_review');
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_candidate_contact_invitations()
RETURNS TABLE(request_id uuid,status text,created_at timestamptz,expires_at timestamptz,
  company_name text,job_title text,invitation_message text,can_accept boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  RETURN QUERY SELECT r.id,r.status,r.created_at,r.expires_at,
    coalesce(nullif(o.display_name,''),o.legal_name),j.title,
    CASE WHEN private.has_active_candidate_entitlement(v_user) THEN r.message ELSE NULL END,
    private.has_active_candidate_entitlement(v_user)
  FROM public.candidate_contact_requests r
  JOIN public.employer_organizations o ON o.id=r.organization_id
  LEFT JOIN public.employer_jobs j ON j.id=r.employer_job_id
  WHERE r.candidate_user_id=v_user ORDER BY r.created_at DESC LIMIT 50;
END;
$function$;

CREATE OR REPLACE FUNCTION public.respond_candidate_contact_request(p_request_id uuid,p_decision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid(); v_request public.candidate_contact_requests%rowtype;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  IF p_decision NOT IN ('accepted','rejected') THEN RAISE EXCEPTION 'Invalid invitation decision' USING errcode='22023'; END IF;
  SELECT * INTO v_request FROM public.candidate_contact_requests
  WHERE id=p_request_id AND candidate_user_id=v_user AND status='pending'
    AND (expires_at IS NULL OR expires_at>pg_catalog.now()) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invitation is no longer available' USING errcode='P0002'; END IF;
  IF p_decision='accepted' AND NOT private.has_active_candidate_entitlement(v_user) THEN
    RAISE EXCEPTION 'Candidate subscription required to accept and open employer contact' USING errcode='42501';
  END IF;
  UPDATE public.candidate_contact_requests SET status=p_decision,updated_at=pg_catalog.now() WHERE id=v_request.id;
  IF p_decision='accepted' THEN
    INSERT INTO public.candidate_consents(request_id,candidate_user_id,approved_fields,consented_at,revoked_at)
    VALUES(v_request.id,v_user,v_request.requested_fields,pg_catalog.now(),NULL)
    ON CONFLICT(request_id) DO UPDATE SET approved_fields=EXCLUDED.approved_fields,
      consented_at=EXCLUDED.consented_at,revoked_at=NULL;
  END IF;
  RETURN pg_catalog.jsonb_build_object('success',true,'status',p_decision);
END;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_candidate_contact_consent(p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  UPDATE public.candidate_consents SET revoked_at=pg_catalog.now()
  WHERE request_id=p_request_id AND candidate_user_id=v_user AND revoked_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active consent not found' USING errcode='P0002'; END IF;
  UPDATE public.candidate_contact_requests SET status='withdrawn',updated_at=pg_catalog.now()
  WHERE id=p_request_id AND candidate_user_id=v_user AND status='accepted';
  RETURN pg_catalog.jsonb_build_object('success',true,'status','withdrawn');
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_employer_application_preview(p_application_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid(); v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  SELECT CASE WHEN a.profile_shared AND a.profile_snapshot IS NOT NULL THEN
    pg_catalog.jsonb_build_object(
      'headline',a.profile_snapshot->>'headline',
      'summary',left(coalesce(a.profile_snapshot->>'summary',''),240),
      'skills',coalesce((SELECT pg_catalog.jsonb_agg(x.value) FROM (
        SELECT value FROM pg_catalog.jsonb_array_elements_text(coalesce(a.profile_snapshot->'skills','[]'::jsonb))
        WITH ORDINALITY AS z(value,ord) WHERE ord<=5
      ) x),'[]'::jsonb)
    ) ELSE NULL END
  INTO v_result
  FROM public.employer_job_applications a
  JOIN public.employer_jobs j ON j.id=a.employer_job_id
  JOIN public.employer_members m ON m.organization_id=j.organization_id
  JOIN public.employer_organizations o ON o.id=j.organization_id
  WHERE a.id=p_application_id AND m.user_id=v_user AND m.member_status='active'
    AND m.member_role IN ('owner','admin','recruiter') AND o.verification_status='verified';
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found for this verified employer' USING errcode='42501'; END IF;
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_employer_application_full_profile(p_application_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid(); v_org uuid; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  SELECT j.organization_id,a.profile_snapshot INTO v_org,v_result
  FROM public.employer_job_applications a
  JOIN public.employer_jobs j ON j.id=a.employer_job_id
  JOIN public.employer_members m ON m.organization_id=j.organization_id
  JOIN public.employer_organizations o ON o.id=j.organization_id
  WHERE a.id=p_application_id AND m.user_id=v_user AND m.member_status='active'
    AND m.member_role IN ('owner','admin','recruiter') AND o.verification_status='verified'
    AND a.profile_shared IS TRUE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Shared application profile not found' USING errcode='42501'; END IF;
  IF NOT private.has_active_employer_entitlement(v_org) THEN RAISE EXCEPTION 'Employer subscription required to open full CV' USING errcode='42501'; END IF;
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_employer_candidate_contact_details(p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_user uuid:=auth.uid(); v_request public.candidate_contact_requests%rowtype; v_fields text[]; v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required' USING errcode='42501'; END IF;
  SELECT r.* INTO v_request FROM public.candidate_contact_requests r
  JOIN public.employer_members m ON m.organization_id=r.organization_id
  JOIN public.employer_organizations o ON o.id=r.organization_id
  WHERE r.id=p_request_id AND m.user_id=v_user AND m.member_status='active'
    AND m.member_role IN ('owner','admin','recruiter') AND o.verification_status='verified' LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Candidate request not found for this verified employer' USING errcode='42501'; END IF;
  IF v_request.status<>'accepted' THEN RAISE EXCEPTION 'Candidate consent is required before disclosure' USING errcode='42501'; END IF;
  IF NOT private.has_active_employer_entitlement(v_request.organization_id) THEN
    RAISE EXCEPTION 'Employer subscription required to open candidate CV and contact details' USING errcode='42501';
  END IF;
  SELECT c.approved_fields INTO v_fields FROM public.candidate_consents c
  WHERE c.request_id=v_request.id AND c.candidate_user_id=v_request.candidate_user_id AND c.revoked_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Candidate consent is missing or has been revoked' USING errcode='42501'; END IF;
  SELECT pg_catalog.jsonb_build_object(
    'full_name',CASE WHEN 'full_name'=ANY(v_fields) THEN p.full_name ELSE NULL END,
    'email',CASE WHEN 'email'=ANY(v_fields) THEN cp.links->>'email' ELSE NULL END,
    'phone',CASE WHEN 'phone'=ANY(v_fields) THEN cp.links->>'phone' ELSE NULL END,
    'cv',CASE WHEN 'cv'=ANY(v_fields) THEN pg_catalog.jsonb_build_object(
      'headline',cp.headline,'summary',cp.summary,'skills',cp.skills,'experience',cp.experience,
      'education',cp.education,'certifications',cp.links->'certifications','languages',cp.links->'languages'
    ) ELSE NULL END,
    'profile_links',CASE WHEN 'profile_links'=ANY(v_fields) THEN pg_catalog.jsonb_build_object(
      'linkedin',cp.links->>'linkedin','portfolio',cp.links->>'portfolio',
      'github',cp.links->>'github','behance',cp.links->>'behance'
    ) ELSE NULL END
  ) INTO v_result
  FROM public.profiles p JOIN public.career_profiles cp ON cp.user_id=p.id
  WHERE p.id=v_request.candidate_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Candidate profile is unavailable' USING errcode='P0002'; END IF;
  RETURN v_result;
END;
$function$;

DROP POLICY IF EXISTS candidate_requests_candidate_update ON public.candidate_contact_requests;
CREATE POLICY candidate_requests_candidate_reject ON public.candidate_contact_requests
FOR UPDATE TO authenticated
USING (candidate_user_id=(SELECT auth.uid()) AND status='pending'
  AND (expires_at IS NULL OR expires_at>pg_catalog.now()))
WITH CHECK (candidate_user_id=(SELECT auth.uid()) AND status='rejected');

REVOKE SELECT ON TABLE public.employer_job_applications FROM authenticated;
GRANT SELECT (id,employer_job_id,candidate_user_id,status,cover_letter,profile_shared,created_at,updated_at)
ON TABLE public.employer_job_applications TO authenticated;

REVOKE ALL ON FUNCTION public.get_candidate_contact_invitations() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.respond_candidate_contact_request(uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.revoke_candidate_contact_consent(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_employer_application_preview(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_employer_application_full_profile(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_employer_candidate_contact_details(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_candidate_contact_invitations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_candidate_contact_request(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_candidate_contact_consent(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_employer_application_preview(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_employer_application_full_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_employer_candidate_contact_details(uuid) TO authenticated;
