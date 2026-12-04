# Global Career AI — Job Search Engine Audit
**Audit date:** 2026-12-04  
**Repository branch reviewed:** `canonical-source-unification`  
**Supabase project:** `wnmyermxwujdgfqmlngx`  
**Production status:** Read-only audit; no production code, database rows, quotas, or deployments changed.

## Executive summary

The product has a real multi-source search engine, not just a database query. The current primary public search path is the `smooth-endpoint` Edge Function (live version 134). The separate `ai-job-match` Edge Function (live version 13) implements subscriber-only semantic matching. Both deployed entrypoints match their canonical repository source byte-for-byte at the time of this audit.

The biggest opportunity is not to add more search endpoints. It is to make one consistent retrieval, eligibility, ranking, deduplication, and pagination pipeline for all job types, while keeping source adapters isolated.

## Current architecture verified

### Public job search
- Canonical frontend: `assets/js/app.js`, called through `FUNCTION_NAME = "smooth-endpoint"`.
- Canonical backend: `supabase/functions/smooth-endpoint/index.ts`.
- The function reads the `job_sources` registry and only queries enabled sources that are not marked `approval_required`.
- Each source has a provider-specific fetcher and normalizer. The pipeline validates required fields and URLs, filters by occupation relevance, posting date, country, experience, moderation/link blocks, merges live and cached jobs, persists new listings, and returns a page.
- Provider fetches are isolated with `Promise.allSettled`, an 8-second fetch timeout, an 8 MB JSON response cap, and a per-isolate concurrency gate of 10.
- The endpoint applies HMAC-based IP/user search rate limits. Public search does not claim or consume the five free save/track opportunities.
- Current active source registry contains 11 enabled sources: Arbeitnow, Germany Karriere.NRW Open Data, Himalayas, Jobicy, Lever - Spotify, Remote OK, Spain ECYL Open Vacancies, Sweden JobAd Links, Sweden Platsbanken, United States USAJOBS, and YubHub.
- Other registry rows remain disabled or approval-required; the endpoint also excludes cached records from restricted sources.

### Subscriber-only semantic matching
- Canonical backend: `supabase/functions/ai-job-match/index.ts`.
- It authenticates the user and independently checks an active/trialing subscription before search/recommendations.
- It creates OpenAI `text-embedding-3-small` vectors and calls `public.search_jobs_ai`, whose current scoring blend is 80% vector similarity and 20% lexical full-text score.
- It is not referenced by the current canonical frontend `assets/js/app.js`. Treat it as a separate advanced capability, not a competing public-search endpoint.
- The function also attempts to index up to eight pending jobs during each user search request. This couples paid search latency and OpenAI embedding cost to user traffic and should be moved to a controlled background indexing worker.

### Employer-posted vacancies
- The frontend currently fetches published `employer_jobs` separately after the public search response, then filters and merges them in the browser.
- The database RLS policy for public employer-job reads requires both `status = 'published'` and an organization with `verification_status = 'verified'`. This is an important safeguard and must be preserved.
- There were no employer-job rows in the current database query, so this is an architectural consistency issue rather than a confirmed live-result leak.
- The separate browser pipeline does not use the public search engine's relevance score, deduplication, source diagnostics, or one shared pagination snapshot.

## Live database snapshot

At audit time:
- `public.jobs`: 2,468 rows; all 2,468 were `active` and `moderation_status = 'clear'`.
- 1,948 rows had a country; 520 (about 21.1%) had no country value.
- 824 rows (about 33.4%) were marked remote.
- 18 distinct source names were represented in stored job rows. This is not the same as the 11 currently enabled source-registry entries; historical rows can remain in storage while the source is disabled and are filtered out of search.
- 1,208 rows met the current cache's 28-day published-date window and 30-day last-seen window.
- The existing two cache pages (offsets 0 and 1,000, each up to 1,000 rows) currently cover the 1,208 eligible rows. The hard two-page ceiling will become a silent truncation risk if eligible inventory grows beyond 2,000.

Stored inventory by source (not a claim that every row is currently eligible for display):

| Source | Stored rows | Published within 30 days | Missing country | Remote | Bad link status |
|---|---:|---:|---:|---:|---:|
| Arbeitnow | 1,204 | 90 | 159 | 130 | 13 |
| Jobicy | 438 | 438 | 142 | 307 | 23 |
| Himalayas | 340 | 338 | 156 | 340 | 0 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 | 0 |
| YubHub | 78 | 0 | 33 | 29 | 1 |
| Sweden Platsbanken | 77 | 65 | 0 | 0 | 1 |
| USAJOBS | 62 | 56 | 0 | 0 | 0 |
| Marriott Careers | 54 | 52 | 2 | 0 | 0 |
| Hilton Careers | 29 | 20 | 1 | 0 | 0 |
| Accor Careers | 25 | 0 | 25 | 0 | 0 |
| Remote OK | 10 | 10 | 2 | 10 | 0 |
| Lever - Spotify | 9 | 8 | 0 | 5 | 0 |
| Germany Karriere.NRW Open Data | 9 | 9 | 0 | 0 | 0 |
| Greenhouse - Stripe | 7 | 4 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 | 0 |
| Ashby - Deepgram | 3 | 1 | 0 | 1 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 2 | 0 |
| Ashby - Goodie AI | 1 | 0 | 0 | 0 | 0 |

Notes:
- YubHub's registry policy describes a 60-day freshness window, but the public search's default freshness filter is 28 days. Its 78 stored rows therefore do not appear in the default date window; this needs an explicit product decision, not an accidental exception.
- Arbeitnow's large stored count should not be mistaken for 1,204 fresh matches; only 90 were published in the last 30 days at audit time.
- Country completeness needs attention, especially for Jobicy and Himalayas. Do not invent a country from a broad region or an ambiguous location. Keep a distinct "country not specified / worldwide eligibility" state.

## Confirmed inconsistencies and improvement opportunities

### P0 — One remote filter, not a fake country
The current UI labels the field "Country / Work mode" and includes Remote and Worldwide in the country datalist. The backend interprets these strings as special country values. This conflicts with the product rule that Remote is a work-mode filter, not a country.

**Required change:** keep country as a country/location filter and add a separate work-mode filter with values such as Any, Remote, Hybrid, On-site. "Worldwide" should be an eligibility/location scope, not a country. Provider-specific remote eligibility must be normalized before applying the filter.

### P0 — Search results are capped at 200 before client pagination
The frontend calls `smooth-endpoint` once with `page: 1, page_size: 200`, then performs its 10/20/50 pagination only over that returned array. The endpoint itself clamps `page_size` to 200 and returns at most 200 normalized matches. The UI therefore looks paginated but cannot browse beyond the first 200 matches.

**Required change:** use server-side pagination over a stable ranked result set, or a short-lived search-session snapshot/cursor. Keep the user-facing 10/20/50 page size, but make page navigation request the corresponding server page. Do not fetch all pages serially from every live provider on each click.

### P0 — Role synonyms can be silently discarded
In `keywordRelevance`, a known role family computes both `titleAlias` and `tagAlias`, but then rejects the listing whenever `titleAlias` is absent. This makes the later tag-alias path ineffective for known role families. A relevant job with the approved role synonym in its skills/tags but not in its title is dropped.

**Required change:** preserve precision while allowing strong skill/tag evidence to contribute a lower score. Do not let a generic skill match override a clearly unrelated occupation title.

### P1 — Ranking is freshness-first, relevance-second
The current final sort compares publication date first and relevance only when timestamps tie. A newer weak match can outrank an older exact-title match. This is not the best user experience for a relevance search.

**Required change:** rank primarily by occupation/query relevance, then freshness, then listing completeness and source trust. Keep a visible "Newest" sort option as a separate user choice. Avoid one opaque score; keep score components inspectable for debugging.

### P1 — Search intent is not separated into role vs skill queries
For general queries, every meaningful query token must occur in the title. Tags can improve the score but cannot rescue a title that does not contain every token. This improves precision for multiword job titles but hurts searches where a user searches for a skill (e.g. a technology, certification, or tool) and the job title is a broader role.

**Required change:** classify the query as role/title, skill, company, or mixed. Role searches prioritize titles and occupation synonyms; skill searches can match the skills field and selected description terms; mixed searches combine both. Keep description-only matches at a lower confidence and never let unrelated body-text mentions dominate.

### P1 — Employer jobs use a separate ranking and pagination path
Employer vacancies are appended in the browser after the public endpoint returns. Their role aliases are a smaller duplicate hard-coded list, their date/country filters differ, and they do not participate in cross-source deduplication or the same score ordering.

**Required change:** move employer vacancies into the same server-side result pipeline (or a shared server-side adapter) while preserving the verified-organization RLS/eligibility check and the dedicated apply-to-employer flow. Use a distinct result type so employer application actions are not confused with external apply links or public `jobs` UUIDs.

### P1 — Live provider fan-out occurs on every user search
The public search invokes live providers during the request, normalizes the results, then upserts selected listings. The current cron inventory contains stale-job expiry and link-health checks, but no dedicated source-refresh/indexing schedule. This makes user search traffic do ingestion work, increases latency and provider/API usage, and makes source outages directly affect search response times.

**Required change:** introduce a controlled source-refresh pipeline with per-provider schedules, rate budgets, checkpoints/cursors, health metrics, and stale-while-revalidate behavior. Serve normal search primarily from the verified database index. A user search should not trigger broad ingestion across every provider. Keep a bounded live fallback only where the source terms and latency budget permit it.

### P2 — Cross-source deduplication needs stronger identity
The endpoint first uses source-native identity and then normalized title/company/country-or-location. This is a good baseline, but the cross-source key can merge distinct requisitions with the same title/company in the same country, or fail to merge copies with slightly different employer names/locations.

**Required change:** use a staged identity:
1. source + source-native ID;
2. canonical application/listing URL after safe tracking-parameter normalization;
3. normalized employer identity + title similarity + country + city/location;
4. preserve separate requisitions when cities, requisition IDs, or application URLs indicate distinct openings.
Keep the chosen canonical record and retain all source provenance/alternate source URLs in a structured field or related table. Never remove a legitimate second location just because the title and employer match.

### P2 — Advanced AI matching has an eligibility drift risk
The subscriber-only `search_jobs_ai` RPC checks active status and moderation status, and the Edge Function checks subscription. The RPC does not currently apply the public search's source-registry restrictions, link-health exclusions, or publication freshness window. Since disabled-source rows remain in `jobs`, semantic search can have a different eligible inventory from public search.

**Required change:** centralize a reusable job-eligibility predicate or materialized searchable view used by both lexical and semantic retrieval. Subscription checks remain separate from job eligibility. Move embedding indexing to a scheduled/batched worker rather than doing it inside each user search request.

### P2 — Diagnostics should be actionable, not just a list of failed providers
The endpoint already returns source diagnostics and warnings, which is useful. Extend this into per-source health: last success, response latency, fetched/normalized/matched counts, error class, freshness, legal/approval state, and rate-limit status. Do not expose secret details or internal stack traces to public clients.

## Strong target search design

1. **Query understanding:** Unicode normalization; multilingual role and skill synonyms; abbreviation and common typo handling; intent classification; phrase preservation; explicit query parsing for quoted terms and exclusions where supported.
2. **Candidate retrieval:** indexed title/occupation search plus indexed skills search; full-text retrieval for broad text; optional vector retrieval for subscribers. Retrieve a bounded candidate pool from the database rather than scanning provider feeds per request.
3. **Hard eligibility filters:** active listing; clear moderation; enabled and approved source; valid original application URL; acceptable link-health state; publication/last-seen freshness; country eligibility; separate remote/hybrid/on-site mode; employment type; experience level.
4. **Explainable ranking:** exact title/role alias; title token coverage; skill match; query intent fit; seniority fit; location/work-mode fit; freshness; source trust; description completeness; link health. Store score components in diagnostics for tests, not necessarily in the public response.
5. **Deduplication:** source-native identity first, canonical URL second, conservative cross-source matching third. Preserve alternate provenance and separate location-specific vacancies.
6. **Pagination:** stable server-side cursor or search-session snapshot, with deterministic tie-breakers. UI page sizes remain 10/20/50.
7. **Personalization:** optional and consent-based. Profile data may improve ordering only after explicit consent; it must not silently narrow global search.
8. **Source operations:** provider registry is the single authority for source activation, terms/approval, supported countries, rate limits, refresh schedule, attribution and expiry rules.
9. **Quality monitoring:** track precision/recall test sets, duplicate rate, stale-job rate, broken-link rate, country completeness, source coverage, zero-result queries, latency and provider failures.

## Safe benchmarking / reverse engineering boundary

Use observable public product behavior and published technical documentation from leading job platforms as design references: query suggestions, occupation synonyms, faceted filters, relevance-first ranking, freshness controls, duplicate suppression, trusted source labels, and stable pagination. Do not copy proprietary code, private APIs, protected datasets, private ranking weights, or bypass access controls/robots/terms. Global Career AI's differentiator should be its explainable cross-source normalization, global occupation taxonomy, verified employer channel, user-controlled profile matching, and transparent job-quality signals.

## Recommended implementation sequence

1. Add regression fixtures for representative global occupations, skills, typos, Arabic/English terms, remote eligibility, country aliases, duplicate listings, stale jobs, and disabled sources.
2. Fix the known role-tag alias rejection and separate remote mode from country.
3. Replace client-only 200-result pagination with server-side stable pagination.
4. Unify employer and external job results under the same eligibility/ranking pipeline.
5. Change ranking to relevance-first with an explicit newest sort.
6. Build the scheduled source-refresh/indexing pipeline and move semantic embedding work off the user request path.
7. Add conservative cross-source identity and source-health dashboards.
8. Only after preview regression tests pass, consider a separate controlled production release.

## Non-changes during this audit

- No production Vercel deployment or promotion.
- No Supabase Edge Function deployment, deletion, or configuration change.
- No database schema/data changes, quota reset, or subscription change.
- No source was enabled or disabled.
- No user-facing search behavior was changed by this audit document.

## Implementation progress — first search-quality pass

The following changes have now been committed on the canonical development branch:

- Added a separate Country control and Work mode control (Any Work Mode, Remote, Hybrid, On-site). Remote and Worldwide are no longer represented as country datalist entries.
- Updated market shortcuts so Remote selects the work-mode filter, while Worldwide clears the country filter without forcing remote-only eligibility.
- Sent `work_mode` as an independent request field to `smooth-endpoint`.
- Added one shared backend work-mode predicate for both live provider results and cached database results. On-site results require positive evidence of an on-site mode; unknown mode is not silently treated as on-site. For explicit work-mode filtering, cached descriptions are loaded to improve hybrid/on-site detection.
- Fixed the known occupation-alias guard: an approved alias found in skills/tags can now qualify as a lower-confidence match when the title is broader, while title aliases retain the higher score.
- General keyword matching now allows all meaningful query terms to be represented across title and skills/tags, rather than requiring every term to occur in the title.
- Changed backend and frontend ordering to relevance first, then publication date; the API includes a numeric `relevance_score` for deterministic client ordering.
- Added Arabic translations for the new filters and shortcuts.
- Extended `scripts/validate-web.mjs` to reject Remote/Worldwide in the country list and require the independent work-mode and relevance-ranking markers.

### Still open — not represented as completed

- The public endpoint still caps its final ranked candidate pool at 200. The current 10/20/50 UI pagination remains client-side over that pool. True stable server-side pagination/search snapshots are still required.
- Verified employer jobs are still fetched and ranked in a separate browser-side query. They have not yet been moved into the common server-side candidate pipeline.
- The advanced semantic matcher still has its separate eligibility predicate and request-time embedding-indexing behavior.
- Source ingestion is still coupled to user search traffic; a scheduled provider-refresh worker and source health budgets are not yet implemented.
- Cross-source deduplication still needs canonical application URL identity and conservative multi-location/requisition handling.

These changes are development-branch source only. They have not been deployed to the production website or Supabase Edge Functions. They must pass the repository pre-release workflow and preview smoke tests before any release.


## Implementation progress — location-safe deduplication pass

A second backend pass now preserves city-level distinctions during cross-source deduplication. Previously, once a country was inferred, the deduplication key used only that country and ignored the city/location tokens. This could collapse two legitimate vacancies for the same employer and title in different cities of one country. The revised key combines the canonical country with normalized location parts, sorts the components so reversed location formats remain comparable, and excludes generic work-mode/location labels. Source-native listing identity checks remain in place.

A release validator guard now checks that the backend keeps both source-native identity and city-level location distinctions. This is a static regression guard; it does not replace live provider fixtures or a real end-to-end search test.

## Remaining critical search work

- Stable server-side pagination/search snapshots are still not implemented. The public search remains capped at 200 results per request, so client pagination cannot browse beyond that cap.
- Employer vacancies are still retrieved in a separate browser query and merged client-side; verified-organization RLS remains the protection for that feed.
- The new backend search code is still not deployed to the production Supabase Edge Function. Production remains on the previously verified version until a separately approved release.
