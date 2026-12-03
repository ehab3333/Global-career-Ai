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

async function authenticate(req: Request): Promise<{ userId: string; apiKey: string; authorization: string } | null> {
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
    return { userId: user.id, apiKey, authorization };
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

  const subscriptionIsActive = await verifyActiveSubscription(identity);
  if (subscriptionIsActive === null) {
    return jsonResponse({ error: 'subscription_verification_failed', message: 'We could not verify your subscription. Please try again later.' }, 503);
  }
  if (!subscriptionIsActive) {
    return jsonResponse({ error: 'subscription_required', message: 'Advanced AI job matching is available to active subscribers.' }, 403);
  }

  const openAiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openAiKey) return jsonResponse({ error: 'AI provider secret is not configured' }, 503);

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

    const [queryEmbedding] = await createEmbeddings([queryText], openAiKey);
    const results = await searchJobs(queryEmbedding, queryText, body, identity.apiKey, identity.authorization);
    return jsonResponse({
      mode: action,
      results,
    });
  } catch {
    return jsonResponse({ error: 'AI job search failed; check function logs and configuration' }, 502);
  }
});