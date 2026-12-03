-- REVIEW DRAFT ONLY. Not an applied migration.
-- Kept outside supabase/migrations because applied migration bodies are missing.
-- Apply only after recovering/reconciling the baseline and rehearsing on a disposable DB.
-- Policy: advanced AI match is subscriber-only; valid subscription needs active/trialing
-- status and non-null future period end; save/track remains capped at five;
-- authorized test accounts retain their exemption; regular AI quota is four/day.

begin;

CREATE OR REPLACE FUNCTION public.search_jobs_ai(p_query_embedding vector, p_query_text text DEFAULT NULL::text, p_country text DEFAULT NULL::text, p_remote boolean DEFAULT NULL::boolean, p_employment_type text DEFAULT NULL::text, p_limit integer DEFAULT 20)
 RETURNS TABLE(job_id uuid, title text, company_name text, employer text, country text, city text, salary_min numeric, salary_max numeric, currency text, salary_currency text, employment_type text, description text, apply_url text, is_remote boolean, experience_level text, skills text[], similarity real)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with query_terms as (
    select case
      when p_query_text is null or pg_catalog.btrim(p_query_text) = '' then null::pg_catalog.tsquery
      else pg_catalog.websearch_to_tsquery('simple', pg_catalog.left(p_query_text, 800))
    end as tsq
  ), scored as (
    select
      j.id as job_id, j.title, j.company_name, j.employer, j.country, j.city,
      j.salary_min, j.salary_max, j.currency, j.salary_currency, j.employment_type,
      j.description, j.apply_url, j.is_remote, j.experience_level, j.skills, j.created_at,
      case
        when p_query_embedding is null or e.embedding is null then 0::real
        else (1 - (e.embedding operator(extensions.<=>) p_query_embedding))::real
      end as semantic_score,
      case
        when q.tsq is null then 0::real
        else pg_catalog.ts_rank_cd(
          pg_catalog.to_tsvector(
            'simple',
            pg_catalog.concat_ws(
              ' ', coalesce(j.title, ''), coalesce(j.company_name, ''),
              coalesce(j.employer, ''), coalesce(j.country, ''), coalesce(j.city, ''),
              coalesce(j.description, ''), coalesce(pg_catalog.array_to_string(j.skills, ' '), '')
            )
          ), q.tsq
        )::real
      end as keyword_score
    from public.jobs as j
    left join private.job_embeddings as e on e.job_id = j.id
    cross join query_terms as q
    where auth.uid() is not null
      and exists (
        select 1 from public.subscriptions as sub
        where sub.user_id = auth.uid()
          and sub.status in ('active', 'trialing')
          and sub.current_period_end is not null
          and sub.current_period_end > pg_catalog.now()
      )
      and j.status = 'active'
      and j.moderation_status = 'clear'
      and (p_country is null or pg_catalog.lower(j.country) = pg_catalog.lower(p_country))
      and (p_remote is null or j.is_remote = p_remote)
      and (p_employment_type is null or pg_catalog.lower(j.employment_type) = pg_catalog.lower(p_employment_type))
  )
  select
    s.job_id, s.title, s.company_name, s.employer, s.country, s.city,
    s.salary_min, s.salary_max, s.currency, s.salary_currency, s.employment_type,
    s.description, s.apply_url, s.is_remote, s.experience_level, s.skills,
    (0.8 * greatest(s.semantic_score, 0::real) + 0.2 * least(s.keyword_score, 1::real))::real as similarity
  from scored as s
  where s.semantic_score > 0 or s.keyword_score > 0
  order by similarity desc, s.created_at desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$function$


CREATE OR REPLACE FUNCTION public.claim_free_opportunity(p_job_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_used integer := 0;
  v_paid boolean := false;
  v_test boolean := false;
  v_limit constant integer := 5;
BEGIN
  IF v_user IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', false,
      'reason', 'authentication_required',
      'remaining', 0
    );
  END IF;

  IF p_job_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', false,
      'reason', 'invalid_job',
      'remaining', 0
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.jobs AS j
    WHERE j.id = p_job_id
      AND j.status = 'active' AND j.moderation_status = 'clear'
  ) THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', false,
      'reason', 'invalid_job',
      'remaining', 0
    );
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_user::text)
  );

  -- Check whether this is the authorized test account
  SELECT EXISTS (
    SELECT 1
    FROM private.test_accounts AS ta
    WHERE ta.user_id = v_user
      AND ta.enabled = true
  )
  INTO v_test;

  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions AS s
    WHERE s.user_id = v_user
      AND s.status IN ('active', 'trialing')
      AND (
        s.current_period_end IS NOT NULL
        AND s.current_period_end > pg_catalog.now()
      )
  )
  INTO v_paid;

  IF v_paid THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', true,
      'reason', 'subscription',
      'remaining', -1
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.free_opportunity_claims AS c
    WHERE c.user_id = v_user
      AND c.job_id = p_job_id
  ) THEN
    SELECT pg_catalog.count(*)::integer
    INTO v_used
    FROM public.free_opportunity_claims
    WHERE user_id = v_user;

    RETURN pg_catalog.jsonb_build_object(
      'allowed', true,
      'reason', 'already_claimed',
      'remaining',
      CASE WHEN v_test THEN -1
           ELSE GREATEST(0, v_limit - v_used)
      END
    );
  END IF;

  SELECT pg_catalog.count(*)::integer
  INTO v_used
  FROM public.free_opportunity_claims
  WHERE user_id = v_user;

  -- Enforce the normal limit only for non-test accounts
  IF NOT v_test AND v_used >= v_limit THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', false,
      'reason', 'free_limit_reached',
      'remaining', 0
    );
  END IF;

  -- Always record the claim, including for the test account
  INSERT INTO public.free_opportunity_claims(user_id, job_id)
  VALUES (v_user, p_job_id)
  ON CONFLICT (user_id, job_id) DO NOTHING;

  SELECT pg_catalog.count(*)::integer
  INTO v_used
  FROM public.free_opportunity_claims
  WHERE user_id = v_user;

  INSERT INTO public.free_opportunity_usage(
    user_id,
    used_count,
    updated_at
  )
  VALUES (
    v_user,
    v_used,
    pg_catalog.now()
  )
  ON CONFLICT (user_id) DO UPDATE
  SET used_count = EXCLUDED.used_count,
      updated_at = pg_catalog.now();

  UPDATE public.profiles
  SET free_jobs_used = v_used
  WHERE id = v_user;

  RETURN pg_catalog.jsonb_build_object(
    'allowed', true,
    'reason', 'free_opportunity',
    'remaining',
    CASE WHEN v_test THEN -1
         ELSE GREATEST(0, v_limit - v_used)
    END
  );
END;
$function$


CREATE OR REPLACE FUNCTION public.reserve_ai_generation_quota_v1()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_today date := CURRENT_DATE;
  v_used integer := 0;
  v_pending integer := 0;
  v_reservation uuid;
  v_test boolean := false;
BEGIN
  IF v_user IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text, 0)
  );

  -- Check test-account allowlist
  SELECT EXISTS (
    SELECT 1
    FROM private.test_accounts AS ta
    WHERE ta.user_id = v_user
      AND ta.enabled = true
  )
  INTO v_test;

  INSERT INTO private.ai_generation_usage
    (user_id, usage_date, request_count, updated_at)
  VALUES (
    v_user,
    v_today,
    0,
    pg_catalog.now()
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Release expired reservations
  UPDATE private.ai_generation_reservations
  SET status = 'released'
  WHERE user_id = v_user
    AND status = 'pending'
    AND created_at <= pg_catalog.now() - interval '10 minutes';

  SELECT
    CASE
      WHEN usage_date = v_today THEN request_count
      ELSE 0
    END
  INTO v_used
  FROM private.ai_generation_usage
  WHERE user_id = v_user;

  SELECT pg_catalog.count(*)::integer
  INTO v_pending
  FROM private.ai_generation_reservations
  WHERE user_id = v_user
    AND usage_date = v_today
    AND status = 'pending';

  -- Apply the daily limit only to regular accounts
  IF NOT v_test AND v_used + v_pending >= 4 THEN
    RETURN NULL;
  END IF;

  -- Continue normal reservation tracking for every account
  INSERT INTO private.ai_generation_reservations (
    user_id,
    usage_date
  )
  VALUES (
    v_user,
    v_today
  )
  RETURNING reservation_id INTO v_reservation;

  RETURN v_reservation;
END;
$function$


-- Keep the premium search RPC authenticated-only; entitlement is checked inside it.
revoke all on function public.search_jobs_ai(extensions.vector, text, text, boolean, text, integer) from public, anon;
grant execute on function public.search_jobs_ai(extensions.vector, text, text, boolean, text, integer) to authenticated;

-- claim_free_opportunity is an internal helper called by save/track RPCs.
revoke all on function public.claim_free_opportunity(uuid) from public, anon, authenticated;

-- Remove excess table privileges without touching row-level CRUD grants.
revoke truncate, references, trigger, maintain
on all tables in schema public from anon, authenticated;

-- Prevent the same excess grants from being inherited by future public tables
-- created by postgres. Existing public tables are currently postgres-owned.
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;

-- The live catalog also contains a default ACL owned by supabase_admin.
-- postgres is not a member of supabase_admin, so do not attempt to change that
-- owner's defaults from this migration. Review using an appropriately authorized
-- owner session if/when any public objects are created by supabase_admin.

commit;
