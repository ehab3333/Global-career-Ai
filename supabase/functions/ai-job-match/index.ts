import postgres from 'npm:postgres@3.4.5';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_DB_URL = Deno.env.get('SUPABASE_DB_URL');
if (!SUPABASE_URL) throw new Error('SUPABASE_URL is required');
if (!SUPABASE_DB_URL) throw new Error('SUPABASE_DB_URL is required');

const db = postgres(SUPABASE_DB_URL, {
  max: 1,
  prepare: false,
  connect_timeout: 10,
  idle_timeout: 5,
});

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function boundedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const result = value.trim().slice(0, maxLength);
  return result.length ? result : null;
}

async function authenticate(req: Request): Promise<{ userId: string; apiKey: string; authorization: string; isAdmin: boolean } | null> {
  const apiKey = req.headers.get('apikey');
  const authorization = req.headers.get('authorization');
  if (!apiKey || !authorization) return null;

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: apiKey, authorization },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (typeof user?.id !== 'string') return null;
    return { userId: user.id, apiKey, authorization, isAdmin: user.app_metadata?.role === 'admin' };
  } catch {
    return null;
  }
}

async function verifyActiveSubscription(identity: { userId: string; apiKey: string; authorization: string }): Promise<boolean | null> {
  try {
    const url = new URL(`${SUPABASE_URL}/rest/v1/subscriptions`);
    url.searchParams.set('select', 'status,current_period_end');
    url.searchParams.set('user_id', `eq.${identity.userId}`);
    url.searchParams.set('limit', '1');
    const response = await fetch(url, {
      headers: {
        apikey: identity.apiKey,
        authorization: identity.authorization,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) return false;
    const subscription = rows[0];
    if (!['active', 'trialing'].includes(subscription?.status)) return false;
    if (typeof subscription?.current_period_end !== 'string') return false;
    const periodEnd = Date.parse(subscription.current_period_end);
    return Number.isFinite(periodEnd) && periodEnd > Date.now();
  } catch {
    return null;
  }
}

async function createEmbeddings(inputs: string[], apiKey: string): Promise<number[][]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: inputs }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    console.error('Embedding provider returned status', response.status);
    throw new Error('Embedding provider request failed');
  }

  const payload = await response.json();
  if (!Array.isArray(payload?.data) || payload.data.length !== inputs.length) {
    throw new Error('Embedding provider returned an invalid response');
  }

  const ordered = [...payload.data].sort((a, b) => a.index - b.index);
  const vectors = ordered.map((item) => item.embedding);
  if (vectors.some((vector) => !Array.isArray(vector) || vector.length !== 1536)) {
    throw new Error('Embedding dimension mismatch');
  }
  return vectors;
}

async function indexPendingJobs(apiKey: string, batchSize: number): Promise<{ indexed: number; moreLikely: boolean }> {
  const rows = await db`
    WITH source AS (
      SELECT
        j.id,
        pg_catalog.left(
          pg_catalog.concat_ws(
            E'\\n',
            'Title: ' || COALESCE(j.title, ''),
            'Company: ' || COALESCE(j.company_name, j.employer, ''),
            'Location: ' || COALESCE(j.city, '') || ', ' || COALESCE(j.country, ''),
            'Employment: ' || COALESCE(j.employment_type, ''),
            'Experience: ' || COALESCE(j.experience_level, ''),
            'Skills: ' || COALESCE(pg_catalog.array_to_string(j.skills, ', '), ''),
            'Description: ' || COALESCE(j.description, '')
          ),
          6000
        ) AS content
      FROM public.jobs AS j
      WHERE j.status = 'active'
    ), stale AS (
      SELECT s.id, s.content, pg_catalog.md5(s.content) AS content_hash
      FROM source AS s
      LEFT JOIN private.job_embeddings AS e ON e.job_id = s.id
      WHERE e.job_id IS NULL
         OR e.content_hash IS DISTINCT FROM pg_catalog.md5(s.content)
      ORDER BY s.id
      LIMIT ${batchSize}
    )
    SELECT id::text AS id, content, content_hash
    FROM stale
  `;

  if (rows.length === 0) return { indexed: 0, moreLikely: false };

  const vectors = await createEmbeddings(rows.map((row) => row.content), apiKey);
  for (let i = 0; i < rows.length; i++) {
    await db`
      INSERT INTO private.job_embeddings (job_id, embedding, content_hash, model_name, updated_at)
      VALUES (
        ${rows[i].id}::uuid,
        ${JSON.stringify(vectors[i])}::extensions.vector(1536),
        ${rows[i].content_hash},
        'text-embedding-3-small',
        pg_catalog.now()
      )
      ON CONFLICT (job_id) DO UPDATE SET
        embedding = EXCLUDED.embedding,
        content_hash = EXCLUDED.content_hash,
        model_name = EXCLUDED.model_name,
        updated_at = pg_catalog.now()
    `;
  }

  return { indexed: rows.length, moreLikely: rows.length === batchSize };
}

async function fetchOwnProfile(
  table: 'profiles' | 'career_profiles',
  select: string,
  filterColumn: 'id' | 'user_id',
  userId: string,
  apiKey: string,
  authorization: string,
): Promise<Record<string, unknown> | null> {
  const url = new URL(`${SUPABASE_URL}/rest/v1/${table}`);
  url.searchParams.set('select', select);
  url.searchParams.set(filterColumn, `eq.${userId}`);
  url.searchParams.set('limit', '1');

  const response = await fetch(url, {
    headers: { apikey: apiKey, authorization, accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Could not read the signed-in user profile');
  const rows = await response.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function searchJobs(
  embedding: number[],
  queryText: string,
  body: Record<string, unknown>,
  apiKey: string,
  authorization: string,
): Promise<unknown> {
  const limit = typeof body.limit === 'number' && Number.isFinite(body.limit)
    ? Math.min(50, Math.max(1, Math.trunc(body.limit)))
    : 20;
  const country = boundedString(body.country, 100);
  const employmentType = boundedString(body.employment_type, 80);
  const remote = typeof body.remote === 'boolean' ? body.remote : null;

  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/search_jobs_ai`, {
    method: 'POST',
    headers: {
      apikey: apiKey,
      authorization,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      p_query_embedding: embedding,
      p_query_text: queryText.slice(0, 800),
      p_country: country,
      p_remote: remote,
      p_employment_type: employmentType,
      p_limit: limit,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    console.error('Job search RPC returned status', response.status);
    throw new Error('Job search request failed');
  }
  return await response.json();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return jsonResponse({ error: 'POST required' }, 405);
  if (!req.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Content-Type must be application/json' }, 415);
  }

  const identity = await authenticate(req);
  if (!identity) return jsonResponse({ error: 'Authentication required' }, 401);

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Invalid request body' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const action = body.action;
  const openAiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openAiKey) return jsonResponse({ error: 'AI provider secret is not configured' }, 503);

  if (action === 'index') {
    if (!identity.isAdmin) return jsonResponse({ error: 'Administrator access required' }, 403);
    const requested = typeof body.batch_size === 'number' ? Math.trunc(body.batch_size) : 10;
    const batchSize = Math.min(20, Math.max(1, requested));
    try {
      const result = await indexPendingJobs(openAiKey, batchSize);
      return jsonResponse({ mode: 'index', ...result });
    } catch {
      return jsonResponse({ error: 'Job indexing failed; check function logs and configuration' }, 502);
    }
  }

  if (action !== 'search' && action !== 'recommendations') {
    return jsonResponse({ error: 'action must be search, recommendations, or index' }, 400);
  }

  const subscriptionIsActive = await verifyActiveSubscription(identity);
  if (subscriptionIsActive === null) {
    return jsonResponse({ error: 'subscription_verification_failed', message: 'We could not verify your subscription. Please try again later.' }, 503);
  }
  if (!subscriptionIsActive) {
    return jsonResponse({ error: 'subscription_required', message: 'Advanced AI job matching is available to active subscribers.' }, 403);
  }

  try {
    let queryText: string;
    if (action === 'search') {
      const query = boundedString(body.query, 1000);
      if (!query) return jsonResponse({ error: 'A non-empty query is required' }, 400);
      queryText = query;
    } else if (action === 'recommendations') {
      if (body.consent !== true) {
        return jsonResponse({ error: 'Explicit consent is required to use profile skills for recommendations' }, 428);
      }

      const [profile, career] = await Promise.all([
        fetchOwnProfile('profiles', 'country,preferred_language,industry,specialty,target_role,experience_years', 'id', identity.userId, identity.apiKey, identity.authorization),
        fetchOwnProfile('career_profiles', 'headline,skills', 'user_id', identity.userId, identity.apiKey, identity.authorization),
      ]);

      if (!profile && !career) return jsonResponse({ error: 'Complete your career profile first' }, 409);
      const skillList = Array.isArray(career?.skills) ? career.skills.filter((item) => typeof item === 'string').join(', ') : '';
      queryText = [
        `Target role: ${boundedString(profile?.target_role, 120) ?? ''}`,
        `Industry: ${boundedString(profile?.industry, 120) ?? ''}`,
        `Specialty: ${boundedString(profile?.specialty, 120) ?? ''}`,
        `Country: ${boundedString(profile?.country, 100) ?? ''}`,
        `Experience years: ${typeof profile?.experience_years === 'number' ? profile.experience_years : ''}`,
        `Headline: ${boundedString(career?.headline, 300) ?? ''}`,
        `Skills: ${skillList.slice(0, 1200)}`,
      ].join('\n').slice(0, 3000);
      if (queryText.replace(/[^A-Za-z0-9\u0600-\u06FF]/g, '').length < 3) {
        return jsonResponse({ error: 'Add a target role or skills to your career profile' }, 409);
      }
    } else {
      return jsonResponse({ error: 'action must be search or recommendations' }, 400);
    }

    let indexedThisRequest = 0;
    let indexingMayContinue = false;
    try {
      const indexing = await indexPendingJobs(openAiKey, 8);
      indexedThisRequest = indexing.indexed;
      indexingMayContinue = indexing.moreLikely;
    } catch {
      console.warn('Background job embedding batch failed; continuing with available search data');
    }

    const [queryEmbedding] = await createEmbeddings([queryText], openAiKey);
    const results = await searchJobs(queryEmbedding, queryText, body, identity.apiKey, identity.authorization);
    return jsonResponse({
      mode: action,
      results,
      indexed_this_request: indexedThisRequest,
      more_jobs_may_need_indexing: indexingMayContinue,
    });
  } catch {
    return jsonResponse({ error: 'AI job search failed; check function logs and configuration' }, 502);
  }
});