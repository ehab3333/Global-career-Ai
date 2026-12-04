# Global Career AI — Global Job Search Strategy

**Status:** Approved product strategy; implementation is phased on the development branch.  
**Product promise:** Search freely. Discover more relevant opportunities. Keep control of your preferences.

## 1. Product principles

1. Public job discovery is free and is not charged against the five-opportunity save/track allowance.
2. A candidate may change job titles, search related occupations, select multiple locations, and browse worldwide without a subscription.
3. Country/location and work mode are separate dimensions. Remote is never a country. Worldwide is a location scope, not a country.
4. The engine must preserve explicit candidate constraints. It may suggest a broader search, but must label every expansion and never silently change country, work mode, experience, salary, or date filters.
5. Relevance comes before freshness by default. Newest is a separate sort choice.
6. Original employer/application URLs, source provenance, listing quality and freshness must be retained.
7. Only feeds with appropriate access and republication rights may be ingested. Do not scrape sites in ways that violate their terms.
8. Verified employer vacancies must remain protected by the existing published + verified-organization access policy.

## 2. Candidate search experience

### Search inputs
- Free-text role, profession, skill, certification or phrase.
- Optional career field, department and specialty.
- One or more countries, region/continent, city, or Worldwide.
- Independent work mode: Any, Remote, Hybrid, On-site.
- Experience/seniority, employment type, publication date and salary when reliable source data exists.
- Clear/reset filters and visible active-filter chips.

### Search intent expansion
Convert the user's phrase into a compact set of related queries:
- exact title and spelling variants;
- approved synonyms and local job-title equivalents;
- closely related titles in the same occupation family;
- skills and certifications relevant to the role;
- language variants (initially English, Arabic, German, French and Spanish).

Expansion must be bounded, deduplicated and transparent. Avoid broad generic aliases that mix unrelated professions. Mental-health, physical-therapy, spa, recreation and other easily confused specialties must remain separate unless the user explicitly broadens the request.

### Progressive broadening
Run the narrowest query first. If the candidate's chosen filters yield too few results, offer clearly labelled stages:
1. Exact title + all selected filters.
2. Synonyms/alternate titles + all selected filters.
3. Skills and certifications + all selected filters.
4. Related occupations + all selected filters.
5. Optional location expansion, only after candidate approval.
6. Optional work-mode or experience expansion, only after candidate approval.

Never relax a filter automatically. Display which expansion produced each result.

### Result groups
- Best match
- Related titles
- Skills match
- Adjacent occupations
- Newest
- All results

Every card should show title, employer, location, work mode, publication date, source, match explanation, and a validated original application link. Do not hide useful listings solely because a provider omits optional salary or seniority fields; do exclude listings missing essential trust/link information.

## 3. Ranking and quality

Use an inspectable weighted score with components:
- title/approved-alias match;
- occupation-family match;
- skill/certification overlap;
- description evidence (lower weight than title/skills);
- location and work-mode certainty;
- freshness;
- employer/source trust;
- listing completeness and working application URL.

Default order: relevance, then freshness, then completeness/trust. Provide a Newest sort. Do not let description-only incidental mentions outrank an exact role title. Mark low-confidence inferred country/work mode rather than presenting it as confirmed.

## 4. Source strategy

Prioritize, in order:
1. Employer-owned career pages and public ATS feeds (Greenhouse, Lever, Ashby, SmartRecruiters and similar where terms permit).
2. Government/public employment APIs and open-data feeds.
3. Licensed/permissioned job-board APIs and feeds.
4. Existing approved aggregators (e.g. Arbeitnow, Jobicy and Remote OK where current source terms permit).

Maintain a source registry with enabled state, access/republication status, country/industry coverage, sync health, freshness policy, attribution, and last successful sync. A public endpoint is not automatically permission to republish its data. Restricted/approval-required feeds must remain excluded from ingestion and cached results.

## 5. Retrieval architecture

Use one canonical pipeline:
1. Parse intent and filters.
2. Expand bounded query variants.
3. Query eligible source adapters in parallel with timeouts and concurrency limits.
4. Normalize all records to one job schema.
5. Validate essential fields and original URLs.
6. Apply moderation, freshness, country, work-mode and experience constraints.
7. Deduplicate by source-native identity, then canonical title + employer + city/country; preserve distinct requisitions in different cities.
8. Score and classify matches.
9. Merge public listings and verified employer listings through the same ranking/eligibility pipeline.
10. Persist/refresh eligible records and return stable server-side pages with diagnostics.

Do not fetch every provider again when the candidate changes page. Prefer a short-lived search snapshot/cursor or a stable cached index and deterministic sort. Remove fixed two-page/200-result truncation as the index grows. Page size 10/20/50 is a presentation preference, not a cap on searchable inventory.

## 6. Employer listings

Employer jobs must use the same relevance, location, work-mode, deduplication and pagination rules as external listings. Publicly visible employer jobs must continue to require both published status and a verified organization. Candidate data and private employer data must not be exposed through the public search path.

## 7. Free and paid boundaries

Free:
- unlimited job searches and title changes subject only to abuse protection;
- global/multi-country browsing and filters;
- result details and original apply links;
- no search quota consumption.

Existing five-opportunity allowance:
- applies only when the candidate explicitly saves or tracks a qualifying opportunity;
- never reset existing users' counters as part of search improvements.

Paid:
- AI tools and advanced subscriber features, with server-side subscription verification and AI cost controls.
- Search results must not be artificially hidden to force an upgrade.

## 8. Performance, reliability and observability

- Scheduled ingestion and incremental refresh where source terms allow.
- Cache normalized results; avoid repeated live fan-out for page navigation.
- Use bounded provider timeouts, response-size limits, concurrency controls and partial-success behavior.
- Stable deterministic sorting and cursor pagination.
- Track source success/failure, latency, freshness, country coverage, missing-field rates, broken URLs, duplicate rates, query-to-result yield and relevance feedback.
- Keep rate limits for abuse protection separate from monetization quotas; communicate temporary rate limiting clearly.
- Add automated tests for Arabic/English/German/French/Spanish aliases, false-positive occupation collisions, city-level deduplication, remote/hybrid/on-site separation, country expansion, pagination stability, and verified-employer visibility.

## 9. Delivery phases

### Phase A — Search quality and consistency
- Fix the frontend/employer mismatch so description and skill evidence is considered consistently.
- Unify employer and public job normalization and preserve apply URLs.
- Add transparent match categories and query expansion diagnostics.
- Add regression tests for role aliases, filters and deduplication.

### Phase B — Broad global discovery
- Multi-country/region selection.
- Bounded multilingual query fan-out.
- Candidate-approved progressive broadening.
- More approved employer ATS and government feeds, with source coverage reporting.

### Phase C — Scale and stable browsing
- Search snapshots/cursors and stable server-side pagination beyond arbitrary result caps.
- Scheduled ingestion, incremental refresh and quality monitoring.
- Unified employer/public result ranking and pagination.

### Phase D — Relevance learning
- Optional candidate feedback (relevant/not relevant).
- Explainable personalization based on explicitly provided career profile data.
- Evaluate ranking changes offline before enabling them.

## 10. Release gates

A phase is not complete until:
- static and runtime syntax checks pass;
- search regression tests pass;
- Arabic and English UI labels are present for newly exposed controls;
- no production quotas, subscription entitlements, employer RLS, or user data are changed unintentionally;
- preview deployment is inspected and smoke-tested;
- backend changes are tested against a staging function before production deployment.


## 11. Implementation log — 2026-12-04

Development-branch changes now in place:
- Added this approved strategy as the canonical product/engineering reference.
- Added multi-country search input using semicolon or vertical-bar separators (example: `Germany; France; UAE`); the frontend fans out one bounded request per country (maximum five) so it remains compatible with the currently deployed Edge Function, while the development backend also supports multi-country matching in a single request. Worldwide remains an explicit broad scope.
- Country-specific source adapters now activate when their country is one of the selected countries, rather than only when it is the sole selected country.
- Verified-employer matching now considers title and skills first, then description as lower-confidence evidence; this avoids dropping relevant employer listings whose job title differs from the candidate's search phrase.
- Added static regression guards for multi-country behavior and employer description scoring.

Not yet released:
- These changes are on `unified-template-integration` only. A Vercel preview is being built from the latest development commit.
- The Supabase Edge Function change has **not** been deployed to production. The current Vercel preview therefore still calls the existing production Edge Function until a staging function is available or a separate production deployment is explicitly approved.
- Stable cursor/search-snapshot pagination, candidate-approved progressive broadening UI, multi-result categories, expanded source coverage and scheduled ingestion remain subsequent phases. They are not represented as completed.


## 12. Zero-result guest search correction — 2026-12-04

- Guest preview is an access state, not a search-result filter. It must never be presented as the reason zero jobs were returned.
- The frontend now reports zero matches independently of sign-in state and explicitly says registration does not unlock additional search results. Registration is only needed for full details and original apply links.
- Zero-result views now show a concise source-health diagnostic based on returned source diagnostics and warnings.
- Backend relevance now accepts exact approved role aliases in the job description at a deliberately low score, below title and skills evidence. Generic token matching can also use description evidence at a low weight while requiring all meaningful query terms to be present and retaining the existing role-family exclusions.
- Production Edge Function is still v134. The backend matching change remains on the development branch and must be deployed to a staging function or explicitly approved production release before live search can benefit from it.
- The Vercel deployment API has reached its daily free deployment quota (402, retry after 24 hours). The new frontend commit is saved in GitHub but could not receive a fresh preview deployment in this window.
