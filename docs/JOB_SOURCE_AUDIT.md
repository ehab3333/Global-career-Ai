

## Additional official-source discoveries — 2027-01-01

### Norway — NAV / Arbeidsplassen

The old NAV `public-feed` repository is explicitly archived and its old API is deprecated; the repository says it was discontinued from 2025-05-01 in favor of the newer `stilling-feed` event feed. The old feed required a Bearer JWT, and the public token described in that archived README is expired/rotated; do not reuse or hardcode it. Treat NAV as **approval/credentials and current-feed documentation review required**, not as a currently tested anonymous feed. The newer feed should be evaluated from its maintained official documentation before any request.

References:
- https://github.com/navikt/pam-public-feed
- https://navikt.github.io/pam-stilling-feed/

### Norway — Jobbnorge Public API

A public Swagger/OpenAPI page is discoverable at `https://publicapi.jobbnorge.no/swagger/index.html`. Its documented operations include GET job listings, job count, suggestions, categories, counties and employer data. This is a promising official/public API lead, but this run did not validate its terms, authentication/rate limits, live JSON payload, original application URLs or reuse permission. Classification: **discovery / not yet approved or tested**; do not integrate until those gates pass.

Reference: https://publicapi.jobbnorge.no/swagger/index.html

### Sweden — clarified official open-data access

Arbetsförmedlingen's official portal states that open data and open APIs are free for anyone to use. The JobStream dataset is public, CC0, requires no API key or registration, and provides current ads plus change events; its dataset page explicitly describes snapshot/stream synchronization and unpublishing/update events. The official JobStream Swagger lists snapshot, stream and Atom feed endpoints. This is a strong documented integration candidate for the existing Sweden Platsbanken data, not a separate duplicate source. The JobStream API host returned no readable body in this web inspection, so no live payload or HTTP success is claimed in this update.

References:
- https://arbetsformedlingen.se/other-languages/english-engelska/about-the-website/apis-and-open-data
- https://data.arbetsformedlingen.se/dataservice/jobstream/
- https://jobstream.api.jobtechdev.se/

# Current audit update — 2026-12-07 15:41 Africa/Cairo

## Current production and repository verification

- Supabase Edge Function `smooth-endpoint`: **version 157, ACTIVE**.
- `verify_jwt=false` (current deployment metadata).
- Deployed `index.ts`: **54,983 characters**; GitHub default-branch `supabase/functions/smooth-endpoint/index.ts`: **54,983 characters**; exact string comparison: **MATCH**.
- GitHub blob SHA: `1d51f8ed7c06754fca458299af6b4686865244a7`.
- No Edge Function code or deployment setting was changed in this audit.
- Important: the old version-77/78/149 notes below are historical snapshots, not current production truth. Use this section for the 2026-12-07 state.

## Current source registry snapshot

Read-only query of `public.job_sources` returned **110 records**:

| sync_status | source_class | enabled | records |
|---|---|---:|---:|
| active | official_government_portal | yes | 5 |
| active | third_party_aggregator | yes | 1 |
| connected | public_job_api | yes | 6 |
| approval_required | employer_career_site | no | 11 |
| approval_required | public_job_api | no | 1 |
| approval_required | third_party_aggregator | no | 1 |
| approval_required | unknown | no | 18 |
| discovery | third_party_aggregator | no | 1 |
| discovery | unknown | no | 66 |
| **Total** | | | **110** |

Therefore there are **12 enabled records**, **6 connected records**, **31 approval_required records**, and **67 discovery records**. Administrative status is not proof of live endpoint health or republication permission. The detailed registry rows remain below and must be individually resolved; do not treat unknown/discovery rows as approved integrations.

## Current stored job/link health snapshot

Read-only grouping of `public.jobs` by `source_name`, restricted to active rows, returned **2,593 active rows across 18 source names**. Of these, **2,521** are marked `reachable`, **38** are marked `not_found`, and **34** have another/unverified link state. **537** active rows have no country value. These are stored database states, not a live recheck of every URL.

| Source | Active jobs | Reachable | Not found | Missing country |
|---|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 1,220 | 13 | 163 |
| Jobicy | 452 | 429 | 23 | 151 |
| Himalayas | 375 | 371 | 0 | 161 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 |
| YubHub | 78 | 71 | 1 | 30 |
| Sweden Platsbanken | 77 | 63 | 1 | 0 |
| USAJOBS | 63 | 63 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 2 |
| Remote OK | 40 | 40 | 0 | 6 |
| Hilton Careers | 29 | 29 | 0 | 1 |
| Lever - Spotify | 25 | 24 | 0 | 1 |
| Accor Careers | 25 | 25 | 0 | 25 |
| Germany Karriere.NRW Open Data | 9 | 6 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 |
| Ashby - Goodie AI | 1 | 1 | 0 | 0 |

The above table is a point-in-time grouping, not proof that every source has a direct adapter in the current search function. Job records may have been imported by separate sync/ingestion paths. Do not infer live source invocation from a nonzero database count.

## Current Edge Function integration-path review

The current v157 source code was read in full. Its direct external search adapters include:
- Supabase RPC `search_jobs_unified` for stored jobs;
- Remotive;
- Arbeitnow;
- Jobicy;
- USAJOBS (when its search condition is met).

The current search handler also uses `Promise.allSettled` for source failure isolation. The implementation defines a per-instance concurrency cap of 4 external source fetches, an 8 MiB response cap, and a 10-second fetch timeout. The concurrency cap is per running Edge Function instance, not a globally coordinated distributed limit.

The registry contains additional providers (for example Platsbanken, JobAd Links, Marriott, Hilton, Accor, Ashby, Greenhouse, and ECYL) but their presence does not mean they are all called directly by this search handler. Trace each separate sync/ingestion function before claiming its production path.

## Fresh endpoint check performed in this run

**Arbeitnow** — direct public endpoint `https://www.arbeitnow.com/api/job-board-api` opened successfully on 2026-12-07 and returned HTTP-success JSON (`application/json`) with a non-empty `data` array. Inspected records contained `slug`, `company_name`, `title`, `description`, `location`, `created_at`, `remote`, and canonical listing `url` values under `www.arbeitnow.com/jobs/...`. This is a fresh endpoint/schema/listing/link pass for the source. Preserve the returned canonical Arbeitnow URL as the apply/source destination; do not replace it with an inferred employer URL. Commercial terms/attribution and freshness requirements still govern use.

**U.S. DOL SeasonalJobs** — official feeds landing page opened successfully and explicitly states that third-party job-search websites/intermediaries may extract/index its feeds for advertising to U.S. workers; feeds update daily. The three linked JSON resources are ZIP downloads for H-2A job orders, H-2A applications and H-2B applications. The landing page was last updated 2026-12-06 7 PM. Attempts to open the ZIP resources from this inspection environment failed, so no feed payload/schema/job/apply-link validation was completed. Classification: **documented feed/reuse route, technical test NOT PASSED**; keep disabled until ZIP content is validated through an approved runtime.

**Jobicy** — official public API fair-use rules allow use in the platform's own product without individual permission, require Jobicy attribution and preservation of its canonical listing URL, require no more than one request/second/IP, and say not to poll more often than hourly. An API key can expose original employer application URLs; free responses should retain Jobicy listing URLs. Official documentation reviewed this run, but direct API request was not accessible via this web inspection channel. Current live HTTP test: **not repeated / not passed in this run**. Existing code uses the public endpoint; ensure the request cadence and source-link semantics comply.

**Himalayas** — official API terms reviewed 2026-12-07. Public API is available without a key; own-site/job-board display is allowed without prior approval, but every Apply action must use the API's `applicationLink` unchanged, the page must visibly credit/link Himalayas, and listings must not be passed to other job boards/aggregators (including feeds or JobPosting structured data). Expired jobs must be removed. Direct API endpoint was inaccessible via this inspection channel; current live HTTP test: **not repeated / not passed in this run**. The 375 stored records and their link-health states do not establish current API validity or compliance with the mandatory `applicationLink` field.

**Remotive** — official API terms allow sharing listings onward only subject to the stated restrictions: retain the Remotive listing URL and visible source credit, and do not submit the jobs to third-party job websites/aggregators. Its API results are delayed by 24 hours. Direct API endpoint was inaccessible via this inspection channel; current live HTTP test: **not repeated / not passed in this run**. Confirm the platform's display flow links to Remotive and does not syndicate Remotive listings to third-party job boards/Google Jobs/LinkedIn Jobs.

**Spain ECYL and DOL ZIP feeds** — official documentation/landing page is evidence of a machine-readable distribution method, not a completed live payload test in this run. ECYL endpoint returned an access error in the inspection channel; no successful payload test is claimed. The DB currently contains 4 ECYL active rows, but those records do not substitute for endpoint validation.

## New/clarified official-source legal classification

- **France Travail (France): approval/access required.** The official data.gouv service page currently says its job-offer API is no longer exposed on france-travail.io while distribution/reuse arrangements are reviewed, following automated use that did not respect reuse terms. Organizations needing access must request it through France Travail's official contact channel. Do not use unofficial mirrors or scrape as a workaround.
- **Germany Bundesagentur für Arbeit / HR-BA XML:** not a general anonymous public feed. Official terms explain that employers may opt to publish their vacancies to third-party platforms with which BA has an HR-BA XML interface agreement, and the employer selects/consents to participating partners. Classify as **approval/partner agreement required**, not open API.
- **Sweden Arbetsförmedlingen:** its official open-data portal says open data/APIs are free for anyone, while Partner APIs have separate eligibility/terms and require a request. JobStream is the relevant public open-data transport for current/historical Platsbanken ads; treat it as an alternative bulk/incremental transport for the existing Platsbanken source, not a separate duplicate source. The separate employer posting API is not a read feed and requires supplier registration/client credentials and employer consent.
- **Karriere.NRW (Germany, North Rhine-Westphalia):** the official developer page distinguishes the authenticated internal ATS API from the freely accessible Open.NRW data interface. Open data is under Datenlizenz Deutschland – Namensnennung 2.0; attribution and licence/source note are required. The DB has 9 active rows under this source, but the current run did not repeat a fresh endpoint payload test.
- **Himalayas:** own-site commercial display is permitted under its API terms, but not redistribution to third-party job boards. Use `applicationLink` unchanged and visible source attribution.
- **Remotive:** API sharing is permitted under its stated attribution/link-back and no-third-party-job-board restrictions; delayed 24 hours. Do not treat it as unrestricted feed redistribution.
- **Jobicy:** own-product integration is permitted under published fair-use rules; retain canonical Jobicy URL/attribution for public API, obey 1 request/second/IP and hourly polling maximum.
- **Ashby/Lever/Greenhouse public board endpoints:** endpoint visibility is not blanket republication permission. Each board remains employer-specific; preserve original employer apply links, honor listing visibility, and obtain permission or documented terms before enabling a bulk third-party feed.

References reviewed:
- Sweden official APIs/open data: https://arbetsformedlingen.se/other-languages/english-engelska/about-the-website/apis-and-open-data
- Sweden Platsbanken API docs: https://platsbanken-api.arbetsformedlingen.se/swagger-ui/index.html
- France Travail API status: https://www.data.gouv.fr/dataservices/api-offres-demploi
- Germany BA terms: https://www.arbeitsagentur.de/en/terms-of-use
- Karriere.NRW Open.NRW/API and licence: https://developer.karriere.nrw/
- DOL SeasonalJobs feeds: https://seasonaljobs.dol.gov/feeds
- Himalayas API terms: https://himalayas.app/terms
- Remotive API: https://remotive.com/remote-jobs/api
- Jobicy fair use: https://jobicy.com/jobs-rss-feed

## Security and completion blockers

- Production currently reports `verify_jwt=false`. The deployed function source uses a Supabase service-role client internally. This is not by itself proof of an exploitable vulnerability, but the public entry point requires a documented security review (caller authorization model, server-side validation, abuse/rate limiting, and safe exposure of privileged RPC results) before changing auth settings or adding sources.
- No authorized end-to-end authenticated website invocation/JWT was available in this run.
- No deployment was performed; the exact v157 GitHub/production match was preserved.
- No job-source registry rows, job records, user accounts, quotas, or subscriptions were modified.
- Remaining inventory: inspect all **67 discovery** rows individually, reconcile **31 approval_required** rows with written permissions, validate each new/legacy endpoint through an approved runtime, audit duplicate identity/freshness/country/language/remote/apply links, and trace separate sync functions before claiming every DB source is part of production search.

**Change log 2026-12-07:** documentation-only update. No source was enabled/disabled, no job was inserted/deleted, and no production code or database data was changed.

---

> **Historical snapshot notice (2026-12-06):** This audit's detailed registry counts and Edge Function versions describe the 2026-12-03 state and are not current production values. The current production function/version inventory and the 2026-12-06 search root-cause repair are recorded in `../SUPABASE_PRODUCTION_SYNC.md`. Do not use the historical version numbers below as deployment truth.

# Global Career AI — Job Source Audit & Integration Register

**Audit date:** 2026-12-03  
**Production function:** `smooth-endpoint` v78 (ACTIVE, `verify_jwt=true`)  
**Repository:** `ehab3333/Global-career-Ai`  
**Supabase project:** `wnmyermxwujdgfqmlngx`

## Purpose and safety rules

This register distinguishes a public careers page from a documented machine-readable feed, and a successful HTTP response from a source that actually returns valid, usable jobs. A public endpoint is not, by itself, permission for commercial republication. Preserve the original employer application URL, source attribution, publication date, location/eligibility and source language. Never bypass authentication, CAPTCHA, robots restrictions, rate limits, or access controls. Never submit applications on behalf of users.

A source may be enabled in the registry while still being in `discovery`; this does **not** mean it is production-validated. Do not promote it to `connected` or `active` until its endpoint, schema, listings, apply links, freshness and reuse terms are checked.

## Production code integrity

- Supabase reports `smooth-endpoint` version 77 as `ACTIVE`.
- `verify_jwt=true` remains enabled.
- The complete deployed `index.ts` matched the default-branch GitHub file byte-for-byte after v78 deployment (81,239 characters).
- The deployed code includes bounded source-fetch concurrency, an 8 MiB per-source response limit, streaming JSON reads, per-source failure isolation, explicit commercial-approval blocking, exclusion of known broken application URLs, and a backward-compatible `source_diagnostics` response field reporting `jobs_found`, `no_usable_jobs`, `request_failed`, `invalid_response`, and `approval_required` with fetched/normalized counts.
- No authenticated end-to-end search invocation was available to this audit session. Do not claim a live website search passed after v77 until one is recorded.

## Source registry snapshot

Database snapshot: **87 source records**.

| Registry group | Count | Interpretation |
|---|---:|---|
| Public/general APIs marked connected | 3 | Arbeitnow, Jobicy, Remote OK |
| Remote/search feeds marked connected | 2 | Himalayas, YubHub |
| Employer ATS feeds marked connected | 1 | Lever — Spotify |
| Government portals marked active | 2 | USAJOBS, Sweden Platsbanken |
| Ashby employer boards in discovery | 11 | Employer board slugs are registered; each feed still needs direct validation and reuse review |
| Employer careers pages in discovery | 3 | Accor, Hilton, Marriott; no verified approved feed in this snapshot |
| Government portals in discovery | 58 | Portal inventory only; no live ingestion implied |
| Sources marked approval_required | 6 | Includes Stripe, Canada Job Bank, France Travail, Finland, Japan Hello Work and Norway NAV |
| Other discovery record | 1 | Ashby API family placeholder |

The counts above are registry states, not counts of successful live integrations. The enabled flag alone is not a readiness signal.

## Recent database job snapshot

These are active rows in `public.jobs` at audit time; `seen_24h` is based on `last_seen_at`.

| Source name in jobs | Active jobs | Seen in last 24h |
|---|---:|---:|
| Arbeitnow | 1,110 | 1,033 |
| Jobicy | 392 | 98 |
| Sweden Platsbanken | 49 | 49 |
| YubHub | 44 | 44 |
| USAJOBS | 26 | 26 |
| Himalayas | 22 | 22 |
| Greenhouse — Stripe | 7 | 7 |
| Remote OK | 5 | 5 |
| Ashby — Deepgram | 3 | 3 |
| Ashby — Vetcove | 2 | 2 |
| Ashby — Goodie AI | 1 | 1 |

Important: Stripe is approval-blocked by the registry and must not be treated as an approved commercial source. Previously cached Stripe jobs are excluded from search while approval is required. The 11 Ashby records in discovery should not be described as 11 successful feeds; only three of those had current jobs in this snapshot.

### Application URL audit snapshot

The database snapshot showed 121 jobs with `apply_link_status='reachable'`, one `not_found` (YubHub), and a much larger group with no link check recorded in the earlier audit. A missing check is **unknown**, not valid. Continue verifying links with bounded, low-rate checks and do not mark all untested links as reachable. Preserve employer-hosted apply links and avoid following redirects to unrelated domains without review.

## Direct public endpoint checks completed in this audit

| Endpoint | Observed result | What it proves | What it does not prove |
|---|---|---|---|
| `https://api.lever.co/v0/postings/spotify?mode=json` | Public JSON response retrieved; job objects included original `hostedUrl` and `applyUrl` fields | Spotify's Lever public postings endpoint responds and exposes structured postings | It does not prove the deployed Edge Function currently ingests the response or that Spotify grants every form of commercial republication |
| `https://api.ashbyhq.com/posting-api/job-board/linear` | Public JSON response retrieved; `jobs` objects included `isListed`, `jobUrl`, `applyUrl`, `publishedAt`, description fields | Linear's Ashby board endpoint responds and contains structured listings | It does not prove all Ashby boards work, nor grant blanket commercial republication rights |
| USAJOBS developer/API documentation | Official API docs and terms retrieved | Public vacancy data is available under published API terms; API key registration is required | It does not replace keeping the project's own credentials secure or linking to each official announcement |
| EURES | Official EURES help page confirms daily vacancy updates and imported national vacancy data | The portal is a valuable official discovery destination | The reverse-engineered API notes found online are not official API authorization; do not ingest through an undocumented endpoint without confirmation |
| New Zealand jobs.govt.nz | Official portal says RealMe login is needed for applications and some jobs redirect to agency portals | Official portal is suitable as a verified destination for applicants | No public third-party ingestion feed was validated in this audit |

## Official references

- USAJOBS API access and terms: https://developer.usajobs.gov/apirequest/
- USAJOBS Search API reference: https://developer.usajobs.gov/api-reference/get-api-search
- OPM Developer Center: https://www.opm.gov/developer/
- Ashby Public Job Posting API: https://developers.ashbyhq.com/docs/public-job-posting-api
- Lever Postings API: https://github.com/lever/postings-api
- EURES help and vacancy update information: https://eures.europa.eu/eures-services/help-and-support_en
- New Zealand government jobs portal: https://jobs.govt.nz/portal/about.html
- Canada Job Bank: https://www.jobbank.gc.ca/jobsearch/
- Marriott Careers: https://careers.marriott.com/jobs
- Accor Careers: https://careers.accor.com/jobs
- Hilton Careers: https://jobs.hilton.com/

## Government portal inventory (discovery unless stated otherwise)

The following portals are registered as candidates. Registration does not mean there is an API, permission to republish, or a working adapter.

- United States — USAJOBS (**active**; federal vacancies only): https://www.usajobs.gov/
- Sweden — Platsbanken (**active**; JobTech API; preserve official listing links): https://arbetsformedlingen.se/platsbanken/
- Australia — APS Jobs; Workforce Australia: https://www.apsjobs.gov.au/s/ ; https://www.workforceaustralia.gov.au/individuals/jobs/search
- Austria — AMS Jobroom: https://jobs.ams.at/
- Belgium — Actiris, Le Forem, VDAB: https://www.actiris.brussels/ ; https://www.leforem.be/ ; https://www.vdab.be/vindeenjob/vacatures
- Brazil — SINE / Emprega Brasil: https://servicos.mte.gov.br/
- Bulgaria — Employment Agency: https://www.az.government.bg/
- Canada — Job Bank (**approval_required**): https://www.jobbank.gc.ca/jobsearch/
- Chile — Bolsa Nacional de Empleo; Empleos Públicos: https://www.bne.cl/ ; https://www.empleospublicos.cl/
- Colombia — Servicio Público de Empleo: https://www.serviciodeempleo.gov.co/
- Croatia — HZZ Burza rada: https://burzarada.hzz.hr/
- Czechia — Labour Office: https://www.uradprace.cz/
- Denmark — Jobnet: https://job.jobnet.dk/
- Egypt — CAOA Government Jobs; Egyptian Work Platform: https://jobs.caoa.gov.eg/Index.aspx ; https://egywork.labour.gov.eg/
- Estonia — Töötukassa: https://www.tootukassa.ee/en
- European Union — EURES (portal destination; undocumented API not approved): https://eures.europa.eu/
- Finland — Job Market Finland (**approval_required**): https://tyomarkkinatori.fi/en
- France — France Travail (**approval_required**): https://www.francetravail.fr/
- Germany — Bundesagentur für Arbeit Jobsuche: https://www.arbeitsagentur.de/jobsuche/
- Greece — DYPA: https://www.dypa.gov.gr/
- Iceland — Directorate of Labour: https://island.is/en/o/directorate-of-labour
- India — National Career Service: https://www.ncs.gov.in/
- Indonesia — Karirhub SIAPkerja: https://karirhub.kemnaker.go.id/
- Ireland — JobsIreland: https://jobsireland.ie/en-US/home
- Italy — Cliclavoro: https://www.cliclavoro.gov.it/
- Japan — Hello Work (**approval_required**): https://www.hellowork.mhlw.go.jp/
- Latvia — State Employment Agency: https://www.nva.gov.lv/en
- Lithuania — Užimtumo tarnyba: https://uzt.lt/en/
- Luxembourg — ADEM: https://adem.public.lu/en.html
- Malaysia — MYFutureJobs: https://www.myfuturejobs.gov.my/
- Mexico — Portal del Empleo: https://www.empleo.gob.mx/
- Netherlands — Werk.nl: https://www.werk.nl/
- New Zealand — jobs.govt.nz; Work and Income: https://jobs.govt.nz/portal/ ; https://www.workandincome.govt.nz/work/find-jobs/
- United Kingdom — Civil Service Jobs; DfE Teaching Vacancies; Find a Job: https://www.civilservicejobs.service.gov.uk/ ; https://teaching-vacancies.service.gov.uk/ ; https://www.gov.uk/find-a-job
- Norway — Arbeidsplassen NAV (**approval_required**; adapter exists but production credential/registration is pending): https://arbeidsplassen.nav.no/
- Pakistan — Overseas Employment Corporation: https://jobs.oec.gov.pk/
- Peru — Empleos Perú: https://www.empleosperu.gob.pe/
- Philippines — PhilJobNet: https://philjobnet.gov.ph/
- Poland — ePraca: https://oferty.praca.gov.pl/
- Portugal — IEFP Online: https://iefponline.iefp.pt/
- Romania — ANOFM: https://www.anofm.ro/
- Rwanda — Civil Service Recruitment Portal: https://recruitment.mifotra.gov.rw/
- Saudi Arabia — Jadarat: https://jadarat.sa/
- Singapore — MyCareersFuture: https://www.mycareersfuture.gov.sg/
- Slovakia — Employment Services: https://www.sluzbyzamestnanosti.gov.sk/
- Slovenia — Employment Service: https://www.ess.gov.si/en/
- South Africa — Department of Employment and Labour; DPSA Vacancy Circular: https://www.labour.gov.za/Vacancies/Pages/Vacancies-List.aspx ; https://www.dpsa.gov.za/newsroom/psvc/
- South Korea — Work24: https://www.work24.go.kr/
- Spain — Empléate: https://empleate.gob.es/empleo/
- Switzerland — Federal Jobs Portal: https://www.jobs.admin.ch/
- Türkiye — İŞKUR: https://www.iskur.gov.tr/
- UAE — Federal iRecruitment; Abu Dhabi TAMM; Dubai Careers: https://www.fahr.gov.ae/ ; https://www.tamm.abudhabi/ ; https://www.dubaicareers.ae/
- Vietnam — National Employment Exchange: https://vieclam.gov.vn/

## Employer ATS / careers inventory

### Current registered employer boards

- Lever — Spotify: https://jobs.lever.co/spotify — public postings endpoint returned JSON in this audit. Review Lever and employer reuse terms before adding more boards.
- Ashby boards: Constructor, Deepgram, Goodie AI, Hire Hangar, Hostinger, Linear, n8n, Perchwell, Reflow, Take In, Vetcove. These are individual employer boards, not a global Ashby feed. Use the official Ashby public posting API, retain only `isListed === true`, validate `jobUrl` and `applyUrl`, and test each board separately.
- Greenhouse — Stripe: public board endpoint is technically accessible in the adapter, but the registry blocks ingestion pending written commercial republication approval. Do not unblock based only on public endpoint availability.

### Hospitality employer career pages

- Marriott: https://careers.marriott.com/jobs
- Accor: https://careers.accor.com/jobs
- Hilton: https://jobs.hilton.com/

These are official candidate destinations. No public, authorized bulk ingestion API/feed has been validated here. Keep them as official links until a vendor/employer-approved machine-readable feed or written permission is confirmed. Do not assume an Oracle Cloud career-site endpoint is available for third-party commercial use merely because a page is public.

## ATS expansion candidates (not yet approved for production)

The following ATS vendors are useful discovery targets because they may expose employer-specific public postings feeds. Each employer board must be identified and tested separately, and vendor/employer terms must be reviewed before ingestion:

- Greenhouse — public Job Board API documentation: https://developers.greenhouse.io/job-board.html
- Lever — public Postings API: https://github.com/lever/postings-api
- Ashby — Public Job Posting API: https://developers.ashbyhq.com/docs/public-job-posting-api
- Workable, Recruitee, Personio, SmartRecruiters, Teamtailor, Workday, Rippling, Breezy HR — discovery only; do not implement based solely on third-party endpoint lists. Confirm official documentation, robots/access policy, rate limits, schema and commercial reuse permission first.

## Known code and data quality follow-ups

1. Extend `source_diagnostics` with HTTP status, duration, rejected count and concise error codes. A successful HTTP response with zero valid jobs is now explicitly labeled `no_usable_jobs`.
2. Keep the current `sources` field backward-compatible; add diagnostics separately so existing frontend code is not broken.
3. Verify the reason Spotify's live public Lever response did not appear in the previous database source-count snapshot; endpoint response was available during this audit, but app end-to-end ingestion was not verified.
4. Check all 11 Ashby boards individually; do not infer success from the Linear board test.
5. Reconcile USAJOBS naming: source registry name is `United States USAJOBS`, while stored jobs use `USAJOBS`. Use stable source identifiers rather than fuzzy display-name joins.
6. Reconcile per-source sync metadata: several public APIs have `last_sync_at=NULL` and `last_sync_count=0` despite recent jobs in `public.jobs`. Do not use these metadata fields as proof of freshness until the sync writer updates them.
7. Implement conservative link checking with per-domain rate limits, redirect validation, and a clear `unknown` state. Avoid false positives caused by temporary anti-bot responses.
8. Add duplicate detection across sources using normalized canonical URL, employer + title + location + posted date; preserve original source attribution for duplicates.
9. Add stale-job closure only after a source's full feed is successfully fetched and validated. Never close jobs merely because a source request failed or a paginated page was not fetched.
10. Add multilingual keyword expansion carefully: preserve the user's original query, search likely translations/synonyms, and rank by exact/semantic relevance without mixing countries or treating “remote” as a country.

## Release acceptance checklist

- [ ] Every source has a stable ID, owner, official source URL, terms URL, country/language coverage and integration class.
- [ ] Public endpoint returns HTTP success with valid JSON/XML/RSS schema and expected fields.
- [ ] At least one live job is normalized with valid title, employer, location/remote eligibility, description, publication date and official apply URL.
- [ ] Only published/listed jobs are ingested.
- [ ] Commercial reuse permission is documented or the source remains blocked.
- [ ] Per-source failures are isolated; one source cannot fail the whole search.
- [ ] Concurrency, response-size, timeout and rate limits are bounded.
- [ ] Duplicate and stale-job behavior is tested.
- [ ] Source diagnostics distinguish request success from useful job yield.
- [ ] Authenticated end-to-end search passes after deployment.
- [ ] GitHub and deployed Supabase code match exactly.
- [ ] No quota, subscription, account, or user data was changed.

## Current status

The v78 additive diagnostics patch is deployed and verified byte-for-byte against GitHub. Authenticated end-to-end website testing is still pending.

This is an auditable inventory and an initial validation record, **not a claim that all 87 registered sources have been integrated or tested**. Production-ready sources remain a much smaller subset. The next work is to implement the diagnostics, test the existing candidate feeds one by one, obtain credentials/approvals where required, and add new adapters only after their legal and technical acceptance checks pass.


---

## Production re-audit — 2026-12-04 15:19 Africa/Cairo

This section supersedes conflicting earlier snapshot statements above where explicitly noted.

### Live production identity and repository divergence

- Supabase Edge Function `smooth-endpoint`: **version 100**, `ACTIVE`, `verify_jwt=true` (retrieved 2026-12-04 15:19 Africa/Cairo).
- Deployed entrypoint size: **100,626 characters**; deployed SHA-256 reported by Supabase: `08360b176ce689e7dbfeb805e87bb83b0c2a32e6e9796fc2260d93f2c22c8bc0`.
- GitHub default-branch `supabase/functions/smooth-endpoint/index.ts`: **81,239 characters**, blob SHA `5de9a7bdce287428d54b1a33e7021265173adc75`.
- **The deployed v100 code does NOT byte-match the GitHub default-branch file.** The previous statement claiming a verified exact match is stale and must not be relied upon. No deployment was attempted in this run: replacing the live 100,626-character function with the older 81,239-character repository file would be unsafe.
- Both inspected versions contain the `source_diagnostics` concept, but feature parity and complete history have not yet been reconciled. Preserve the active v100 production function while reconciling source control. A full authenticated end-to-end invocation remains unavailable because no user JWT/invoke capability was provided.

### Current database snapshot

Read-only queries against `public.job_sources` and `public.jobs` returned:

- **110 registry records** (2 active government portals; 6 connected public APIs; 11 connected employer ATS/career-site records; 3 connected records with unknown source class; 18 approval-required; 70 discovery).
- **1,834 active job rows** across the following named sources at snapshot time:

| Stored source name | Active jobs | Seen in last 24h | Latest seen (UTC) |
|---|---:|---:|---|
| Arbeitnow | 1,136 | 104 | 2026-12-04 12:02 |
| Jobicy | 409 | 42 | 2026-12-04 12:02 |
| Himalayas | 87 | 87 | 2026-12-04 13:17 |
| YubHub | 75 | 66 | 2026-12-04 13:17 |
| Sweden Platsbanken | 49 | 49 | 2026-12-03 14:26 |
| USAJOBS | 32 | 32 | 2026-12-04 13:04 |
| Hilton Careers | 24 | 24 | 2026-12-04 13:17 |
| Remote OK | 8 | 8 | 2026-12-04 11:40 |
| Greenhouse - Stripe | 7 | 7 | 2026-12-03 16:19 |
| Ashby - Deepgram | 3 | 3 | 2026-12-03 16:19 |
| Ashby - Vetcove | 2 | 2 | 2026-12-03 16:19 |
| Lever - Spotify | 1 | 1 | 2026-12-03 21:25 |
| Ashby - Goodie AI | 1 | 1 | 2026-12-03 16:19 |

Counts are database records, not a fresh upstream fetch or proof of rights to republish. Current link-status distribution: reachable 1,242; not_checked 542; not_found 33; redirected 15; access_blocked 2. Do not present untested, redirected or blocked links as verified. The 33 not_found and 2 access_blocked links need exclusion/review under the existing safe policy; no rows were modified in this audit.

Registry metadata remains incomplete: several connected rows have `last_sync_at=NULL` and `last_sync_count=0` despite matching jobs in `public.jobs`. Sync metadata therefore cannot currently be treated as an accurate per-source health ledger. In particular, the 11 Ashby records are registered/enabled, but only Deepgram, Vetcove and Goodie AI have nonzero stored jobs in this snapshot; each board still needs its own current HTTP/schema/apply-link check. Constructor, Hire Hangar, Hostinger, Linear, n8n, Perchwell, Reflow and Take In have no corresponding nonzero source count in this snapshot.

### Classification rules and newly verified terms

| Source / family | Classification | Official source and conditions |
|---|---|---|
| USAJOBS | **Documented API/Feed** | Official API requires registered API key and prescribed headers. Public federal vacancy data is expressly reusable commercially under OPM terms; retain attribution, official announcement link and retrieval date, and do not imply government endorsement. https://developer.usajobs.gov/guides/terms-of-service and https://developer.usajobs.gov/guides/authentication |
| Sweden Platsbanken / JobTech | **Documented API/Feed** | Existing adapter and 49 active rows in snapshot. Keep source links and Swedish-language metadata; re-check current API contract and dataset licence on each material change. https://arbetsformedlingen.se/platsbanken/ |
| Arbeitnow, Jobicy, Remote OK, Himalayas, YubHub | **Public API/feed in current integration** | Database contains current active rows; this audit did not re-fetch every provider endpoint or establish blanket commercial republication permission. Keep each provider's attribution, link, freshness and rate limits. Official terms: https://www.jobicy.com/terms ; https://himalayas.app/terms ; https://remoteok.com/faq ; https://yubhub.co/api/ |
| Lever / Spotify | **Documented public employer-board API; reuse review** | Public endpoint previously returned JSON with hosted and apply URLs; current DB has 1 row. Board-specific feed, not global Lever search. https://github.com/lever/postings-api |
| Ashby employer boards | **Documented public employer-board API; reuse review** | API documented by Ashby, but every board must be tested separately; retain only listed postings and original job/apply URLs. One successful Linear check from the prior audit does not validate the other ten. https://developers.ashbyhq.com/docs/public-job-posting-api |
| Greenhouse / Stripe | **Requires written approval** | Endpoint availability is not permission. Keep ingestion blocked pending employer/vendor written commercial reuse permission. |
| Adzuna | **Requires licence/approval** | Official terms limit commercial use to a 14-day evaluation for coverage/quality/usability; ongoing revenue/lead-generating product requires written licence. Displayed ads require specified Adzuna branding/link. Do not activate without agreement. https://developer.adzuna.com/docs/terms_of_service |
| Careerjet free Job Search API | **Not permitted for this product's cached index model** | Terms prohibit storing job links/data, bulk extraction for independent job search services and AI/ML use; requires fixed outbound IP and referral model. A separate paid Job Data API is available for licensed commercial use, subject to price/contract. https://www.careerjet.com/partners/api/terms-and-conditions ; https://www.careerjet.com/recruiter/jobs-data-api |
| Workable | **Approval / employer token required for documented account API** | Official help describes API token generated by the employer's Super Admin with `r_jobs` scope; not a universal anonymous global feed. Only use an employer-provided token or a separately documented public widget with reviewed terms. https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page |
| Denmark Jobnet JobannonceService | **Requires onboarding/approval** | STAR describes a service for job-ad import/export by job portals, but new consumers must contact STAR and obtain technical documentation. Existing registry note names spoc@star.dk. No feed was invoked in this audit. https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice |
| Finland Job Market Finland | **Requires approval/credentials** | Official retrieval API requires KEHA activation, eligibility review, credentials and acceptance of API terms. https://tyomarkkinatori.fi/en/instructions-and-support/interfaces/interfaces-for-job-postings/terms-of-use-for-job-market-finlands-job-posting-apis |
| Norway NAV Arbeidsplassen | **Requires private consumer JWT** | Keep disabled until NAV registration and consumer credential/JWT are supplied. Do not attempt auth bypass. https://arbeidsplassen.nav.no/vilkar-api |
| Japan Hello Work | **Requires approved-provider access** | External XML provision is restricted to approved employment-information service organizations and credentials. https://www.hellowork.mhlw.go.jp/ |
| EURES | **Official portal links only pending formal interface permission** | Do not use reverse-engineered endpoints as an approved commercial feed. https://eures.europa.eu/ |
| Canada Job Bank | **Official portal links / partner approval pending** | No verified self-service public API/feed in this audit; retain official search destination until a formal partner feed and terms are confirmed. https://www.jobbank.gc.ca/jobsearch/ |
| Marriott and Accor | **Official application links only until feed terms are validated** | Public careers destinations do not alone establish authorization for bulk commercial reuse. Hilton has 24 stored active jobs, but its Oracle-hosted endpoint's reuse terms also need written/vendor review before treating it as fully cleared. https://careers.marriott.com/jobs ; https://careers.accor.com/jobs ; https://jobs.hilton.com/ |

### ATS expansion: what is and is not established

Official vendor documentation is stronger evidence than third-party endpoint catalogues. Greenhouse, Lever and Ashby have public job-board/posting API documentation. Workable's official account API requires an employer-issued token. A third-party ATS endpoint roundup is useful for candidate discovery only; it does not grant reuse rights or prove the vendor supports an endpoint as a stable public API. Do not automatically add SmartRecruiters, Recruitee, Personio, Teamtailor, Workday, Rippling, Breezy HR or BambooHR from third-party snippets. Identify employer board, obtain vendor/employer terms, and test one board at a time before activation.

Third-party discovery reference (not legal authorization): https://github.com/Mersetti/ats-job-board-apis

### Work completed in this run and remaining blockers

- Re-read the GitHub audit register and current GitHub Edge Function file.
- Retrieved the complete active Supabase function metadata and confirmed v100 is active with JWT verification still on.
- Compared deployed and GitHub function lengths and established a **material source-control divergence**. No production code was overwritten or deployed.
- Queried current registry, job counts/recency and application-link states read-only. No jobs, source flags, quotas, subscriptions or user data were changed.
- Researched official current terms for USAJOBS, Adzuna, Careerjet and Workable, plus STAR Jobnet service onboarding. The links above are source documentation, not endpoint test claims.
- No authenticated end-to-end search was run. No new provider endpoint was promoted based solely on web availability.

**Required before declaring the source file/code audit complete:**
1. Reconcile the 100,626-character deployed v100 entrypoint with the 81,239-character GitHub default-branch file using the full deployed code as the production baseline; inspect commit history and all function dependencies before any write.
2. Obtain a valid, short-lived user JWT or a safe authorized test invocation path for authenticated end-to-end tests. Do not request or store the user's password.
3. Obtain written approval/licence or vendor credentials for blocked providers (Adzuna, Careerjet paid feed, NAV, Finland, Jobnet, EURES/Job Bank partner access, Stripe, etc.).
4. Verify per-board HTTP status, response schema, listed/open status, original application URL and country/language/remote eligibility for each Ashby/ATS board.
5. Repair sync metadata recording so `last_sync_at` and `last_sync_count` accurately represent completed validated fetches, not merely database rows.
6. Audit all remaining government discovery rows individually. Their presence in the 110-row registry is not proof of an API, legal reuse or a tested integration.



---

## 2026-12-05 automated audit update (15:44 Africa/Cairo)

### Production code reconciliation — verified in this run

- Supabase Edge Function `smooth-endpoint`: **ACTIVE, version 138**.
- Entrypoint `index.ts` in Supabase and GitHub was fetched in full and compared byte-for-byte: **exact match**.
- Both copies contain **85,103 characters**. GitHub blob SHA: `4e76ab73b5aac5ef56796fdb2d4a2c6195212ecd`. Supabase deployment digest: `f6777a29f371cc574c22d91db2fd523a8e32d039ba7cdd8805f2ecc6b0c72198`.
- Important configuration finding: the currently active deployment reports `verify_jwt=false`. This differs from the earlier v100 snapshot recorded in the prior audit (which reported `verify_jwt=true`). No deployment/configuration change was made. Review this security setting deliberately before any future deployment; do not infer that the older v100 configuration is still current.
- No source code was deployed or changed in this run.

### Current registry snapshot

Read-only query of `public.job_sources`:
- Registry rows: **110**
- Enabled rows: **11**
- `connected`: **6**
- `approval_required`: **32**
- `discovery`: **67**
- The status buckets above account for 105 rows; the remaining 5 rows have other/null status values and must be retained and classified individually. A registry row or enabled flag is not proof of a validated successful feed.
- The registry schema includes country_code, integration_method, source_url, terms_url, is_enabled, sync_status, last_sync_at, last_sync_count, source_class, source_identity_status, source_review_note and source_reviewed_at. Several records still have null sync timestamps/counts; those fields cannot be treated as a successful-run history.

### Live public endpoint checks in this run

| Source / endpoint | HTTP and payload evidence | Jobs / apply URLs | Classification |
|---|---|---|---|
| Ashby public board — Linear: https://api.ashbyhq.com/posting-api/job-board/linear | HTTP 200; JSON object with jobs array; fields include id, title, publishedAt, isListed, jobUrl and applyUrl | Multiple returned postings; original Ashby job and application URLs present. Payload includes old publication dates, so freshness/closure must be checked before activation. | Public documented endpoint is technically validated for this board. Public exposure must honor listed-only rules; unlisted postings must not be displayed. Reuse terms still require employer/vendor review. |
| Lever public postings — Spotify: https://api.lever.co/v0/postings/spotify?mode=json | HTTP 200; JSON array; records include id, text, createdAt, country, workplaceType, hostedUrl and applyUrl | Multiple postings with original Lever-hosted and apply URLs. | Technically validated for this board only; confirm current vendor/employer reuse terms and keep per-board integration. |
| Jobicy public API: https://jobicy.com/api/jobs?count=5 | Web retrieval returned an access/internal error; no HTTP success or payload validation was available through this test channel. | Not counted as a new successful test in this run. | Existing integration remains in registry; this run did not revalidate it. Official documentation states public API access, commercial product/job-board use, source attribution, canonical source URL preservation, caching, and a minimum one-hour interval between sync passes. Follow current documented limits and retry-after on 429. |

Ashby API documentation: https://developers.ashbyhq.com/reference/jobpostinglist — it explicitly says unlisted postings should not be publicly displayed and recommends `listedOnly=true` for public exposure. Do not confuse this authenticated management API permission model with the public per-board posting endpoint.

Jobicy documentation and fair-use rules:
- https://jobicy.com/jobs-rss-feed
- https://github.com/Jobicy/remote-jobs-api
The repository code license does not transfer ownership of third-party job data. Public-feed attribution and original Jobicy URLs must be preserved. Do not poll more frequently than the published schedule permits.

Arbeitnow terms: https://www.arbeitnow.com/terms/ — the API is supplied as-is and may be revoked; the terms require a backlink to Arbeitnow.com. Preserve source attribution and original application URL.

### Database jobs snapshot

Read-only grouping by `source_name,status`, ordered by row count, returned the following active-status rows (snapshot at query time; counts are stored records, not fresh API-test counts):

| Source | Active rows | Apply URL reachable | Not found | Latest last_seen_at (UTC) |
|---|---:|---:|---:|---|
| Arbeitnow | 1,233 | 1,197 | 13 | 2026-12-05 13:32 |
| Jobicy | 452 | 417 | 23 | 2026-12-05 13:33 |
| Himalayas | 375 | 367 | 0 | 2026-12-05 13:32 |
| Sweden JobAd Links | 116 | 116 | 0 | 2026-12-04 16:34 |
| YubHub | 78 | 71 | 1 | 2026-12-05 11:15 |
| Sweden Platsbanken | 77 | 63 | 1 | 2026-12-04 16:34 |
| USAJOBS | 63 | 63 | 0 | 2026-12-05 09:27 |
| Marriott Careers | 54 | 54 | 0 | 2026-12-04 13:54 |
| Remote OK | 40 | 24 | 0 | 2026-12-05 13:32 |
| Hilton Careers | 29 | 29 | 0 | 2026-12-04 13:54 |
| Lever - Spotify | 25 | 10 | 0 | 2026-12-05 13:32 |
| Accor Careers | 25 | 25 | 0 | 2026-12-04 13:54 |
| Germany Karriere.NRW Open Data | 9 | 6 | 0 | 2026-12-04 20:17 |
| Greenhouse - Stripe | 7 | 0 | 0 | 2026-12-03 16:19 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 2026-12-04 16:22 |
| Ashby - Deepgram | 3 | 3 | 0 | 2026-12-03 16:19 |
| Ashby - Vetcove | 2 | 2 | 0 | 2026-12-03 16:19 |
| Ashby - Goodie AI | 1 | 1 | 0 | 2026-12-03 16:19 |

These 18 groups total 2,593 active rows; 2,452 are marked reachable and 38 not_found in this displayed subset. Other sources/statuses may exist outside this top-30 grouped query. Reachable means the stored link-check status, not a guarantee that the vacancy remains open today. Greenhouse - Stripe currently has 7 active rows but zero apply URLs marked reachable; keep its approval gate and do not expose those rows until authorization and link validation are resolved.

### Outstanding source classification / safety work

- Do not activate the 32 approval-required records until the required employer/vendor permission, partner agreement, API key or documented licence is obtained.
- Keep employer career pages such as Marriott, Hilton and Accor in the “official application links only” category unless a documented feed/API and reuse permission are established. The existence of a public career page is not a scraping licence.
- Keep Ashby and Lever as employer-board-specific integrations. Validate each board independently; do not infer that one tested board validates every board slug. Exclude unlisted jobs and preserve the employer's original job/apply URLs.
- Jobicy is a documented public API suitable for job discovery products under its current fair-use rules, but public API listings may use a source URL rather than a direct ATS apply URL. The optional commercial API has different access/cost behavior; do not call it without an approved key and budget.
- Arbeitnow API usage requires backlink/source attribution under its current terms.
- Government discovery records remain unapproved until official API/feed documentation and reuse terms are verified individually. Do not use unofficial reverse-engineered endpoints as production integrations.
- The current production function was reconciled with GitHub, but this run did not execute an authenticated end-to-end user search, TypeScript/Deno test suite, all 110 endpoint probes, full apply-link recheck, or complete duplicate/freshness/country/language/remote audit.

### Required access / next gates

1. A short-lived authorized user JWT or an approved authenticated invocation path is required for an end-to-end search test. Do not send passwords or service-role secrets.
2. Obtain vendor/employer approval and credentials where the source is classified approval_required.
3. Review why the live function currently reports `verify_jwt=false`; no change was made in this audit.
4. Continue source-by-source testing of all remaining discovery and employer-board records, recording actual HTTP status, payload schema, valid jobs, original application URLs, country/work mode, count, and timestamp before changing any source status.
5. Run a full link recheck and duplicate/freshness analysis before treating stored active rows as currently valid vacancies.

**No database rows, job records, user data, quotas, subscriptions, source enablement flags, or Edge Function code/configuration were modified in this audit.**


### Additional live endpoint validation — 2026-12-05

**Arbeitnow public API** — `https://www.arbeitnow.com/api/job-board-api`
- Opened successfully as HTTP 200 with JSON content type.
- Payload shape validated: top-level `data` array; sample entries contain `slug`, `company_name`, `title`, `description`, `remote`, `url`, `tags`, `job_types`, `location`, and `created_at`.
- Sample records include canonical Arbeitnow listing URLs and visible descriptions; this endpoint's `url` is the source job page, not proof of a direct employer ATS apply URL. Preserve it as the source URL and never relabel it as an employer application URL.
- The response included German-language and English-language descriptions, Germany locations, and a remote field. Country must be derived conservatively; this feed is strongly Germany-focused and should not be treated as worldwide simply because remote=true.
- Terms require a backlink to Arbeitnow and allow API use on an as-is basis subject to revocation: https://www.arbeitnow.com/terms/
- Result: **technical API test passed** for the public endpoint; commercial redistribution must continue to honor attribution and source-link requirements. This does not constitute a new sync or prove the entire stored dataset is fresh.

The three live endpoints positively validated during this audit are therefore Arbeitnow (general public job feed), Ashby Linear (employer board), and Lever Spotify (employer board). Jobicy remains documented as a permitted public API under its current published rules, but the direct HTTP test from this run could not be completed through the available retrieval channel and is not counted as a fresh test pass.


---

## 2026-12-06 — scheduled audit run 3 (read-only production review)

### Repository / production integrity

- Repository: `ehab3333/Global-career-Ai`
- Edge Function: `smooth-endpoint`
- Supabase project: `wnmyermxwujdgfqmlngx`
- GitHub `supabase/functions/smooth-endpoint/index.ts` blob SHA: `4c8ecc94d00d03552941e00b9e455dc3d0752352`
- Supabase deployed version: **149**, status **ACTIVE**, `verify_jwt=false`.
- Full source text fetched from both systems: **44,377 characters each; exact byte-for-byte text equality** (first difference index equals end-of-file).
- No deployment or Edge Function code change was made.

### Runtime implementation findings (important)

The currently deployed source is a compact public-search handler. Its live external fetch task list is explicitly limited to:
1. stored jobs through `search_jobs_unified`;
2. Remotive;
3. Arbeitnow;
4. Jobicy;
5. USAJOBS only for an empty/global/US query.

The existence of other entries in `job_sources` does **not** mean those entries are directly fetched by this Edge Function. Some stored records may enter search through the database/RPC path, but the function does not dynamically iterate the 110-row source registry.

The handler returns `sources` per-task `ok/count` values, uses `Promise.allSettled` to isolate task failures, and has a 10-second external fetch timeout. Fetches are guarded by a four-slot in-process concurrency gate and JSON body reads are capped at 8 MiB. This is process-local protection, not a distributed/global quota across multiple Edge Function instances. The current handler does not emit the previously expected `source_diagnostics` field; do not assume that older diagnostic contract is present in v149.

The database RPC `search_jobs_unified` is `STABLE SECURITY DEFINER`, sets an empty search_path, and filters to active jobs, moderation status `clear`, and apply-link states other than `not_found` and `server_error`. It applies country/remote/employment filters and a bounded limit (maximum 50 per RPC call). The RPC does not itself enforce a per-source registry approval status in the definition inspected here; approval gating must therefore be verified at ingestion/other layers before any unapproved content can enter active jobs.

**Security review item:** `verify_jwt=false` is confirmed on the active function. The handler intentionally advertises `access: public_search` and does not call `auth.getUser()`. Its stored-job reader uses `SUPABASE_SERVICE_ROLE_KEY` server-side to call the read RPC. This combination needs a focused authorization/abuse review (public rate limiting, request quotas, and RPC exposure) before changing the JWT setting. No key value was retrieved or exposed, and no security setting was changed in this audit.

### Current registry inventory (read-only SQL, checked 2026-12-06 15:51 Africa/Cairo)

Total `job_sources` rows: **110**.

| Registry sync status | Enabled | Disabled | Total |
|---|---:|---:|---:|
| active | 5 | 0 | 5 |
| connected | 6 | 0 | 6 |
| approval_required | 0 | 32 | 32 |
| discovery | 0 | 67 | 67 |
| **Total** | **11** | **99** | **110** |

These are registry states, not 110 verified integrations. A source is only marked technically passed where a bounded live response, expected schema, actual job records, and original job/application links have all been observed.

### Active stored job snapshot

Read-only aggregation of `public.jobs`, grouped by `source_name`. Counts below describe rows currently marked active, not a fresh source API fetch. `reachable` is the stored link-check status; it is not a guarantee that a job is still accepting applications at this instant.

| Stored source name | Active jobs | HTTPS apply URL | Reachable | Not found | Published in last 7 days | Remote | Missing country |
|---|---:|---:|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 1,233 | 1,220 | 13 | 90 | 137 | 163 |
| Jobicy | 452 | 452 | 429 | 23 | 294 | 322 | 151 |
| Himalayas | 375 | 375 | 371 | 0 | 290 | 375 | 161 |
| Sweden JobAd Links | 116 | 116 | 116 | 0 | 45 | 0 | 0 |
| YubHub | 78 | 78 | 71 | 1 | 0 | 29 | 30 |
| Sweden Platsbanken | 77 | 77 | 63 | 1 | 33 | 0 | 0 |
| USAJOBS | 63 | 63 | 63 | 0 | 35 | 0 | 0 |
| Marriott Careers | 54 | 54 | 54 | 0 | 15 | 0 | 2 |
| Remote OK | 40 | 40 | 40 | 0 | 39 | 19 | 6 |
| Hilton Careers | 29 | 29 | 29 | 0 | 4 | 0 | 1 |
| Lever - Spotify | 25 | 25 | 24 | 0 | 7 | 6 | 1 |
| Accor Careers | 25 | 25 | 25 | 0 | 0 | 0 | 25 |
| Germany Karriere.NRW Open Data | 9 | 9 | 6 | 0 | 4 | 0 | 0 |
| Greenhouse - Stripe | 7 | 7 | 0 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 4 | 0 | 1 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 3 | 0 | 0 | 1 | 0 |
| Ashby - Vetcove | 2 | 2 | 2 | 0 | 2 | 2 | 0 |
| Ashby - Goodie AI | 1 | 1 | 1 | 0 | 0 | 0 | 0 |

The 18 displayed source groups total **2,593 active rows**, all with an HTTPS-shaped `apply_url`, of which **2,521** were stored as `reachable` and **38** as `not_found` across Arbeitnow (13), Jobicy (23), YubHub (1), and Sweden Platsbanken (1). This is not proof that every URL is an employer-owned application form; for aggregators, retain the source listing URL distinctly from the employer ATS application URL. Notable data-quality work remains: missing country values in Arbeitnow/Jobicy/Himalayas/YubHub and 25 missing country values for Accor. The table is limited to non-zero source groups returned by the query.

### Newly reviewed official feed candidates — not activated

#### United States — U.S. Department of Labor SeasonalJobs

- Official page: https://seasonaljobs.dol.gov/feeds
- About page: https://seasonaljobs.dol.gov/about
- Officially documented JSON feeds: H-2A 790/790A job orders, H-2A 9142A applications, H-2B 9142B applications.
- The DOL page explicitly invites third-party job-search websites/intermediaries to extract and index these listings for advertising to U.S. workers; it states daily publication and a 20-day lookback for these feed families.
- Date-specific endpoint links exposed by the official page on 2026-12-06:
  - https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/jo/2026-12-06
  - https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2a/2026-12-06
  - https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/2026-12-06
- Classification: **documented public feed; technical endpoint test pending**.
- Live test result: the official page and endpoint URLs were verified, but the available retrieval channel returned an access/internal error for the ZIP endpoints. HTTP status, archive contents, schema, record count, and employer recruitment/application URL fields therefore remain **unverified**. Do not mark the feed integrated or successful from the documentation page alone.
- Data handling requirement: distinguish H-2A/H-2B cases, show exact work-authorisation/recruitment conditions, and preserve the DOL record and employer recruitment contact/link. Do not imply general eligibility for all applicants.

#### Spain — Castilla y León ECYL job vacancies

- Official dataset catalogue: https://datos.gob.es/es/catalogo/a07002862-ofertas-de-empleo1
- Official publisher: Junta de Castilla y León.
- Machine-readable distributions documented by the national open-data catalogue: JSON, CSV, XLS, XML.
- Coverage: Castilla y León; language: Spanish; stated refresh: daily.
- Licence listed: Creative Commons Attribution 4.0 (CC BY 4.0); attribute Junta de Castilla y León and preserve dataset/source references.
- Candidate JSON: https://datosabiertos.jcyl.es/web/jcyl/risp/es/empleo/ofertas-empleo/1284354353012.json
- Classification: **documented open-data distribution; live endpoint/schema/application-link test pending**.
- The JSON URL could not be fetched through the available retrieval channel in this run. The existing four stored rows under `Spain ECYL Open Vacancies` do not count as a fresh endpoint test. Do not increase its integration status until HTTP success, payload schema, active vacancy records, and original vacancy links are verified.

### Technical test classification update

- Arbeitnow: prior successful HTTP/schema/job/link validation remains documented in the preceding audit section; the present run did not repeat the HTTP fetch.
- Ashby Linear and Lever Spotify: prior successful live endpoint tests remain documented in the preceding audit section; not retested in this run.
- Jobicy: documented API/terms remain recorded; this run did not establish a fresh direct HTTP pass.
- DOL SeasonalJobs and ECYL: official machine-readable feed/distribution documented, but direct endpoint tests were not completed; **not passed**.
- No new source was activated, no database row was changed, and no job was inserted or deleted.

### Work still required before declaring the inventory complete

1. Obtain an authorized test path/JWT for authenticated application workflows where required; do not request passwords or expose service-role credentials.
2. Decide and document the security model for the intentionally public `smooth-endpoint` (`verify_jwt=false`), including rate limiting and abuse protection, before changing deployment settings.
3. Validate DOL ZIP feeds and ECYL JSON using an approved network/runtime path, then inspect actual records and original application/recruitment destinations.
4. Audit all 67 discovery records individually for official URL, country, terms/licence, machine-readable endpoint, credentials/approval, and current test result. Registry presence alone is not validation.
5. Reconcile the 32 approval-required sources with their written permissions; keep them disabled until authorization is confirmed.
6. Check duplicate identity across feeds/ATS boards using source IDs and canonical application URLs in addition to normalized title/company/country.
7. Complete link-health rechecks for the 36 active rows currently marked `not_found` and prioritize country completion for the sources identified above.
8. Add an explicit source-class/approval gate to any future ingestion path only after reviewing all current ingestion functions and proving backward compatibility. Do not deploy a partial patch to the currently matching v149 source.

**Change log:** documentation-only update. Production Edge Function, SQL functions, registry rows, job records, accounts, quotas, and subscriptions were not modified.


---

## Automation audit — 2026-12-08 (run 5)

### Production/GitHub reconciliation

- Supabase function: `smooth-endpoint`, ACTIVE, version **157**.
- Deployment setting: `verify_jwt=false`.
- GitHub `supabase/functions/smooth-endpoint/index.ts`: **54,983 characters**.
- Supabase deployed `index.ts`: **54,983 characters**.
- Exact full-text comparison: **MATCH**.
- GitHub blob SHA: `1d51f8ed7c06754fca458299af6b4686865244a7`.
- Deployed function digest reported by Supabase: `a3a0024497065a9108fcc03ce11805cf573b8a8f71fa07a1505c349e1354b85c`.
- No code deployment or production setting change was made.

Security note: the function is intentionally configured with JWT verification disabled. The handler uses Supabase service credentials for privileged database operations, so this remains a high-priority security review item. This audit did not establish that all privileged actions are adequately constrained by application-level authorization or rate limiting. Do not enable new privileged operations or change JWT configuration without a complete access-control review and authenticated regression test.

### Current source registry snapshot

Read-only query of `job_sources` on 2026-12-08:

| Registry sync_status | Records |
|---|---:|
| active | 6 |
| connected | 6 |
| approval_required | 31 |
| discovery | 67 |
| **Total** | **110** |

These are registry workflow states, not a legal clearance or proof that each source is actively fetched by the current search handler. A source record may be populated by a separate sync process, an older ingestion path, or manual/imported data.

### Current active-job data quality snapshot

Read-only aggregation of `jobs` where `status='active'`, 2026-12-08:

| Measure | Count |
|---|---:|
| Active job rows | 2,593 |
| HTTPS-shaped `apply_url` values | 2,593 |
| `apply_link_status='reachable'` | 2,521 |
| `apply_link_status='not_found'` | 38 |
| Missing/blank country | 540 |
| `is_remote=true` | 891 |
| Published more than 30 days ago | 53 |

An HTTPS-shaped URL is not proof that it is the employer's own application page. Preserve source listing URL and employer application URL as distinct fields. `reachable` is a stored prior check, not a live check performed for every row in this run.

Largest non-zero source groups (active rows; HTTPS apply URLs; reachable; not_found; missing country; remote):

| Source | Active | HTTPS | Reachable | Not found | Missing country | Remote |
|---|---:|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 1,233 | 1,220 | 13 | 163 | 137 |
| Jobicy | 452 | 452 | 429 | 23 | 151 | 322 |
| Himalayas | 375 | 375 | 371 | 0 | 161 | 375 |
| Sweden JobAd Links | 116 | 116 | 116 | 0 | 0 | 0 |
| YubHub | 78 | 78 | 71 | 1 | 30 | 29 |
| Sweden Platsbanken | 77 | 77 | 63 | 1 | 0 | 0 |
| USAJOBS | 63 | 63 | 63 | 0 | 0 | 0 |
| Marriott Careers | 54 | 54 | 54 | 0 | 2 | 0 |
| Remote OK | 40 | 40 | 40 | 0 | 6 | 19 |
| Hilton Careers | 29 | 29 | 29 | 0 | 1 | 0 |
| Lever - Spotify | 25 | 25 | 24 | 0 | 1 | 6 |
| Accor Careers | 25 | 25 | 25 | 0 | 25 | 0 |
| Germany Karriere.NRW Open Data | 9 | 9 | 6 | 0 | 0 | 0 |
| Greenhouse - Stripe | 7 | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 4 | 0 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 3 | 0 | 0 | 1 |
| Ashby - Vetcove | 2 | 2 | 2 | 0 | 0 | 2 |
| Ashby - Goodie AI | 1 | 1 | 1 | 0 | 0 | 0 |

The per-source counts above sum to the full-table missing-country total of **540**.

Freshness caution: 53 active rows have `source_published_at` older than 30 days. The oldest examples in the leading groups include Ashby - Goodie AI (2026-10-02), Ashby - Deepgram (2026-11-04), and Greenhouse - Stripe (latest row 2026-11-27). Do not automatically delete these rows; validate source expiry/closure semantics first.

### Limited endpoint check on 2026-12-08

**Arbeitnow public API**

- Endpoint: https://www.arbeitnow.com/api/job-board-api
- Retrieval result: page returned machine-readable JSON with content type `application/json`.
- Payload structure inspected: top-level `data` array; records include `slug`, `company_name`, `title`, `description`, `remote`, `url`, `location`, and `created_at`.
- Non-empty records and canonical HTTPS Arbeitnow listing URLs were visible. Example listing URLs used the `www.arbeitnow.com/jobs/companies/...` path.
- One returned example was a Berlin customer-service role explicitly marked remote; another Berlin student-editor role was non-remote. This confirms that the API's remote flag should be preserved rather than inferred for every listing.
- The retrieval tool did not expose an independently verifiable numeric HTTP status in its output. Therefore record this as **JSON/schema/job/link retrieval verified; numeric HTTP status not independently captured**, not as a fully instrumented HTTP-status test.
- This is a fresh read test, not a full refresh/sync and not a check of every stored application link.

**DOL SeasonalJobs ZIP feeds and Spain ECYL JSON**

- Attempted the official DOL dated ZIP endpoint and the official ECYL JSON distribution on 2026-12-08.
- Both retrieval attempts returned an internal/unavailable result through the available retrieval channel.
- HTTP status, archive/JSON payload, job records, and original recruitment/application URLs remain unverified.
- Both remain **documented candidates, not passed integrations**. No activation or ingestion was performed.

### Current handler scope and technical safeguards

The full deployed handler was compared with GitHub. The direct external fetch paths in the current search handler include the unified database search and the explicitly implemented Remotive, Arbeitnow, Jobicy, and conditional USAJOBS paths. The presence of other provider names in `job_sources` does not establish that the current handler fetches them directly; investigate their separate sync/edge-function workflows before describing them as live search integrations.

The current handler includes per-invocation source concurrency control, bounded response reading, request timeouts, and isolated source failures. The concurrency ceiling is local to an invocation/runtime instance, not a globally distributed cap across all Edge Function instances. A global cap would require a shared coordination mechanism and should not be claimed from the in-memory limiter.

### Remaining blockers

1. Review the complete public-function security model because `verify_jwt=false` and service-role database access coexist. No JWT or user session was supplied for an authenticated end-to-end search test.
2. Audit all 67 Discovery records individually for country, official endpoint/feed, licence/terms, credentials, application-link semantics, and a real bounded test.
3. Reconcile all 31 Approval Required records against written permission or provider-issued credentials. Keep these integrations inactive until approval is recorded.
4. Re-test the 38 stored `not_found` links and verify the final destination domain for all application URLs before treating them as safe.
5. Investigate the 540 missing-country rows, especially Arbeitnow, Jobicy, Himalayas, YubHub, and Accor. Do not invent country values for global/remote/multi-country listings.
6. Validate duplicates using provider job IDs first, then normalized employer/title/location and canonical source/application URLs; no destructive deduplication was run in this audit.
7. Validate the 53 older-than-30-day active rows against each provider's expiry and removal policy; no records were deleted or deactivated.
8. Continue direct endpoint tests for DOL and ECYL only from an approved network path that can retrieve the documented feeds. Their current test state remains pending.

**Change scope:** documentation-only. No source registry rows, job rows, users, quotas, subscriptions, SQL functions, Edge Function code, or deployment settings were modified.


### Discovery-register triage — official-source verification on 2026-12-08

The 67 `discovery` records were read individually from the live `job_sources` registry. They span government portals in AE, AT, AU, BE, BG, BR, CH, CL, CO, CZ, DE, DK, EE, EG, GB, GR, HR, ID, IE, IN, IS, IT, KR, LT, LU, LV, MX, MY, NL, NZ, PE, PH, PK, PL, PT, RO, RW, SA, SG, SI, SK, TR, VN, ZA, plus ATS/aggregator candidates. Registry presence alone does not mean a feed is authorized or technically usable.

New findings from official publisher/catalogue documentation:

**Spain — Catalonia Feina Activa / SOC**
- Official national open-data catalogue identifies an XML distribution at https://feinaactiva.gencat.cat/api/offers/offers-xml.
- Coverage: Catalonia; language: Catalan; refresh: daily; publisher: Generalitat de Catalunya / Servei Públic d'Ocupació de Catalunya.
- Official catalogue dataset: https://datos.gob.es/en/catalogo/a09002970-portal-feina-activa-ofertas-de-empleo
- Classification: **documented XML distribution; legal licence details and direct technical test pending**. The catalogue points to the Generalitat open-data licence policy but the applicable licence must be checked on the actual dataset record before production ingestion.
- Direct XML retrieval attempted 2026-12-08; the available retrieval channel returned an internal/unavailable result. No HTTP status, XML structure, job count or application-link field was verified. Do not activate.
- Evidence: official catalogue and publisher records (web refs turn184781search1, turn184781search2, turn184781search6, turn184781search15).

**United Kingdom — NHS Jobs Self-Serve XML/RSS**
- NHSBSA officially documents a Self-Serve API with XML/RSS feeds and an employer-code-based results URL. It is intended for an organisation to display its own NHS Jobs listings on its website/intranet.
- Official integration guidance: https://www.nhsbsa.nhs.uk/about-nhs-jobs/nhs-jobs-integration-and-benefits
- Official FAQ says an employer code is required and can be requested from NHSBSA: https://faq.nhsbsa.nhs.uk/knowledgebase/article/KA-28358/en-us
- Classification: **employer-specific feed; employer code/permission required**, not a global public NHS vacancy feed for arbitrary commercial aggregation.
- Do not ingest all NHS vacancies by guessing employer codes. A participating employer must provide/authorize its code and confirm display scope.
- Evidence: turn184781search0, turn184781search3, turn184781search4.

**Czechia — MPSV Open Data**
- The ministry's official open-data page says that, from January 2025, new data is available through https://data.mpsv.cz/portal.
- The older direct JSON URL recorded in the registry should not be assumed current until its replacement portal metadata identifies the current vacancy dataset, schema, licence and download/API route.
- Classification: **official open-data portal; current job feed endpoint and licence verification pending**. The portal was reachable as HTML in the current check, but did not expose a readable vacancy schema or sample job records. No integration pass.
- Evidence: turn184781search13, turn866679view1.

**Let's Employ / SourceTracker / oJobPub**
- Publisher's official site describes an open draft schema and a daily export/API of employer-published feeds; listings link back to each employer. The oJobPub schema being CC0 does not itself place every employer's job description under CC0.
- Official overview: https://www.letsemploy.org/en/
- Classification: **candidate feed requiring account/token and content-rights review**. Before use, confirm SourceTracker API access, token scope, export format, terms for third-party job content, canonical employer URLs, removals and application deadlines. No live token or feed test was performed.
- Evidence: turn184781search8, turn184781search5.

**Other discovery candidates requiring caution**
- Jobiba Public Jobs API: registry notes say returned records link to Jobiba and do not provide employer apply URLs. This fails the platform's current requirement for original employer application destinations unless a separately licensed feed supplies them; keep out of ingestion pending written terms and direct-link capability.
- Freehire Commercial Jobs API: registry describes a paid plan and storage/display licence, but commercial credentials and exact rights have not been verified in this run. Classify as **approval/account/paid-plan required**, not a free public feed.
- Findwork API and The Muse API: keep in discovery until current docs, key requirements, service availability, commercial display terms, record freshness and original application URLs are verified.
- Ashby and Lever public posting APIs are employer-board-specific. Use only published jobs on identified boards, retain hosted/application URLs and obey each provider/employer terms; one successful board test does not validate all employer boards.
- Government career pages without documented feed/API or explicit reuse terms remain **official application links only / integration unverified**, not permission to scrape.

No new discovery source was activated. No new API was inserted into production. No source registry, job, user, quota, subscription, or deployment setting was modified.


---

## Scheduled audit — 2026-12-09 (turn 6)

### Production/code reconciliation

- Repository: `ehab3333/Global-career-Ai`, file `supabase/functions/smooth-endpoint/index.ts`.
- Supabase project: `wnmyermxwujdgfqmlngx`, function `smooth-endpoint`.
- Current deployed version observed: **158**, status ACTIVE, `verify_jwt=false`.
- Full GitHub file and deployed Edge Function `index.ts` were retrieved and compared byte-for-byte after decoding the Supabase tool response: **exact match**, 55,726 characters. GitHub blob SHA at this check: `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- No code or function deployment was made. The function inventory shows multiple other active Edge Functions, but no authenticated source-sync invocation was attempted.
- Security remains a blocker for public expansion: `verify_jwt=false` must be assessed together with the service-role database client and the handler's own request authorization/rate limiting. No JWT or user session was supplied, so no authenticated end-to-end search was run.

### Live source registry snapshot

Read-only query of `public.job_sources` on 2026-12-09:

| Registry status | Rows |
|---|---:|
| active | 6 |
| connected | 6 |
| approval_required | 31 |
| discovery | 67 |
| **Total** | **110** |

The 12 enabled rows are Arbeitnow, Germany Karriere.NRW Open Data, Himalayas, Jobicy, JSearch/OpenWeb Ninja, Lever/Spotify, Remote OK, Spain ECYL, Sweden JobAd Links, Sweden Platsbanken, USAJOBS, and YubHub.

Important metadata issue: 11 of these 12 enabled rows currently show `last_sync_at=null` and `last_sync_count=0`; only Sweden Platsbanken has a populated sync timestamp/count (2026-12-03, 49). This does **not** prove those providers have no jobs—the jobs table contains stored records—but it means the registry's sync-health fields are not a reliable live success indicator at this time. Do not report all 12 as recently synced or verified.

### Read-only stored-job snapshot

Grouped by `source_name` in `public.jobs` on 2026-12-09; counts below are stored rows, not a new provider fetch:

| Source | Active rows | Apply reachable | Apply not_found | Missing country | Remote |
|---|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 1,220 | 13 | 163 | 137 |
| Jobicy | 452 | 429 | 23 | 151 | 322 |
| Himalayas | 375 | 371 | 0 | 161 | 375 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 | 0 |
| YubHub | 78 | 71 | 1 | 30 | 29 |
| Sweden Platsbanken | 77 | 63 | 1 | 0 | 0 |
| USAJOBS | 63 | 63 | 0 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 2 | 0 |
| Remote OK | 40 | 40 | 0 | 6 | 19 |
| Hilton Careers | 29 | 29 | 0 | 1 | 0 |
| Lever - Spotify | 25 | 24 | 0 | 1 | 6 |
| Accor Careers | 25 | 25 | 0 | 25 | 0 |
| Germany Karriere.NRW Open Data | 9 | 6 | 0 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 | 1 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 | 2 |
| Ashby - Goodie AI | 1 | 1 | 0 | 0 | 0 |

Counts are based on `status='active'` and stored link-status fields. Reachable is a previous link-check outcome, not a guarantee the vacancy is still open. Missing-country fields must not be filled by guesswork; remote flags should preserve provider semantics and geographic eligibility.

### Bounded public endpoint checks

**Ashby — Linear public posting endpoint**
- URL: `https://api.ashbyhq.com/posting-api/job-board/linear`
- Retrieved as JSON from the public endpoint on 2026-12-09.
- Response contained a non-empty `jobs` array; records included `id`, `title`, `publishedAt`, `isListed`, `isRemote`, `workplaceType`, `jobUrl`, and `applyUrl`.
- Current examples included 2026 postings (including 2026-12-08) and original Ashby job/application URLs. Some historical rows were also present, so consumers must apply an explicit freshness/expiry policy and must not assume every `isListed=true` record is newly open.
- Keep `isListed=true` as a necessary public-display filter. Ashby's current API reference explicitly says unlisted postings should not be publicly displayed and documents the `listedOnly=true` parameter for its jobPosting.list API. That documented API requires `jobsRead`; do not confuse it with the public posting endpoint.
- Classification: **public board API endpoint technically verified for Linear; employer-board-specific.** This test does not grant blanket republication rights for all Ashby customers. Preserve original links and review employer/provider terms before broad commercial ingestion.
- Evidence: direct response https://api.ashbyhq.com/posting-api/job-board/linear; official API reference https://developers.ashbyhq.com/reference/jobpostinglist.

**Lever — Spotify**
- URL: `https://api.lever.co/v0/postings/spotify?mode=json`
- The current retrieval returned a valid JSON empty array `[]`, with JSON content type. The retrieval interface did not expose a separate numeric HTTP status.
- Result: **no current postings were returned in this check**. Do not call the provider a current live-job success based on this run. The database still contains 25 stored Spotify rows, of which 24 have a prior reachable apply-link status; those stored records are not evidence that the current API still publishes them.
- Classification: **public company-board endpoint; zero jobs in this check**. Reconcile stored rows against the next authorized sync/expiry process; no records were deleted or changed.
- Evidence: https://api.lever.co/v0/postings/spotify?mode=json.

**U.S. Department of Labor — SeasonalJobs**
- Official feed documentation was reachable and updated 2026-12-08. It explicitly invites third-party job-search websites/intermediaries to extract and index data for advertising to U.S. workers.
- Three daily JSON feed families are documented: 790/790A H-2A job orders, 9142A H-2A applications, and 9142B H-2B applications. Each feed covers relevant records from the previous 20 days; updates are daily at midnight Eastern.
- Attempted the dated 2026-12-09 ZIP URLs linked from the official page. The retrieval service returned an internal/unavailable error for all three downloads; archive payload, HTTP status, schema, job count and recruitment/application fields were therefore not verified.
- Classification: **documented official feed with explicit third-party dissemination purpose; technical payload test pending**. Do not activate until an approved network path verifies the ZIP and actual records. Preserve the DOL recruitment information and accurately label H-2A/H-2B eligibility and terms.
- Evidence: https://seasonaljobs.dol.gov/feeds and https://seasonaljobs.dol.gov/about.

**Karriere.NRW, ECYL, Feina Activa XML**
- Public retrieval attempts for the registered Karriere.NRW endpoint, ECYL Explore API endpoint, and Catalonia Feina Activa XML feed could not be completed through the available retrieval route. No HTTP code, machine payload, job records or original application links were validated in this run.
- Classification remains **documented/discovery candidates; technical test pending**. Registry enablement for Karriere.NRW and ECYL must not be mistaken for a verified current endpoint test. No activation changes were made.
- The container network also failed DNS resolution during a limited retry; this is an environment limitation, not evidence that provider endpoints are down.

### Legal and integration classification refinements

1. **Documented API/Feed, with public-board scope:** Ashby public posting endpoint for a specific employer board; Sweden Platsbanken JobSearch/JobStream; USAJOBS API (credential and terms must be followed); Jobicy, Remotive, Himalayas and Arbeitnow subject to each provider's display, attribution, freshness and outbound-link rules. A technically public endpoint is not by itself a universal commercial republication licence.
2. **Official application links only / no ingestion permission established:** employer career pages such as Marriott, Hilton and Accor unless an authorized public feed/API and reuse terms are independently verified. Do not scrape solely because a page is public.
3. **Approval/credentials/contract required:** Adzuna beyond evaluation, Careerjet stored job-data product, Jobnet consumer onboarding, Finland Job Market/KEHA, France Travail access, NHS Jobs employer-code feed, Japan Hello Work approved-service API, publisher/affiliate feeds, and any employer-specific private ATS credentials.
4. **Unavailable/not verified:** candidates with no current official machine interface or no retrievable/verified schema, and any source whose endpoint cannot be tested through an authorized channel. Tool-level network errors are recorded as inconclusive, not as provider bans.

### Outstanding work and safe next steps

- Resolve why 11 enabled source registry rows have null/zero sync metadata; identify the actual scheduled sync functions/cron jobs and source-level execution logs before claiming freshness.
- Verify current feed payloads for DOL, Karriere.NRW, ECYL and Feina Activa from an authorized network path; do not bypass network controls.
- Reconcile the 25 stored Lever/Spotify rows against the empty current API result through the normal sync/expiry workflow, after confirming the correct production connector path.
- Review Stripe's seven stored rows: all seven currently have no apply-link status marked reachable. Keep the source blocked pending the existing written approval decision; do not infer that the job URLs are safe.
- Recheck 38 `not_found` links and confirm final redirect hosts for every application URL; do not bulk-delete based on old status alone.
- Improve country completeness for the 163 Arbeitnow, 151 Jobicy, 161 Himalayas, 30 YubHub and 25 Accor rows without inferring country for genuinely worldwide/region-limited remote roles.
- Run duplicate analysis using provider IDs, then normalized employer/title/location and canonical URLs; do not deduplicate destructively in this audit.
- Validate stale/closed jobs against provider expiry and removal signals, including Sweden JobStream tombstones.
- Complete security review of `verify_jwt=false` and service-role access before adding public sources or increasing request volume.
- An authenticated end-to-end search remains blocked until an authorized test JWT/session is available. No credentials were requested or exposed.

**Change scope for this run:** documentation-only. No job_sources rows, jobs, user records, quotas, subscriptions, database functions, Edge Function code, or deployment settings were modified.


---

# Scheduled audit update — 2026-12-10 15:35 Africa/Cairo

## Production/repository integrity

- Supabase `smooth-endpoint`: **version 158, ACTIVE**; deployment metadata reports `verify_jwt=false`.
- Retrieved the complete deployed `index.ts` and the complete GitHub default-branch `supabase/functions/smooth-endpoint/index.ts`.
- Both files contain **55,726 characters** and compare **exactly equal**.
- GitHub blob SHA at this check: `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- No code or deployment setting changed.

## Corrected current source-registry/sync telemetry

A read-only grouped query against `public.job_sources` returned 110 rows:

| sync_status | enabled | records | last_sync_at is null | sum(last_sync_count) |
|---|---:|---:|---:|---:|
| active | yes | 6 | 4 | 70 |
| connected | yes | 6 | 6 | 0 |
| approval_required | no | 31 | 31 | 0 |
| discovery | no | 67 | 67 | 0 |
| **Total** | | **110** | **108** | **70** |

This corrects the previous shorthand that described 11 enabled sources as never synced. The precise result is: **10 of 12 enabled rows have no recorded last_sync_at** (4 active + 6 connected); 2 active government rows have recorded timestamps and counts. The six connected rows all have null sync telemetry, despite job rows existing under some corresponding source names. Registry telemetry and stored job counts are separate signals.

### All 12 enabled rows at this check

| Source | Country | Registry class / method | Status | Last sync | Recorded count |
|---|---|---|---|---|---:|
| Arbeitnow | Global/unspecified | Public API | connected | none | 0 |
| Germany Karriere.NRW Open Data | DE | Official Open.NRW JSON search API; DL-DE BY 2.0 attribution | active | none | 0 |
| Himalayas | Global/unspecified | Public remote-jobs API; preserve unchanged applicationLink and attribution; no third-party job-board redistribution | connected | none | 0 |
| Jobicy | Global/unspecified | Public API; canonical listing URL/attribution; obey 1 req/sec/IP and hourly polling rule | connected | none | 0 |
| JSearch - OpenWeb Ninja | Global/unspecified | Commercial REST API; x-api-key; original publisher/apply URL required | active | none | 0 |
| Lever - Spotify | Employer-specific | Public Lever postings endpoint; preserve hostedUrl/applyUrl | connected | none | 0 |
| Remote OK | Global/unspecified | Public JSON feed; attribution/link to original; freshness limit in source terms | connected | none | 0 |
| Spain ECYL Open Vacancies | ES | Regional open-data API; CC BY 4.0 ES attribution | active | none | 0 |
| Sweden JobAd Links | SE | JobTech public CC0 API | active | none | 0 |
| Sweden Platsbanken | SE | Official JobSearch API; JobStream for bulk/incremental sync | active | 2026-12-03 | 49 |
| United States USAJOBS | US | Official federal vacancies API; API credentials required | active | 2026-12-03 | 21 |
| YubHub | Global/unspecified | Public read-only API; employer application URL, attribution, 30 req/min/IP and 60-day freshness rule | connected | none | 0 |

Important interpretation:
- The registry's `last_sync_count` is not a reliable count of current jobs; e.g. Arbeitnow, Jobicy and Himalayas have stored job records but null registry sync telemetry.
- The two recorded government sync counts (49 Platsbanken and 21 USAJOBS) are historical recorded sync counts, not necessarily current active job totals.
- `JSearch - OpenWeb Ninja` is enabled/active in the registry but has no active job rows in the current source grouping. Its paid API key/plan and actual response must be verified before calling it a working source.
- ECYL and Karriere.NRW are enabled/active administratively but have no recorded sync timestamps/counts. Do not infer that the live feeds have been validated in this run.
- Connected sources with null telemetry should be treated as **telemetry/integration status unresolved**, not silently promoted to successful live sync.

## Source-level stored job state

The earlier point-in-time grouping in this file remains a database snapshot and not a fresh link crawl. In particular:
- Arbeitnow: 1,233 active stored jobs; 1,220 reachable; 13 not_found; 163 missing country.
- Jobicy: 452 active; 429 reachable; 23 not_found; 151 missing country.
- Himalayas: 375 active; 371 reachable; 161 missing country.
- Lever - Spotify: 25 active stored; 24 previously reachable. The previously observed empty public response means those stored rows must not be assumed open/current.
- Greenhouse - Stripe: 7 active stored rows but zero reachable links in that snapshot; registry is approval_required and disabled. Keep excluded until permission and link status are resolved.
- Accor Careers: 25 active stored rows with country missing; registry approval_required and disabled.
- These are stored link/status fields, not live HTTP checks at this timestamp.

## Code-path and safety status

- Previous full-code review documented direct search adapters for stored jobs via `search_jobs_unified`, Remotive, Arbeitnow, Jobicy, and USAJOBS under its search condition. Re-confirm this against any future code change before asserting other registry entries are called by the user search route.
- Existing bounded per-source response handling and `Promise.allSettled` failure isolation were preserved in the unchanged deployed/repository file.
- Per-instance concurrency is not a distributed global limit.
- `verify_jwt=false` remains a security review blocker because the function uses a privileged service-role client internally. No auth configuration was changed.
- No authenticated end-to-end search was invoked: no authorized JWT/session was available.
- No endpoint test was performed in this scheduled run; therefore no new source is marked as technically passed here.

## Required next steps

1. Trace the actual sync/ingestion functions for each enabled registry row, then make telemetry reflect real completed syncs only (do not fabricate counts or timestamps).
2. Investigate why all six connected sources have null sync telemetry while stored jobs exist for several.
3. Validate the active-but-unverified ECYL, Karriere.NRW, and JSearch adapters with authorized, low-rate requests; record HTTP status, schema, non-empty jobs, canonical apply links, freshness and exact test time.
4. Reconcile Lever/Spotify stored rows against its currently empty API response through the normal sync lifecycle; do not mass-delete records.
5. Obtain written permission/credentials for approval_required providers before use.
6. Continue individual review of 67 discovery rows and 31 approval_required rows, retaining country, official URL, terms URL, integration method and evidence.
7. Review public endpoint security, rate limits and abuse controls before changing `verify_jwt=false`.
8. Recheck broken/unknown apply URLs and missing country without guessing or deleting records.

**Change log 2026-12-10:** documentation-only update. No source registry rows, job records, user accounts, quotas, subscriptions, Edge Function code or deployment settings were changed.


## Official feed documentation refresh — 2026-12-10

### U.S. Department of Labor SeasonalJobs (United States)

- Official feed page: https://seasonaljobs.dol.gov/feeds
- Page checked: 2026-12-10; page's own last-updated stamp: **2026-12-09 7 PM**.
- The Department explicitly says third-party job-search websites/intermediaries may extract and index the feed data to advertise opportunities to U.S. workers.
- Three daily JSON feed families are documented: 790/790A (H-2A job orders), 9142A (H-2A applications with NOA), and 9142B (H-2B applications with NOA). Each feed covers items submitted/updated in the prior 20 days; refresh is daily at midnight Eastern.
- The official page exposes dated ZIP endpoints. On 2026-12-10 the three linked resources resolved to:
  - `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/jo/2026-12-10`
  - `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2a/2026-12-10`
  - `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/2026-12-10`
- The documentation page was accessible, but all three ZIP payloads were inaccessible through the current inspection channel. No HTTP success for the ZIP payload, archive integrity, schema, job count or application URL validation is claimed. Classification remains **documented public feed / reuse explicitly described; technical payload validation pending**. Keep disabled until a permitted runtime can inspect the actual archives and confirm employer contact/application instructions.
- Official evidence: https://seasonaljobs.dol.gov/feeds and https://seasonaljobs.dol.gov/about.

### Spain — ECYL / Castilla y León open vacancies

- Official dataset: https://analisis.datosabiertos.jcyl.es/explore/dataset/ofertas-de-empleo/information/?flg=en
- Publisher: Junta de Castilla y León; territory: Castilla y León; language: Spanish; dataset licence: CC BY 4.0 ES.
- Official catalogue describes daily updates; the English dataset page currently reports a 2026-12-05 data modification and 1,219 records. Another localized catalogue view reports different counts/update metadata, so treat record totals as catalogue snapshots rather than live vacancies.
- The registry has ECYL marked enabled/active but no recorded sync timestamp/count. The dataset documentation and licence are evidence for a reuse route, not proof that the currently configured endpoint returns valid job records with original application links.
- Classification remains **documented open-data API / technical validation pending**. Do not count the existing four database rows as proof of a successful current feed.
- Official evidence: https://analisis.datosabiertos.jcyl.es/explore/dataset/ofertas-de-empleo/information/?flg=en and https://creativecommons.org/licenses/by/4.0/deed.es.

### USAJOBS clarification

The official API request/terms page checked on 2026-12-10 states that public machine-readable federal job data may be copied, stored, adapted, published, redistributed and used commercially without prior OPM approval, while API credentials/registration are still required for API access. The service asks consumers to identify USAJOBS, link to the current official announcement, include retrieval date, and avoid implying federal sponsorship/endorsement. Existing credentials must remain server-side and protected.
Official evidence: https://developer.usajobs.gov/apirequest/.

**No source was enabled and no endpoint was promoted to passed based solely on documentation.**


## Scheduled audit — 2026-12-11 (run 8)

### Production/source-code verification

- Repository: `ehab3333/Global-career-Ai`, file `supabase/functions/smooth-endpoint/index.ts`.
- GitHub blob SHA: `720cdcd786515f7a83b083291e28eff78bb95ad8`; UTF-8 length: 55,726 characters.
- Supabase `smooth-endpoint`: ACTIVE, version 158, `verify_jwt=false`; deployed `index.ts` length: 55,726 characters.
- Parsed the Supabase function metadata and file payload, then compared the complete deployed `index.ts` string with the complete GitHub file: **exact byte-for-byte text match**.
- No Edge Function code was changed or deployed in this audit.
- Security follow-up remains open: the public function has `verify_jwt=false` while it creates a privileged Supabase client internally. Review every callable operation, authorization checks, abuse/rate controls and service-role exposure before changing JWT settings or expanding public traffic. No auth configuration was changed.

### Database inventory — read-only snapshot at 2026-12-11

The `job_sources` inventory contains 110 records:

| sync_status | is_enabled | records | missing last_sync_at | sum last_sync_count |
|---|---:|---:|---:|---:|
| active | true | 6 | 4 | 70 |
| connected | true | 6 | 6 | 0 |
| approval_required | false | 31 | 31 | 0 |
| discovery | false | 67 | 67 | 0 |
| **Total** | | **110** | **108** | **70** |

All 12 enabled source records were inspected individually. The enabled records are Arbeitnow, Germany Karriere.NRW Open Data, Himalayas, Jobicy, JSearch - OpenWeb Ninja, Lever - Spotify, Remote OK, Spain ECYL Open Vacancies, Sweden JobAd Links, Sweden Platsbanken, United States USAJOBS, and YubHub. Their registry metadata, official URLs, licence/terms URLs, integration notes, country codes and identity flags are in the live `job_sources` rows. A source being enabled/connected or having stored jobs is not proof of a successful recent sync.

Only Sweden Platsbanken and USAJOBS have a non-null sync timestamp in the enabled set (both dated 2026-12-03); their recorded sync counts are 49 and 21. The other ten enabled records have no recorded sync timestamp. The six Connected records all have null sync timestamp and zero recorded sync count. This is a telemetry/registry gap, not proof that the associated jobs were never imported.

### Active jobs and application-link snapshot

Read-only aggregation of `jobs` by `source_name` returned 2,593 active rows across the 18 source labels below. Counts are database rows, not fresh endpoint results. `reachable` and `not_found` are stored link-check statuses, not a live recheck performed in this run.

| Source label | Active rows | Missing country | Stored reachable | Stored not_found | Newest source_published_at |
|---|---:|---:|---:|---:|---|
| Arbeitnow | 1,233 | 163 | 1,119 | 114 | 2026-12-04 18:40 UTC |
| Jobicy | 452 | 151 | 391 | 61 | 2026-12-05 03:09 UTC |
| Himalayas | 375 | 161 | 362 | 0 | 2026-12-05 09:25 UTC |
| Sweden JobAd Links | 116 | 0 | 116 | 0 | 2026-12-03 00:00 UTC |
| YubHub | 78 | 30 | 70 | 1 | null |
| Sweden Platsbanken | 77 | 0 | 59 | 5 | 2026-12-04 15:20 UTC |
| USAJOBS | 63 | 0 | 63 | 0 | 2026-12-04 09:19 UTC |
| Marriott Careers | 54 | 2 | 54 | 0 | 2026-12-04 00:00 UTC |
| Remote OK | 40 | 6 | 40 | 0 | 2026-12-04 12:40 UTC |
| Hilton Careers | 29 | 1 | 29 | 0 | 2026-12-03 00:00 UTC |
| Lever - Spotify | 25 | 1 | 24 | 0 | 2026-12-03 15:45 UTC |
| Accor Careers | 25 | 25 | 25 | 0 | null |
| Germany Karriere.NRW Open Data | 9 | 0 | 6 | 0 | 2026-12-04 00:00 UTC |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 2026-11-27 20:56 UTC |
| Spain ECYL Open Vacancies | 4 | 0 | 4 | 0 | 2026-12-02 00:00 UTC |
| Ashby - Deepgram | 3 | 0 | 3 | 0 | 2026-11-04 23:05 UTC |
| Ashby - Vetcove | 2 | 0 | 2 | 0 | 2026-12-01 01:59 UTC |
| Ashby - Goodie AI | 1 | 0 | 1 | 0 | 2026-10-02 14:54 UTC |

Totals across these 18 labels: 2,593 active rows; 540 missing country; 2,368 stored reachable statuses; 181 stored not_found statuses. No active row in this grouped result lacked an `apply_url`, but the presence of a URL is not the same as an employer-confirmed open vacancy. Several latest publication timestamps are older than one week; null timestamps must not be treated as fresh. Do not infer missing country from a generic remote/global label.

### Direct endpoint inspection — 2026-12-11

The inspection channel returned parseable JSON payloads with actual job records and original listing/application links for these public feeds:

1. **Arbeitnow** — `https://www.arbeitnow.com/api/job-board-api`. JSON root contains `data` array; sampled records contain slug, company_name, title, description, remote flag, location, created_at and canonical `url` on `arbeitnow.com/jobs/...`. The current response included real listings. Keep provider attribution and canonical listing link. Endpoint inspection succeeded at content/schema level; this tool did not expose a numeric HTTP status, so do not record a numeric status code.
2. **Remote OK** — `https://remoteok.com/api`. JSON array includes a legal/terms preamble followed by job objects with id, epoch/date, company, position, tags, description, location, apply_url and url. Current sample included jobs dated 2026-12-10 with original Remote OK job URLs. The preamble expressly requires a follow (not nofollow) link back to Remote OK and forbids logo use without written permission. API/terms sources: https://remoteok.com/legal and https://www.remoteok.com/faq. Endpoint inspection succeeded at content/schema level; numeric HTTP status was not exposed by the inspection channel.
3. **Himalayas** — `https://himalayas.app/jobs/api`. JSON root contains `jobs`, `totalCount`, `nextCursor`; current response showed totalCount 121,097 and a non-empty page of 20 jobs. Sample records included title, companyName, locationRestrictions, pubDate, expiryDate, applicationLink and guid. **Important binding terms:** every Apply action must use the supplied `applicationLink` unchanged (Himalayas URL), visibly credit Himalayas, show the listings only on Global Career AI's own site/app, never syndicate them to other job boards/aggregators/search engines or via JobPosting structured data, cache responsibly and remove expired jobs. Official API and terms: https://himalayas.app/api and https://himalayas.app/terms. Endpoint inspection succeeded at content/schema level; numeric HTTP status was not exposed by the inspection channel.

These content inspections are not a substitute for a runtime test that captures HTTP status, headers, latency, pagination, rate-limit headers and full apply-link validation. Do not write a numeric HTTP status not actually observed.

### Endpoint attempts that remain unverified

- **Jobicy**: current documented public API/fair-use pages were reachable in web search, but direct API URL inspection did not return a readable payload through this channel. Official docs now state public API use is allowed in commercial products; preserve canonical Jobicy listing URL and attribution for public use, do not represent listings as original, cache, and do not start sync passes more often than hourly; obey the published per-IP request limit and Retry-After on 429. A separate commercial API returns direct ATS URLs only under its own access terms. Sources: https://github.com/Jobicy/remote-jobs-api and https://jobicy.com/jobs-rss-feed. Technical endpoint test remains pending, not a source outage finding.
- **Remotive**: endpoint inspection did not return a readable payload through this channel. Keep status as not verified in this run; do not infer outage.
- **YubHub**: official docs now describe a public, no-key read-only search API at `https://api.yubhub.co/search`, with employer application URLs, CC BY 4.0 attribution ("Data by YubHub"), hourly refreshed public feeds, and a 30 requests/minute per-IP limit for `/search`. The endpoint request could not be inspected in this channel; therefore no new live test is claimed. Source docs: https://yubhub.co/api/ and https://yubhub.co/developers/api-reference/.
- **Sweden JobAd Links**: official API documentation says the service is free/no-registration, updated daily, includes references/metadata to original job-board ads and asks consumers to link to the original source; the dataset is CC0. The service root displayed its API documentation, but the actual `/joblinks` query and Swagger JSON could not be inspected in this run. Keep endpoint-level test pending. Source: https://links.api.jobtechdev.se/ and https://data-develop.jobtechdev.se/dataservice.
- **Karriere.NRW**: official developer documentation distinguishes its authenticated internal ATS API from the free Open.NRW public interface; Open.NRW data is under Datenlizenz Deutschland – Namensnennung 2.0. The configured endpoint did not return a readable payload through this channel. Verify the exact Open.NRW endpoint/schema, attribution metadata and application URL before treating the integration as passed. Source: https://developer.karriere.nrw/.
- **Spain ECYL**: official dataset catalogue documents a regional open dataset and CC BY 4.0 ES, but the configured records endpoint did not return a readable payload through this channel. Technical schema, live open-job count and original application URLs remain unverified.
- **DOL SeasonalJobs**: official feed documentation explicitly permits job-search websites/intermediaries to extract/index the documented feeds, but the dated ZIP payloads were not validated in this run. Keep disabled pending archive integrity, schema, job count and application/contact instructions.

### Actual search-path scope in deployed code

The deployed function's live-search source tasks are stored jobs via `search_jobs_unified`, Remotive, Arbeitnow and Jobicy, with USAJOBS conditionally added. The direct search handler does not directly call Himalayas, Remote OK, YubHub, Lever, Ashby, ECYL, Karriere.NRW or JobAd Links in that task list. Jobs with those source labels can be served from the stored-job registry or an independent import/sync path. Do not claim these are live external fetches on every user search without tracing the separate sync/import workers.

The current code retains per-instance source-fetch concurrency gating, response-size handling and settled-source failure isolation. The concurrency gate is process/instance-local, not a distributed global limit. Jobicy/Remote OK/Himalayas provider-specific intervals and attribution/apply restrictions must be enforced by their own sync paths, not assumed from the generic fetch slot.

### Classification corrections and action status

- **Documented API/feed, technically inspected with jobs and original links in this run:** Arbeitnow, Remote OK, Himalayas. Numeric HTTP status remains unobserved by this inspection channel; record as content/schema inspection, not a numeric HTTP test.
- **Documented API/feed, endpoint/schema test pending:** Jobicy, Remotive, YubHub, Sweden JobAd Links, Karriere.NRW Open.NRW, Spain ECYL, DOL SeasonalJobs.
- **Credentials required for API access but public-data reuse terms are explicit:** USAJOBS. Keep API key server-side; current registry indicates an existing integration, but the last recorded sync is 2026-12-03.
- **Official application links only / no public reuse feed verified:** Marriott Careers, Hilton Careers, Accor Careers and other employer portals unless a specific documented API/feed and reuse permission is separately established.
- **Approval/contract required:** Adzuna beyond evaluation, publisher/affiliate APIs such as WhatJobs and ZipRecruiter, and ATS/employer feeds where board-specific third-party redistribution permission is not established. Stripe remains gated pending written permission.
- **Unavailable/prohibited:** do not use undocumented scraping, bypass auth/CAPTCHA, evade rate limits, or redistribute data contrary to source-specific terms. A failed inspection-channel request alone is classified as unverified, not prohibited.

### Outstanding work

1. Obtain runtime-level HTTP status/header evidence and validate apply-link targets for each feed; the web inspection interface does not expose numeric status codes consistently.
2. Reconcile the ten enabled source records with null sync telemetry and trace the independent sync/import workers. Do not update sync counters manually.
3. Investigate the 181 stored `not_found` application-link statuses (Arbeitnow 114, Jobicy 61, Platsbanken 5, YubHub 1) with bounded, rate-limited rechecks; do not bulk-delete.
4. Improve country completeness for 540 active rows (Arbeitnow 163, Himalayas 161, Jobicy 151, YubHub 30, Accor 25, plus the remaining rows) only from explicit source evidence.
5. Apply freshness/expiry rules, especially null or old publication timestamps and source-specific expiry; do not mark a row fresh merely because it remains `status='active'`.
6. Complete a per-record legal/technical decision for all 67 Discovery and 31 Approval Required records; the registry metadata is inventoried but not every candidate has an endpoint test or definitive legal ruling.
7. Review public-function security and JWT/abuse protections before any code deployment.

No job/source/user/subscription/quota rows were modified. No endpoint was added or enabled. No Edge Function deployment occurred. This update changes this audit document only.


## Scheduled audit run — 2026-12-12

### Fresh repository and production comparison

- Repository: `ehab3333/Global-career-Ai`, default-branch `supabase/functions/smooth-endpoint/index.ts`.
- GitHub blob SHA: `720cdcd786515f7a83b083291e28eff78bb95ad8`; 55,726 characters / 1,371 lines.
- Supabase project: `wnmyermxwujdgfqmlngx`; Edge Function `smooth-endpoint`, ACTIVE, version 158, `verify_jwt=false`.
- Retrieved the full GitHub source and the full deployed function bundle. The deployed metadata identifies the same version and its source content matches the repository file; no code deployment was performed.
- Security remains a release blocker: JWT verification is disabled at the platform layer. The handler restricts browser Origin but that is not authentication (non-browser clients can omit Origin). The function uses the service-role key for stored-job RPC access. Do not assume CORS is an authorization boundary. Review rate limiting, abuse controls and all public operations before changing this setting or deploying.

### Current source registry — read-only database snapshot

A schema-aware read of `public.job_sources` returned 110 records:

| Registry state | Enabled | Records | Missing last_sync_at | Sum last_sync_count |
|---|---:|---:|---:|---:|
| active | yes | 6 | 4 | 70 |
| connected | yes | 6 | 6 | 0 |
| approval_required | no | 31 | 31 | 0 |
| discovery | no | 67 | 67 | 0 |
| **Total** | **12** | **110** | **108** | **70** |

The only non-zero recorded sync counts are on the two Sweden/USA government records; the aggregate is 70 (49 Platsbanken and 21 USAJOBS). This telemetry is not a reliable sync-health ledger: enabled sources have stored jobs while their sync metadata is blank. No metadata was manually edited.

The registry contains the following current enabled integrations: Arbeitnow, Karriere.NRW, Himalayas, Jobicy, JSearch - OpenWeb Ninja, Lever - Spotify, Remote OK, Spain ECYL, Sweden JobAd Links, Sweden Platsbanken, USAJOBS and YubHub. Enabled/connected is an administrative flag, not proof of a live feed test or current permission to republish.

### Current stored-job snapshot

A grouped read of `public.jobs` by `source_name`, restricted to `status='active'`, returned 18 source groups and 2,593 active rows in those groups:

| Stored source | Active | Missing country | Reachable apply link | not_found | Remote |
|---|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 163 | 1,073 | 160 | 137 |
| Jobicy | 452 | 151 | 379 | 73 | 322 |
| Himalayas | 375 | 161 | 311 | 0 | 375 |
| Sweden JobAd Links | 116 | 0 | 114 | 0 | 0 |
| YubHub | 78 | 30 | 67 | 1 | 29 |
| Sweden Platsbanken | 77 | 0 | 57 | 7 | 0 |
| USAJOBS | 63 | 0 | 63 | 0 | 0 |
| Marriott Careers | 54 | 2 | 54 | 0 | 0 |
| Remote OK | 40 | 6 | 40 | 0 | 19 |
| Hilton Careers | 29 | 1 | 29 | 0 | 0 |
| Lever - Spotify | 25 | 1 | 23 | 1 | 6 |
| Accor Careers | 25 | 25 | 23 | 2 | 0 |
| Germany Karriere.NRW Open Data | 9 | 0 | 6 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 0 | 4 | 0 | 0 |
| Ashby - Deepgram | 3 | 0 | 3 | 0 | 1 |
| Ashby - Vetcove | 2 | 0 | 2 | 0 | 2 |
| Ashby - Goodie AI | 1 | 0 | 1 | 0 | 0 |
| **Total** | **2,593** | **540** | **2,249** | **244** | **891** |

These are database status fields, not fresh HTTP checks. Rows without an apply-link status are not counted as reachable or not_found. The 540 missing-country rows are concentrated in Arbeitnow (163), Himalayas (161), Jobicy (151), YubHub (30), Accor (25), Remote OK (6), Marriott (2), Hilton (1) and Lever/Spotify (1). Do not infer a country from an employer name or broad region. The latest stored `source_published_at` values in this snapshot range from 2026-10-02 (Goodie AI) through 2026-12-05 (Jobicy); several sources have latest stored publication dates of Dec 3–5, so database-active does not mean newly published or still open.

### Current production search path — re-read from deployed source

The live request task list in version 158 is:
- Stored jobs via `search_jobs_unified`.
- Remotive.
- Arbeitnow.
- Jobicy.
- JSearch conditionally for supported country + non-empty keyword.
- USAJOBS conditionally for US/global/empty country searches.

The request handler does not directly call Himalayas, Remote OK, YubHub, Lever, Ashby, ECYL, Karriere.NRW or Sweden JobAd Links in its per-search fetch task list. Those rows can be served from stored jobs, but their ingestion/migration path must be identified separately before claiming they are fetched on every search. Repository code search for direct writes to `job_sources.last_sync_at/last_sync_count` did not identify a source sync writer in the searched default-branch files; the existing `job-report-review` function exposes a `source_quality` read action, not proof of a sync worker. Further repository-wide workflow/cron inspection is still required.

The search function has `Promise.allSettled` at the external-source aggregation boundary, bounded response parsing and per-instance fetch concurrency. The gate is not a distributed global limiter. Stored-job RPC requests are assembled separately and awaited with `Promise.all`; failures are surfaced as a stored-search failure rather than silently treated as a successful empty result. The direct-search handler still has `verify_jwt=false`, and Origin checking alone does not protect a public endpoint.

### Classification and operational decision

- **Documented API/feed, content/schema previously inspected with job records and original links:** Arbeitnow, Remote OK, Himalayas. The inspection channel used in the prior audit did not expose numeric HTTP status consistently; this is not a substitute for a runtime test recording status, headers and latency.
- **Documented API/feed, but current endpoint test or sync evidence still pending:** Jobicy, Remotive, YubHub, Sweden JobAd Links, ECYL, Karriere.NRW Open.NRW, DOL SeasonalJobs. A source's presence in stored jobs does not prove its configured endpoint was tested in this run.
- **Documented API with credentials:** USAJOBS; keep API key server-side. The registry's last recorded sync is 2026-12-03.
- **Official application links only unless separate permission/feed is documented:** Marriott Careers, Hilton Careers, Accor Careers and other employer career portals. A public career page is not by itself permission to scrape or republish.
- **Approval/contract required:** Adzuna for ongoing commercial/publisher use, WhatJobs and ZipRecruiter publisher routes, Stripe pending written approval, and employer/ATS feeds where third-party reuse rights are not established.
- **Unavailable/prohibited method:** undocumented scraping, bypassing authentication/CAPTCHA, evading rate limits, or redistributing data contrary to provider terms. A blocked inspection request alone is classified as unverified, not prohibited.

### Work completed and remaining blockers

- Re-read the full current search function, current audit document, source registry schema, all 110 source rows, and active job aggregates.
- Corrected the source-audit snapshot with the current database column names and the 2,593-row grouped result above.
- No jobs, source records, user records, quotas or subscriptions were changed. No endpoint was enabled. No Edge Function was deployed.
- Still required: runtime-level HTTP status/header/latency evidence and bounded apply-link validation; trace the actual import/sync workers and repair telemetry only through their genuine successful run path; audit each of the 67 Discovery and 31 Approval Required records individually; verify the legal terms for every candidate; review old/expired listings and duplicates; obtain an authorized JWT/session for a live authenticated search test; complete a security review before any production deployment.

Last audit query time: 2026-12-12 (UTC database snapshot; exact per-row source publication timestamps are preserved in the query output).


### Additional official documentation review — 2026-12-12

1. **Greenhouse Job Board API** — Official vendor documentation confirms a public GET endpoint per employer board token, returning published jobs with `id`, `title`, `updated_at`, location, language and canonical `absolute_url`; `content=true` adds description, department and office data. Requests may be rate-limited. The documented application-submission POST is a separate authenticated operation and is not needed when linking applicants to the employer's original URL. This proves endpoint shape/availability, not a blanket commercial redistribution licence for every employer board. Classify per board as documented API + employer-specific reuse review; keep each board's original apply URL. Source: https://docs.greenhouse.io/job-board.html.
2. **Lever Postings API** — Official Lever documentation describes a public, per-company postings API intended to build job sites; published postings are publicly viewable, but the API is not a cross-company full-text search API and cannot expose internal jobs. Use one board/site slug at a time, retain its original hosted application link, and separately review employer/provider terms for the intended commercial aggregation. Source: https://github.com/lever/postings-api.
3. **Canada Job Bank** — The official Job Bank network page says external job boards may request an XML feed of Job Bank postings, but eligibility includes an active Canadian Business Number, a substantial volume of Canadian employer-submitted vacancies, free access for job seekers without an account, direct links back to Job Bank and other conditions. Global Career AI must not treat this as a public unauthenticated feed; classify as partnership/approval required and do not apply for access until the business eligibility and legal-entity requirements can be truthfully met. Source: https://www.jobbank.gc.ca/reseau.
4. **SmartRecruiters** — A third-party technical survey describes a public postings endpoint, but this is not sufficient evidence of official permission for commercial redistribution. Keep it as discovery only until SmartRecruiters' own current developer documentation and applicable terms confirm both endpoint access and display/reuse rights. Do not integrate based only on third-party examples.

These are documentation reviews, not new endpoint tests. No new source was enabled from this research.

### Automation audit — 2026-12-13

#### Repository / production comparison
- Re-fetched the complete default-branch `supabase/functions/smooth-endpoint/index.ts` and the active Supabase Edge Function.
- GitHub blob SHA: `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- Both files contain exactly 55,726 characters; direct decoded string comparison is an exact match.
- Supabase reports function version 158, status ACTIVE, `verify_jwt=false`.
- No Edge Function deployment was made. The full source was inspected; no safe production code change was justified in this run.

#### Current registry snapshot
Read-only query of `public.job_sources` returned 110 rows:
| Registry state | Enabled | Disabled | Rows with no last_sync_at |
|---|---:|---:|---:|
| active | 6 | 0 | 4 |
| connected | 6 | 0 | 6 |
| approval_required | 0 | 31 | 31 |
| discovery | 0 | 67 | 67 |
| **Total** | **12** | **98** | **108** |

The registry uses `is_enabled`, `sync_status`, `source_class` and `source_identity_status`; it has no generic `status` or `enabled` column. The 12 enabled records are not proof of current API health. Only Sweden Platsbanken (49) and USAJOBS (21) have non-zero recorded sync counts, both last recorded 2026-12-03. The remaining ten enabled records have null sync timestamps and zero recorded count.

#### Current active-job snapshot by source
The current read-only grouped query returned 2,593 active rows across 18 source names. Aggregate fields are:
- 540 active rows have no country.
- 891 active rows are marked remote.
- 2,239 active rows have `apply_link_status='reachable'`.
- 253 active rows have `apply_link_status='not_found'`.
- 101 active rows have other/unset link states.
- A deliberately approximate duplicate key (normalized title + company + country) found 2,478 distinct keys, leaving 115 duplicate candidates for manual/source-aware review. This is not a deletion instruction and is not a canonical duplicate count.

Per-source active rows / missing country / reachable / not_found:
| Source | Active | Missing country | Reachable | Not found |
|---|---:|---:|---:|---:|
| Accor Careers | 25 | 25 | 23 | 2 |
| Arbeitnow | 1,233 | 163 | 1,069 | 164 |
| Ashby - Deepgram | 3 | 0 | 3 | 0 |
| Ashby - Goodie AI | 1 | 0 | 1 | 0 |
| Ashby - Vetcove | 2 | 0 | 2 | 0 |
| Germany Karriere.NRW Open Data | 9 | 0 | 6 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 |
| Hilton Careers | 29 | 1 | 29 | 0 |
| Himalayas | 375 | 161 | 309 | 0 |
| Jobicy | 452 | 151 | 378 | 74 |
| Lever - Spotify | 25 | 1 | 20 | 5 |
| Marriott Careers | 54 | 2 | 54 | 0 |
| Remote OK | 40 | 6 | 40 | 0 |
| Spain ECYL Open Vacancies | 4 | 0 | 4 | 0 |
| Sweden JobAd Links | 116 | 0 | 114 | 0 |
| Sweden Platsbanken | 77 | 0 | 57 | 7 |
| USAJOBS | 63 | 0 | 63 | 0 |
| YubHub | 78 | 30 | 67 | 1 |

The grouped query's newest publication/last-seen timestamps show that some active records were last seen on 2026-12-03 through 2026-12-06; these should not be represented as live verified vacancies solely because `status='active'`. Accor's 25 active rows have no `source_published_at`; YubHub's 78 also have no publication timestamp. They need source-specific freshness policy and link rechecks.

#### Search-code review findings
- The current live-search task list directly calls the stored-job RPC, Remotive, Arbeitnow and Jobicy. It conditionally calls JSearch (country + keyword + configured key) and USAJOBS (eligible country scope + configured key).
- Himalayas, Remote OK, YubHub, Lever, Ashby, ECYL, Karriere.NRW and Sweden JobAd Links are not fetched directly in that request task list; their availability depends on stored ingestion/other processes. A registry row alone does not make a source part of the live request.
- The handler aggregates external sources with `Promise.allSettled`; failed external providers are isolated in source stats. Bounded response parsing and a per-instance fetch slot are present, but the concurrency gate is not distributed across Edge Function instances.
- The stored RPC is called in a separate `Promise.all`; an RPC error currently fails the stored-search operation instead of being counted as a source-level empty result.
- The RPC `search_jobs_unified` returns `created_at` but not `source_published_at`. The Edge Function maps stored rows' `posted_at` from `created_at`, so the date filter for stored jobs is based on ingestion/creation time rather than original publication time. This is a confirmed data-model limitation; do not claim that the selected 1/3/28-day filter precisely reflects original source publication dates for stored rows. Fix requires a carefully reviewed RPC return-schema change and caller compatibility test, not an ad hoc UI change.
- The date filter keeps rows whose publication/creation timestamp is absent. This is why old or undated records require a separate freshness rule; changing this behavior needs source-by-source validation to avoid dropping legitimate current vacancies.
- The remote classifier treats all Jobicy results as remote, consistent with Jobicy's remote-job API scope. Other sources should rely on explicit remote/workplace fields or reliable location/title evidence.
- The search deduplication key uses normalized title, company and country/location. The database-level approximate duplicate check is broader and does not authorize deletion.

#### Endpoint checks and classification update
- **DOL SeasonalJobs:** official feed page was successfully opened on 2026-12-13. It explicitly invites third-party job-search sites/intermediaries to extract and index data, says feeds update daily, and documents three JSON feeds: 790/790A H-2A job orders, 9142A H-2A applications, 9142B H-2B applications. Page says the data window is the previous 20 days; page last updated 2026-12-12 7 PM. Official page: https://seasonaljobs.dol.gov/feeds. The actual linked JSON payloads were not retrieved/validated in this run, so the source remains documented-feed / payload-test-pending, not a successful integrated source.
- **Ashby Linear:** public board endpoint was opened successfully again on 2026-12-13 and returned a non-empty JSON `jobs` array with IDs, titles, publication timestamps, `isListed`, `isRemote`, `workplaceType`, `jobUrl` and `applyUrl`. However, the response also contained old listings (including a 2021 publication date). It must filter `isListed=true`, validate original links, and apply a defensible freshness/expiry policy. This verifies a public board response and data shape, not employer-wide commercial redistribution permission. Endpoint: https://api.ashbyhq.com/posting-api/job-board/linear.
- **Remotive, Jobicy and YubHub:** direct opens through the available inspection channel returned “not accessible/internal error” rather than a response body. This is an inspection-channel limitation, not proof the providers are down. No new HTTP success or payload test is claimed for these three in this run.
- **DOL feed payloads:** the landing page is accessible, but actual JSON feed links were not retrieved in this run. No job count or application-link integrity result is claimed.

Classifications remain:
1. **Documented API/feed:** providers with official documented public/credentialed APIs or feeds, subject to each source's specific terms and tested endpoint state. Includes public board APIs (Greenhouse/Lever/Ashby) only per employer board; official public feeds such as DOL and Swedish JobStream; USAJOBS requires its API key. Do not infer commercial reuse permission solely from endpoint publicity.
2. **Official application links only:** employer career portals such as Marriott, Hilton and Accor unless an authorized feed/ATS endpoint and reuse rights are separately documented.
3. **Approval/contract/credentials required:** Canada Job Bank XML partnership, Adzuna commercial/publisher terms, WhatJobs and ZipRecruiter publisher programs, Careerjet paid data API, EURES access where official permission is not established, and employer-specific reuse cases with unclear rights.
4. **Unavailable/ineligible or prohibited method:** VDAB API is currently unavailable and its stated Belgian-organization/branch eligibility is not met; keep disabled. Undocumented scraping, bypassing login/CAPTCHA, evading rate limits, and reuse contrary to terms are not acceptable. A blocked inspection request is unverified, not automatically prohibited.

#### Outstanding blockers
- Need an authorized runtime capable of recording numeric HTTP status, headers, latency and bounded response bytes for the public endpoints; web-page inspection alone cannot provide all those metrics.
- Need to inspect the complete repository workflow/cron/Edge Function inventory to identify who imports stored jobs and who should update sync telemetry. The current `job_sources` snapshot does not prove a working scheduler.
- Need per-record review of all 67 Discovery and 31 Approval Required entries, including official source URL, country, language, terms, credentials/approval and a test result. This is not complete merely because the registry was read.
- Need bounded revalidation of the 253 `not_found` records and 101 other/unset link states; no mass deletion or deactivation performed.
- Need a source-aware duplicate review of 115 approximate candidates.
- Need authorized JWT/session to test a real authenticated user search. No credentials were requested or bypassed.
- Security review of `verify_jwt=false` and privileged database operations is a deployment blocker.

No job, source, user, quota, subscription or account data was changed. No source was enabled, no production code was changed, and no Edge Function was deployed.

Audit query date: 2026-12-13 (UTC database snapshot). Public DOL and Ashby inspection date: 2026-12-13.

#### DOL linked-payload follow-up — 2026-12-13
The three feed links exposed by the official landing page were followed once each. The inspection service returned “not accessible/internal error” for all three ZIP URLs, not an HTTP response:
- 790/790A: https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/jo/2026-12-13
- 9142A: https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2a/2026-12-13
- 9142B: https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/2026-12-13
No HTTP status, ZIP contents, JSON schema, job count or apply-link result is available from this attempt. Leave DOL at documented-feed / payload-validation-pending. Do not infer provider outage from the inspection tool error.


### Automation audit — 2026-12-14 (15:18 Africa/Cairo)

#### GitHub / production verification
- Re-fetched the complete GitHub `supabase/functions/smooth-endpoint/index.ts` (55,726 characters; blob SHA `720cdcd786515f7a83b083291e28eff78bb95ad8`). Retrieved the complete active Supabase function source (version 158, 55,726 characters). Direct decoded string comparison: exact match = true.
- Supabase metadata still reports `verify_jwt=false`. No deployment or auth-setting change was made.

#### Schema and source registry
- Confirmed `public.job_sources` and `public.jobs`. Important actual column names: registry uses `name, source_url, terms_url, country_code, integration_method, is_enabled, sync_status, last_sync_at, last_sync_count, source_class, source_identity_status`; jobs uses `source_name` (not `source`), `source_published_at`, `apply_link_status`, `apply_link_http_status`, `apply_link_checked_at`, `apply_url`, `job_url`, `is_remote`, `country`, `status`.
- Registry grouped snapshot: active/enabled 6 (5 official-government records + 1 third-party aggregator); connected/enabled 6 public_job_api; approval_required/disabled 31 (11 employer career sites, 1 public job API, 1 third-party aggregator, 18 unknown); discovery/disabled 67 (1 third-party aggregator, 66 unknown). Total 110.
- 108/110 records have null `last_sync_at`. The only non-zero recorded sync counts are Sweden Platsbanken 49 and USAJOBS 21, both dated 2026-12-03. Administrative state does not prove live health.
- One exploratory query initially used the wrong jobs column `source` and failed with undefined-column; corrected query used `source_name`. No writes were made.

#### Active jobs by source — read-only snapshot 2026-12-14
| Source | Active | Missing country | Reachable | Not found | Missing published date | Remote |
|---|---:|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 163 | 1,069 | 164 | 1,143 | 137 |
| Jobicy | 452 | 151 | 378 | 74 | 0 | 452 |
| Himalayas | 375 | 161 | 309 | 0 | 0 | 375 |
| Sweden JobAd Links | 116 | 0 | 114 | 0 | 0 | 0 |
| YubHub | 78 | 30 | 67 | 1 | 78 | 29 |
| Sweden Platsbanken | 77 | 0 | 57 | 7 | 0 | 0 |
| USAJOBS | 63 | 0 | 63 | 0 | 0 | 0 |
| Marriott Careers | 54 | 2 | 54 | 0 | 0 | 0 |
| Remote OK | 40 | 6 | 40 | 0 | 0 | 40 |
| Hilton Careers | 29 | 1 | 29 | 0 | 0 | 0 |
| Lever - Spotify | 25 | 1 | 20 | 5 | 0 | 6 |
| Accor Careers | 25 | 25 | 23 | 2 | 25 | 0 |
| Germany Karriere.NRW Open Data | 9 | 0 | 6 | 0 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 0 | 4 | 0 | 0 | 0 |
| Ashby - Deepgram | 3 | 0 | 3 | 0 | 0 | 1 |
| Ashby - Vetcove | 2 | 0 | 2 | 0 | 0 | 2 |
| Ashby - Goodie AI | 1 | 0 | 1 | 0 | 0 | 0 |
| **Total** | **2,593** | **540** | **2,239** | **246** | **1,246** | **1,042** |

These are database checker states, not live HTTP checks today. 1,246 active rows lack original publication dates (Arbeitnow 1,143, YubHub 78, Accor 25); do not treat ingestion/created timestamps as publication dates. 101? No: current aggregation has 2,239 reachable, 246 not_found, and 108 other/unset link states (2,593 total). The prior 2026-12-13 snapshot had different counts and is historical. No job was deleted or modified.

#### Classification from registry evidence
1. **Documented API/feed (technical test status must be tracked separately):** Arbeitnow, Jobicy, Himalayas, Remote OK, YubHub, Sweden JobAd Links, Sweden Platsbanken, USAJOBS (issued API credentials required), Karriere.NRW Open.NRW dataset/API, Spain ECYL open-data API, employer-specific Greenhouse/Lever/Ashby public board APIs, US DOL SeasonalJobs feeds (payload validation still pending), and credentialed JSearch/OpenWeb Ninja (key + publisher terms required). Public endpoint availability is not blanket commercial redistribution permission.
2. **Official application links only:** Marriott Careers, Hilton Careers, Accor Careers and employer/government portals without a validated public feed. Preserve original official apply links; no scraping workaround.
3. **Approval / contract / credentials required:** Canada Job Bank XML partnership; Adzuna commercial publisher licence; Careerjet paid Job Data API (free search API does not permit independent storage/indexing); Denmark Jobnet JobannonceService onboarding/technical agreement; EURES access where permission is not established; employer-specific board reuse where terms are unclear; USAJOBS/JSearch API credentials.
4. **Unavailable / not verified / prohibited method:** unknown/discovery records remain unverified, not automatically prohibited. VDAB remains unavailable for this project's current eligibility. Login/CAPTCHA bypass, rate-limit evasion, undocumented private endpoints, and reuse contrary to terms are prohibited and will not be attempted.

#### Code and quality findings
- Search code still maps stored-job `posted_at` from `created_at`, while `jobs.source_published_at` exists in the database. The RPC reviewed earlier did not expose this field. Date filtering therefore does not reliably represent original publication age for stored jobs; correction requires full RPC/caller compatibility tests.
- External source calls use `Promise.allSettled`; stored RPC failure is not equivalently isolated. Concurrency cap is per Edge Function instance, not distributed globally.
- Country, language, remote and expiry must use source-provided fields. Missing values remain unknown, not inferred from employer HQ or generic remote labels.

#### Tests and blockers
- No fresh endpoint request in this run produced independently recorded numeric HTTP status, headers, bounded response bytes and latency. Historical Ashby/DOL findings are not relabelled as today's tests.
- No valid JWT/session was available for authenticated user-search testing.
- Individual review of 67 discovery and 31 approval-required records remains incomplete; each needs official URL, jurisdiction/language, terms, API/feed evidence, credentials/approval, and a test status. Revalidation of 246 not_found rows, 108 other/unset link states and potential duplicates remains pending.
- No source was enabled, no job/source/user/quota/subscription data was changed, and no Edge Function was deployed.

Audit snapshot: 2026-12-14 15:18 Africa/Cairo. All Supabase queries in this run were read-only.


### Official-source research addendum — 2026-12-14

- **UK Department for Education — Teaching Vacancies (England):** official terms state that vacancy listings are reusable under the Open Government Licence, subject to exceptions, and explicitly describe API use. The service does not provide job-source data when no referrer is supplied to deter bots. Its current integration vision says it accepts API integrations from ATS providers or other publicly funded services whose scope/aims align with the service; a private commercial aggregator should therefore not assume API access. Classification: documented API/data licence with referrer and integration-eligibility constraints; request written confirmation before implementing a commercial connector. Official terms: https://teaching-vacancies.service.gov.uk/pages/terms-and-conditions ; integration vision: https://teaching-vacancies.service.gov.uk/pages/vision-statement . Current official search page showed 1,401 teacher/lecturer-filtered results when inspected, but that page count is not an API test or a count eligible for ingestion.
- **Denmark STAR Jobnet JobannonceService:** official onboarding page explicitly requires new service consumers to email spoc@star.dk with organization, address, contact and intended use; a signed connection agreement is required before test-environment access; production follows satisfactory testing. Classification is approval/connection agreement required, not an anonymous public feed. Official page: https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/webservice-til-import-og-eksport-af-jobannoncer .
- **France Travail:** current data.gouv service metadata states the job-offer API is no longer exposed on france-travail.io while distribution/reuse conditions are reviewed; organizations needing access must contact France Travail. Its employer documentation also says API data access is for developers who sign a licence contract. Classification: approval/licence required; the public job-search website is not a substitute API or permission to scrape. Official pages: https://www.data.gouv.fr/dataservices/api-offres-demploi and https://www.francetravail.fr/employeur/vos-recrutements/informez-vous-sur-vos-services-d/france-travail-donne-plus-de-vis.html .
- **Sweden JobStream:** official API documentation currently describes snapshot, stream and Atom feed endpoints for all currently published Swedish Public Employment Service job ads, under CC0. This reinforces JobStream as a documented public bulk/incremental route that should complement the existing Platsbanken/JobAd Links integration rather than create duplicate independent job identities. Documentation: https://jobstream.api.jobtechdev.se/ . No endpoint was probed in this addendum.

These findings are documentary research only; they do not claim a fresh HTTP status, payload, vacancy count, application-link check, or permission for Global Career AI to use a restricted integration. No source was enabled.


### Automation audit — 2026-12-15 15:08 Africa/Cairo

#### Live repository/production integrity check
- Read the complete default-branch `supabase/functions/smooth-endpoint/index.ts` (55,726 characters; Git blob `720cdcd786515f7a83b08329128eff78bb95ad8`) and the complete deployed `smooth-endpoint` file.
- Exact string comparison: **MATCH** (55,726 vs 55,726 characters).
- Supabase reports `smooth-endpoint` **ACTIVE v158**, `verify_jwt=false`, deployed file SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- The live function's direct search task list is: stored RPC, Remotive, Arbeitnow, Jobicy, conditional JSearch, and conditional USAJOBS. The other registry sources are not direct live-search adapters in this function.
- Fetch helper has a per-instance semaphore of 4 concurrent external requests, an 8 MiB response-body cap, and a 10-second timeout; HTTP non-2xx throws. `Promise.allSettled` isolates each top-level source task. The cap is not distributed across function instances. The stored-job adapter uses `Promise.all` for its RPC page/alias requests, so one RPC error can fail the stored adapter as a unit, although other external adapters remain isolated.
- No code was deployed and no production configuration was changed.

#### Read-only database snapshot — 2026-12-15
- `public.job_sources`: **110** rows; **12 enabled**, **98 disabled**; **67 discovery**, **31 approval_required**; **108 rows have no last_sync_at**.
- `public.jobs`: **2,593 active** rows; **540 missing country**; **1,246 missing source_published_at**; **1,042 remote**; **2,239 apply links marked reachable**, **253 not_found**, **101 other/unset link states**. Link states are database records, not a fresh HTTP recheck.
- Active jobs by source and current stored link/date quality:

| Source | Active | Missing country | Missing source date | Reachable | Not found |
|---|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 163 | 1,143 | 1,069 | 164 |
| Jobicy | 452 | 151 | 0 | 378 | 74 |
| Himalayas | 375 | 161 | 0 | 309 | 0 |
| Sweden JobAd Links | 116 | 0 | 0 | 114 | 0 |
| YubHub | 78 | 30 | 78 | 67 | 1 |
| Sweden Platsbanken | 77 | 0 | 0 | 57 | 7 |
| USAJOBS | 63 | 0 | 0 | 63 | 0 |
| Marriott Careers | 54 | 2 | 0 | 54 | 0 |
| Remote OK | 40 | 6 | 0 | 40 | 0 |
| Hilton Careers | 29 | 1 | 0 | 29 | 0 |
| Lever - Spotify | 25 | 1 | 0 | 20 | 5 |
| Accor Careers | 25 | 25 | 25 | 23 | 2 |
| Germany Karriere.NRW Open Data | 9 | 0 | 0 | 6 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 0 | 0 | 4 | 0 |
| Ashby - Deepgram | 3 | 0 | 0 | 3 | 0 |
| Ashby - Vetcove | 2 | 0 | 0 | 2 | 0 |
| Ashby - Goodie AI | 1 | 0 | 0 | 1 | 0 |

#### Important correction: source publication date mapping
- Direct inspection of `pg_get_functiondef(public.search_jobs_unified(...))` confirms the RPC explicitly selects `j.source_published_at AS created_at`; the deployed adapter maps `row.created_at` to `posted_at`. Therefore the earlier note that this mapping necessarily used ingestion time was **incorrect** and is superseded.
- The remaining genuine data-quality issue is that 1,246 active rows have `source_published_at IS NULL`; for those rows the search handler cannot enforce a reliable publication-date cutoff and currently allows missing dates through. Do not substitute ingestion time as if it were the publisher's date.

#### Bounded endpoint test in this run
- **Remote OK public API**: opened `https://remoteok.com/api` successfully in the web inspection channel; response identified as `application/json` and contained a non-empty array. Inspected sample records included `id`, `date`, `company`, `position`, `location`, `description`, `apply_url`, `url`; sample posting dates were 2026-12-14 and apply/listing URLs were canonical `remoteOK.com/remote-jobs/...` links. The first record's legal notice requires a follow link to the Remote OK listing and visible source credit; do not use its logo without written permission. This is a **successful response/schema/sample-link check**, not a full-feed count or a revalidation of all stored Remote OK jobs. Endpoint: https://remoteok.com/api .
- **Jobicy**: current official documentation now prefers `GET https://jobicy.com/api/jobs`, supports cursor pagination, and states public results are from the last 7 days with a 3-hour publication delay. The deployed v158 code still calls the documented legacy-compatible `/api/v2/remote-jobs` route with `count=30` and optional `tag`/`geo`; the official docs say that legacy route is retained. Public responses must retain the Jobicy listing URL and visible credit. Optional commercial API-key mode can expose direct ATS URLs and is separately metered ($0.01 per available direct application URL); no key or paid call was used. Official docs: https://jobicy.com/jobs-rss-feed and https://github.com/Jobicy/remote-jobs-api . Direct endpoint response could not be obtained in this run, so no fresh Jobicy HTTP test is claimed.
- **We Work Remotely**: official public RSS feed is documented for reuse with attribution/link-back: https://weworkremotely.com/remote-jobs.rss . Its RSS landing page explicitly says anyone may use the feed if links are attributed to WWR. The feed URL could not be opened by the inspection channel in this run; therefore it is a **documented feed, technical test pending**, not a successful integration. Official page: https://weworkremotely.com/remote-job-rss-feed .
- **SmartRecruiters**: official Posting API docs describe public company-specific postings endpoints and say the Posting API is available without authentication by design; the customer API also supports authenticated credentials. Endpoint pattern is per company identifier, not a global jobs feed. Use only public postings and preserve the company posting URL; do not use customer/internal credentials or assume global republication rights. Documentation: https://developers.smartrecruiters.com/docs/posting-api and https://developers.smartrecruiters.com/docs/endpoints . No specific employer endpoint was tested.
- **Workable**: official documentation describes authenticated account-level `/spi/v3/jobs` access requiring an account-generated token with `r_jobs`; only `published` jobs should be displayed. It also documents public account career-page endpoints, but they are per-employer and are not a global feed. Treat individual company use as requiring employer authorization/token or confirmation of public endpoint terms; no Workable endpoint was tested. Docs: https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page and https://workable.readme.io/reference/jobs .

#### Classification guidance
- **Documented API/feed route (subject to endpoint test and source-specific terms):** Arbeitnow, Jobicy, Remotive, Remote OK, Himalayas (own-site display only; no onward syndication), Sweden Platsbanken/JobStream, Sweden JobAd Links, Germany Karriere.NRW Open.NRW, Spain ECYL, USAJOBS (registered API key), Greenhouse/Lever/Ashby employer-board APIs, We Work Remotely RSS (attribution required), SmartRecruiters public Posting API (per company).
- **Official application/careers pages only until a permitted feed is established:** Accor, Marriott, Hilton and other employer pages without a validated public feed for this project. A public ATS page alone is not a global republication licence.
- **Approval, credentials, contract or partner onboarding required:** Canada Job Bank, France Travail, Denmark STAR Jobnet, Finland Job Market Finland, Norway NAV private JWT feed, Adzuna commercial ongoing use, Careerjet paid Job Data API, Jooble publisher program, Reed API credentials, WhatJobs/ZipRecruiter publisher programs, Japan Hello Work approved service organizations, EURES access/redistribution route, Workable account tokens, employer-specific boards where reuse permission is not documented.
- **Unavailable/restricted for current project absent a formal route:** any endpoint requiring bypass of CAPTCHA, login, bot controls, rate limits, or terms; do not use unofficial mirrors. Belgium VDAB remains unapproved for this project pending written access/terms clarification, not a claim that the service itself is prohibited.

#### Outstanding blockers
- Inspect all 67 discovery rows and 31 approval_required rows individually; the registry's status is not proof of a legal or technical integration.
- Recheck the 253 stored `not_found` apply links and 101 other/unset link states using low-rate checks; do not bulk delete.
- Resolve missing country for 540 rows and missing publisher date for 1,246 rows using source data only; do not infer country or date from employer/name or ingestion time.
- Review duplicate identity using stable source IDs and canonical URLs before changing records.
- Run authorized authenticated end-to-end website search with a valid JWT; none was available in this run.
- Security review of `verify_jwt=false` remains required before changing deployment/auth configuration. No JWT, user credentials, or service secrets were requested or exposed.
- No source registry rows, jobs, users, quotas, subscriptions, or function code were modified in this run.

Audit timestamp: **2026-12-15 15:08 Africa/Cairo**. This addendum contains a read-only Supabase audit, a complete GitHub/deployed-code equality check, one successful Remote OK public API payload check, and documented-only findings for endpoints that could not be fetched.

### Automation audit — 2026-12-16 15:51 Africa/Cairo

#### Repository / production verification
- Read the complete GitHub default-branch `supabase/functions/smooth-endpoint/index.ts` (55,726 characters; blob SHA `720cdcd786515f7a83b083291e28eff78bb95ad8`) and retrieved the complete deployed Edge Function file.
- Supabase reports `smooth-endpoint` ACTIVE v158, `verify_jwt=false`, deployed SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- Exact full-text comparison performed in this run: **MATCH** (55726 GitHub characters; 55726 deployed characters).
- No code deployment or production setting change was performed.

#### Read-only Supabase snapshot — 2026-12-16
- Project status: `ACTIVE_HEALTHY` (region eu-west-1).
- `public.job_sources`: 110 rows. Enabled: 12 (6 active government/aggregator records + 6 connected public API records); disabled: 98 (31 approval_required, 67 discovery). Only 2 records have `last_sync_at`; 108 have none. The two recorded sync counts remain Sweden Platsbanken 49 and USAJOBS 21, dated 2026-12-03. Registry status is not proof of a current successful sync.
- Correct schema fields confirmed: `sync_status`, `source_class`, `is_enabled`, `last_sync_at`, `last_sync_count` (not `status`/`enabled`). An initial read-only aggregate used incorrect column names and returned PostgreSQL 42703; it made no changes and was immediately corrected.
- `public.jobs` current aggregate: 2,593 active jobs across 18 source names; 540 missing country; 1,246 missing `source_published_at`; 1,042 marked remote; 2,239 apply links stored as reachable; 246 not_found; 108 other/unset link states. These are stored checker values, not a live audit of every link.
- Source-level active counts and quality metrics are recorded in the preceding 2026-12-15 table; this run confirmed the aggregate totals independently.

#### Endpoint test performed — Arbeitnow
- Opened the official public endpoint `https://www.arbeitnow.com/api/job-board-api` in this run. The inspection service identified `application/json`, returned a non-empty top-level `data` array, and exposed real vacancy records with `slug`, `company_name`, `title`, `description`, `location`, `remote`, `tags`, `job_types`, `created_at`, and canonical listing `url` values on `www.arbeitnow.com/jobs/...`.
- Sampled actual listing records including Germany-based roles and an explicitly remote Europe-based role. The listing URL is the original source destination and must be retained.
- Limitation: the web inspection response did not expose the numeric HTTP status or response headers. Therefore this is a successful content/schema/sample-listing inspection, **not** a strict HTTP-status-verified pass under this audit's acceptance rule. No total feed count is claimed. Source page: https://www.arbeitnow.com/api/job-board-api .
- Additional current endpoint attempts: Jobicy, Remotive, Karriere.NRW, ECYL and We Work Remotely feed were inaccessible through this inspection channel. This is a tooling/access limitation, not proof that those services are offline. No success is claimed for them in this run. Sweden JobAd Links root was readable as an empty documentation/root response only; no jobs payload was validated.

#### Current implementation review
- Production direct search tasks remain: stored-job RPC, Remotive, Arbeitnow, Jobicy, conditional JSearch, and conditional USAJOBS. Other registered sources are not direct adapters in this function; their presence in the registry or jobs table does not prove a live ingestion path.
- Stored-job search uses `Promise.all` for its RPC page/alias requests and throws if any RPC request fails; the external source tasks are isolated with top-level `Promise.allSettled`. Thus a stored-RPC subrequest failure can fail the stored adapter as a whole, while external adapters remain independently settled.
- Existing per-instance fetch controls remain 4 concurrent external requests, 8 MiB response cap and 10-second timeout. The concurrency cap is not globally coordinated across Edge Function instances.
- Stored search maps RPC `created_at` (which the previously inspected RPC definition aliases from `source_published_at`) to `posted_at`. Do not substitute ingestion timestamps. The genuine remaining freshness issue is 1,246 active rows with no original source publication timestamp.
- Deduplication currently uses normalized title + company + country/location. This can collapse distinct requisitions with identical labels or fail to unify the same requisition where location strings differ; source IDs/canonical URLs should be preferred in a future reviewed change. No dedupe logic was changed.
- Missing country, language and remote eligibility must remain unknown unless the source supplies reliable fields; do not infer them from employer headquarters or generic remote wording.

#### Classification and outstanding work
- Documented API/feed route (terms and individual test still required): existing public aggregators and government datasets described in the inventory; Sweden JobStream is a transport for the existing Platsbanken identity, not a new provider; Greenhouse/Lever/Ashby/SmartRecruiters remain employer-board-specific, not global feeds.
- Official career/application links only: Accor, Marriott, Hilton and employer pages for which a permitted feed has not been established.
- Approval/credentials/contract required: Canada Job Bank partnership, France Travail, Denmark Jobnet, Adzuna commercial licence, Careerjet paid data API, Workable employer token, and other provider/board-specific approval cases in the registry.
- Unavailable/restricted: unknown discovery candidates until individually resolved; no CAPTCHA/login/rate-limit bypass, undocumented private endpoint, or reuse contrary to provider terms.
- Still incomplete: individual review of 67 discovery + 31 approval_required rows; strict HTTP-status/header/body-size/latency checks for each candidate; revalidation of 246 not_found + 108 other/unset apply links; duplicate audit by stable source ID/canonical URL; country/language/remote/expiry verification; authenticated end-to-end search test with authorized JWT.
- `verify_jwt=false` remains a security-review blocker. No valid user JWT was available; no credentials were requested or exposed.
- No source/job/user/quota/subscription data changed. No source was enabled or disabled. No database write and no deployment occurred.

Audit timestamp: **2026-12-16 15:51 Africa/Cairo**. Documentation-only change.

### Automation audit — 2026-12-17 15:26 Africa/Cairo

#### Live repository / production verification
- Re-read complete GitHub `supabase/functions/smooth-endpoint/index.ts` and retrieved complete deployed `smooth-endpoint`.
- GitHub: 55,726 characters; blob SHA `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase: ACTIVE v158; deployed file 55,726 characters; exact full-text match: **true**.
- Deployment metadata: `verify_jwt=false`; deployed SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No deployment, setting, database, source, or job changes.

#### Current registry inventory — read-only, 2026-12-17
110 rows: 6 active + 6 connected (all 12 enabled); 31 approval_required disabled; 67 discovery disabled. Only 2 rows have `last_sync_at`; 108 have none. The two recorded syncs remain Platsbanken (49) and USAJOBS (21), dated 2026-12-03.

**Active (6):**
- Germany Karriere.NRW Open Data — Germany / North Rhine-Westphalia; Open.NRW JSON search/detail API; DL-DE-BY-2.0 attribution/modification note; no fresh payload test this run.
- JSearch - OpenWeb Ninja — country-scoped commercial API; requires `JSEARCH_API_KEY`; no fresh provider response test this run.
- Spain ECYL Open Vacancies — Castilla y León, Spain; Opendatasoft Explore API; CC BY 4.0 ES; prior registry note records HTTP 200, not repeated now.
- Sweden JobAd Links — Sweden; JobTech public API, CC0; no fresh payload test this run.
- Sweden Platsbanken — Sweden; official JobSearch API; JobStream v2 is overlapping snapshot/stream transport for same job identity, not a separate provider; prior 2026-12-04 stream check recorded 200 / 18 records.
- United States USAJOBS — US federal jobs; registered API credentials required; last recorded sync 2026-12-03.

**Connected (6):**
- Arbeitnow — public JSON job-board API; multi-country, Germany-heavy.
- Himalayas — public remote-job API; own-site display terms and original applicationLink/attribution restrictions apply.
- Jobicy — public jobs API; cursor pagination, source credit and original Jobicy listing URL required.
- Lever - Spotify — employer-specific public Lever postings API.
- Remote OK — public JSON API; follow link and visible source credit required; no logo without written permission.
- YubHub — registry calls it a public API, but exact endpoint/reuse terms still not sufficiently evidenced.

**Approval required (31):** Accor Careers; Adzuna API; Ashby - Constructor; Ashby - Deepgram; Ashby - Goodie AI; Ashby - Hire Hangar; Ashby - Hostinger; Ashby - Linear; Ashby - n8n; Ashby - Perchwell; Ashby - Reflow; Ashby - Take In; Ashby - Vetcove; Canada Job Bank; Careerjet Job Data API; Denmark Jobnet JobannonceService; EURES - European Job Mobility Portal; Fantastic.jobs API; Finland Job Market Finland; France Travail; Greenhouse - Stripe; Hilton Careers; Japan Hello Work Internet Service; Jooble API; Marriott Careers; Norway Arbeidsplassen NAV; Reed API; Spain Empléate; TheirStack API; WhatJobs Publisher/Affiliate; ZipRecruiter Publisher.

**Discovery (67; not validated/approved):** Abu Dhabi Government Jobs; Ashby Public Job Posting API (Employer Boards); Australia APS Jobs; Austria AMS Jobroom; Belgium Actiris; Belgium Le Forem; Belgium VDAB; Brazil SINE - Emprega Brasil; Bulgaria Employment Agency; Chile Bolsa Nacional de Empleo; Chile Empleos Públicos; Colombia Servicio Público de Empleo; Croatia HZZ Burza rada; Czechia Labour Office; Czechia MPSV Open Vacancies; Denmark Jobnet; Dubai Careers; Egypt Government Jobs Portal - CAOA; Egypt Ministry of Labour - Egyptian Work Platform; Estonia Töötukassa; Findwork API; Freehire Commercial Jobs API; Germany Bundesagentur für Arbeit Jobsuche; Greece DYPA; Iceland Directorate of Labour; India National Career Service; Indonesia Karirhub SIAPkerja; Ireland JobsIreland; Italy Cliclavoro; Jobiba Public Jobs API; Latvia State Employment Agency; Lets Employ SourceTracker oJobPub; Lever Public Postings API; Lithuania Užimtumo tarnyba; Luxembourg ADEM; Malaysia MYFutureJobs; Mexico Servicio Nacional de Empleo - Portal del Empleo; Netherlands Werk.nl; New Zealand Government Jobs; New Zealand Work and Income Jobs; NHS Jobs (England & Wales); Pakistan Overseas Employment Corporation; Peru Empleos Perú; Philippines PhilJobNet; Poland ePraca; Portugal IEFP Online; Romania ANOFM; Rwanda Civil Service Recruitment Portal; Saudi Arabia Jadarat; Singapore MyCareersFuture; Slovakia Employment Services; Slovenia Employment Service; South Africa Department of Employment and Labour Vacancies; South Africa DPSA Vacancy Circular; South Korea Work24; Spain Feina Activa SOC; Switzerland Federal Jobs Portal; The Muse API; Türkiye İŞKUR; UAE Federal Government Jobs - iRecruitment; UK Civil Service Jobs; UK DfE Teaching Vacancies; UK Find a Job; US DOL SeasonalJobs Feeds; Vietnam National Employment Exchange; Workcamino Data Sources; Workforce Australia.

The full registry's `source_url`, `terms_url`, country code, integration method, and review-note fields remain the row-level source of truth. A NULL country code is unknown, not a basis for guessing. Administrative state is not proof of API health or reuse rights.

#### Fresh public endpoint payload inspection — 2026-12-17
Three public endpoints were opened by the web inspection service and returned parseable, non-empty JSON. The inspection interface does not expose numeric HTTP status or response headers; therefore these are **payload/schema observed only**, not strict 2xx acceptance passes.

1. **Remote OK** — https://remoteok.com/api
   - `application/json`; non-empty top-level array.
   - Sample records contain `id`, `date`, `company`, `position`, `location`, `description`, `apply_url`, `url`; sampled posting date includes 2026-12-16.
   - Canonical application/listing URL points to Remote OK job page. Embedded terms require a follow link and visible source credit; logo requires written permission.
   - No full-feed count or all-record link validation.

2. **Arbeitnow** — https://www.arbeitnow.com/api/job-board-api
   - `application/json`; non-empty top-level `data` array.
   - Sample fields: `slug`, `company_name`, `title`, `description`, `location`, `remote`, `tags`, `job_types`, `created_at`, canonical `url` on `www.arbeitnow.com/jobs/...`.
   - Sampled German roles and explicit remote metadata. Keep original Arbeitnow listing URL; do not infer employer application URLs.
   - No total feed count or all-record URL check.

3. **Jobicy** — https://jobicy.com/api/jobs
   - `application/json`; `jobCount=100`, 100 records in `jobs`, `hasMore=true`, and `nextCursor` present.
   - Sample fields: `id`, `url`, `jobTitle`, `companyName`, `jobGeo`, `jobType`, `jobLevel`, `jobDescription`, `pubDate`, `expiryDate`, salary fields.
   - Feed `lastUpdate=2026-12-17T10:20:27Z`. Official response notice requires Jobicy credit/direct link and apply actions to original feed URL; preserve `url`. Only first page sampled; no pagination request made.

**Strict acceptance limitation:** no numeric HTTP status/headers were visible, so none of these three is marked as a fully passed endpoint under the requested HTTP 2xx + schema + jobs + original apply-link gate. Do not mark a source fully successful based on the content inspection alone.

**Remotive** — https://remotive.com/api/remote-jobs could not be opened by the inspection service in this run. This is not proof of outage; no current job count or success is claimed.

#### Stored jobs — corrected schema query, 2026-12-17
The actual `public.jobs` fields are `source_name`, `status`, `source_published_at`, `apply_url`, and `apply_link_status`. An exploratory read using non-existent `source` returned PostgreSQL 42703; no data changed. Corrected results:

| Source | Active | Missing source date | Missing apply URL | Stored reachable | Stored not_found |
|---|---:|---:|---:|---:|---:|
| Arbeitnow | 1,233 | 1,143 | 0 | 1,069 | 164 |
| Jobicy | 452 | 0 | 0 | 378 | 74 |
| Himalayas | 375 | 0 | 0 | 309 | 0 |
| Sweden JobAd Links | 116 | 0 | 0 | 114 | 0 |
| YubHub | 78 | 78 | 0 | 67 | 1 |
| Sweden Platsbanken | 77 | 0 | 0 | 57 | 7 |
| USAJOBS | 63 | 0 | 0 | 63 | 0 |
| Marriott Careers | 54 | 0 | 0 | 54 | 0 |
| Remote OK | 40 | 0 | 0 | 40 | 0 |
| Hilton Careers | 29 | 0 | 0 | 29 | 0 |
| Lever - Spotify | 25 | 0 | 0 | 20 | 5 |
| Accor Careers | 25 | 25 | 0 | 23 | 2 |
| Germany Karriere.NRW Open Data | 9 | 0 | 0 | 6 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 0 | 0 | 4 | 0 |
| Ashby - Deepgram | 3 | 0 | 0 | 3 | 0 |
| Ashby - Vetcove | 2 | 0 | 0 | 2 | 0 |
| Ashby - Goodie AI | 1 | 0 | 0 | 1 | 0 |

Totals: 2,593 active jobs; 1,246 missing original publication date; 0 missing apply_url in this grouped query. Stored link states: 2,239 reachable, 253 not_found, 101 other/unset. These are stored checker states, not live rechecks. Earlier snapshot records 540 missing country; no country/date was inferred. Language and remote eligibility were not revalidated across all jobs.

#### Code and safety review
- Direct search tasks in current v158 remain stored RPC, Remotive, Arbeitnow, Jobicy, conditional JSearch, conditional USAJOBS. Other registry rows are not direct adapters in this handler.
- Fetch controls: per-instance concurrency 4, response cap 8 MiB, timeout 10 seconds; top-level `Promise.allSettled` isolates source tasks. This is not a global distributed concurrency cap.
- Stored adapter uses `Promise.all` for internal RPC page/alias requests; one subrequest failure can fail that stored adapter while other top-level sources remain isolated.
- Deduplication relies on normalized title/company/country-or-location rather than always preferring provider stable ID/canonical URL. No destructive dedupe performed.
- RPC maps `source_published_at` through its `created_at` alias. Remaining data issue is null publisher dates on 1,246 active rows; do not substitute ingestion timestamps.
- `verify_jwt=false` remains a security-review blocker. No authorized JWT was available for authenticated end-to-end search test.

#### Outstanding completion gates
- 67 Discovery + 31 Approval Required are named above, but each still needs official URL/terms review and test or written approval evidence.
- Need a controlled HTTP test environment exposing numeric status, headers, latency, body size, schema, non-empty jobs, and canonical apply URLs for each candidate.
- Recheck 253 stored not_found + 101 other/unset links conservatively; do not auto-delete.
- Resolve missing country/date from source payload only; verify language, remote eligibility, expiry, and duplicate identity by provider ID/canonical URL.
- Obtain authorized JWT and complete security review before auth/config changes or deployment.
- No source/job/user/quota/subscription records or function code were changed. No deployment occurred.

Audit timestamp: **2026-12-17 15:26 Africa/Cairo**. Three payload/schema inspections completed; strict numeric HTTP 2xx proof remains unavailable in this inspection channel.


#### Registry country-code audit — 2026-12-17
Country codes were read directly from each `job_sources` row. `unspecified` means the database field is NULL and coverage must be confirmed from the provider's official documentation; it is not a guessed country.

- **Active:** Germany Karriere.NRW Open Data [unspecified; NRW scope in source notes]; JSearch - OpenWeb Ninja [unspecified; country-scoped requests]; Spain ECYL Open Vacancies [unspecified; Castilla y León scope in source notes]; Sweden JobAd Links [SE]; Sweden Platsbanken [SE]; United States USAJOBS [US].
- **Connected:** Arbeitnow [unspecified; multi-country]; Himalayas [unspecified; remote/global]; Jobicy [unspecified; multi-country/remote]; Lever - Spotify [unspecified; employer board]; Remote OK [unspecified; explicit job-level locations]; YubHub [unspecified; coverage not yet established].
- **Approval required:** Canada Job Bank [CA]; Finland Job Market Finland [FI]; France Travail [FR]; Japan Hello Work Internet Service [JP]; Norway Arbeidsplassen NAV [NO]; Spain Empléate [ES]; all other approval-required entries have NULL country_code in the current registry and require individual confirmation from their official source.
- **Discovery with country codes:** Abu Dhabi Government Jobs [AE]; Australia APS Jobs [AU]; Austria AMS Jobroom [AT]; Belgium Actiris [BE]; Belgium Le Forem [BE]; Belgium VDAB [BE]; Brazil SINE - Emprega Brasil [BR]; Bulgaria Employment Agency [BG]; Chile Bolsa Nacional de Empleo [CL]; Chile Empleos Públicos [CL]; Colombia Servicio Público de Empleo [CO]; Croatia HZZ Burza rada [HR]; Czechia Labour Office [CZ]; Denmark Jobnet [DK]; Dubai Careers [AE]; Egypt Government Jobs Portal - CAOA [EG]; Egypt Ministry of Labour - Egyptian Work Platform [EG]; Estonia Töötukassa [EE]; Germany Bundesagentur für Arbeit Jobsuche [DE]; Greece DYPA [GR]; Iceland Directorate of Labour [IS]; India National Career Service [IN]; Indonesia Karirhub SIAPkerja [ID]; Ireland JobsIreland [IE]; Italy Cliclavoro [IT]; Latvia State Employment Agency [LV]; Lithuania Užimtumo tarnyba [LT]; Luxembourg ADEM [LU]; Malaysia MYFutureJobs [MY]; Mexico Servicio Nacional de Empleo - Portal del Empleo [MX]; Netherlands Werk.nl [NL]; New Zealand Government Jobs [NZ]; New Zealand Work and Income Jobs [NZ]; Pakistan Overseas Employment Corporation [PK]; Peru Empleos Perú [PE]; Philippines PhilJobNet [PH]; Poland ePraca [PL]; Portugal IEFP Online [PT]; Romania ANOFM [RO]; Rwanda Civil Service Recruitment Portal [RW]; Saudi Arabia Jadarat [SA]; Singapore MyCareersFuture [SG]; Slovakia Employment Services [SK]; Slovenia Employment Service [SI]; South Africa Department of Employment and Labour Vacancies [ZA]; South Africa DPSA Vacancy Circular [ZA]; South Korea Work24 [KR]; Switzerland Federal Jobs Portal [CH]; Türkiye İŞKUR [TR]; UAE Federal Government Jobs - iRecruitment [AE]; UK Find a Job [GB]; Vietnam National Employment Exchange [VN]; Workforce Australia [AU].
- **Discovery with NULL country_code:** Ashby Public Job Posting API (Employer Boards); Czechia MPSV Open Vacancies; Findwork API; Freehire Commercial Jobs API; Jobiba Public Jobs API; Lets Employ SourceTracker oJobPub; Lever Public Postings API; NHS Jobs (England & Wales); Spain Feina Activa SOC; The Muse API; UK Civil Service Jobs; UK DfE Teaching Vacancies; US DOL SeasonalJobs Feeds; Workcamino Data Sources. Confirm scope from official metadata before mapping a country.
- No country code was filled or modified in the database during this audit.


#### Scheduled audit — 2026-12-18 15:39 Africa/Cairo

**Repository / production verification**
- Re-read the complete GitHub file `supabase/functions/smooth-endpoint/index.ts` and the complete deployed `smooth-endpoint` entrypoint.
- Production metadata: version 158; `verify_jwt=false`; deployed entrypoint SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- GitHub blob SHA remains `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Both decoded source contents are 55,726 characters and compare byte-for-byte equal (`exact_match=true`). No function deployment or source-code edit was made.

**Current registry completeness — read-only SQL**
- `public.job_sources`: 110 rows; 12 enabled; 98 disabled; 108 rows have no `last_sync_at`.
- By status:
  - active: 6 rows; 0 missing source URL; 2 missing terms URL; 3 country codes unspecified; 0 missing integration method.
  - connected: 6 rows; 4 missing source URL; 0 missing terms URL; 6 country codes unspecified; 0 missing integration method.
  - approval_required: 31 rows; 0 missing source URL; 18 missing terms URL; 25 country codes unspecified; 1 missing integration method.
  - discovery: 67 rows; 0 missing source URL; 52 missing terms URL; 14 country codes unspecified; 0 missing integration method.
- These are metadata completeness gaps, not evidence that the respective sites are unavailable or legally prohibited. The connected records with no source URL and the 72 rows with no terms URL require official URL/terms research before integration approval.

**Current jobs snapshot — read-only SQL**
- 2,593 active rows; 1,246 have no `source_published_at`; 540 have no country; none has a blank `apply_url`.
- Current stored apply-link states: reachable 2,151; not_found 338; redirected 100; access_blocked 2; check_error 2. These are stored checker outcomes, not live rechecks in this run.
- No active row had `last_seen_at` older than 30 days at query time. This does not prove that every posting remains open; provider status checks or official pages are still required.
- Earlier grouped source-level values remain a historical snapshot; the current global apply-link counts above supersede the previous 253 not_found figure. No records were edited or deleted.

**Public endpoint test — Jobicy unified API**
- Opened `https://jobicy.com/api/jobs` on 2026-12-18. The response explicitly contains `statusCode: 200` and `success: true`; `jobCount=100`, `jobs` contains 100 records, `hasMore=true`, and `nextCursor` is present.
- Sample records contain stable `id`, canonical `url`, title, employer, geo, `pubDate`, and `expiryDate`. The response notice instructs integrators to credit Jobicy and direct apply actions to the original Jobicy URL.
- Official current documentation: https://jobicy.com/jobs-rss-feed . Public listings require no API key; direct ATS application URLs are optional commercial access and may incur USD 0.01 per returned job when available. Do not enable that paid path without explicit budget approval. Public polling must not exceed one request per second per IP and a new automated sync pass must not start more frequently than hourly; honor HTTP 429 Retry-After.
- **Strict result:** Jobicy unified endpoint passed HTTP 200 + non-empty schema/jobs + canonical Jobicy listing URL checks. This is a pass for the tested `/api/jobs` endpoint only. Current production adapter still calls the documented legacy `/api/v2/remote-jobs`; it was not switched or re-tested here. The official documentation states the legacy endpoint remains supported, so no change was necessary.

**Other public endpoint observations**
- Remote OK `https://remoteok.com/api`: opened as `application/json`, non-empty array; records include `id`, date, company, position, `apply_url` and canonical job URL. The response embeds mandatory followed link/source-credit terms and prohibits logo use without written permission. The inspection response did not expose a numeric HTTP status, so it is not a strict 2xx pass.
- Arbeitnow `https://www.arbeitnow.com/api/job-board-api`: opened as `application/json`, non-empty `data` array with company/title/location/remote/created_at/canonical job URL. Official terms require a link back to Arbeitnow and reserve the right to revoke API permission. The inspection response did not expose numeric HTTP status; not a strict 2xx pass.
- Jobicy documentation and current endpoint were reviewed independently. No pagination traversal was performed; only the first 100-job page was sampled.

**USAJOBS access/legal clarification**
- Current official developer docs state the Search API requires an API key obtained through an access request, plus the registered User-Agent/email and Authorization-Key headers: https://developer.usajobs.gov/guides/authentication and https://developer.usajobs.gov/api-reference/job-apis .
- Current Terms describe public announcement data as openly reusable for lawful commercial/noncommercial use, while API access itself remains credentialed and subject to the registered consumer's terms, rate limits and anti-circumvention rules: https://developer.usajobs.gov/guides/terms-of-service .
- Existing production adapter correctly skips USAJOBS when required secrets are absent. No API key was read, displayed, changed, or requested in this run. Confirm that the project's current credential registration covers Global Career AI's actual use before treating this source as production-verified.

**Code review — no changes**
- The handler's live source task list remains: stored RPC, Remotive, Arbeitnow, Jobicy, conditional JSearch, conditional USAJOBS. Registry presence does not mean a source has a direct adapter in this function.
- `fetchStoredJobs` fans out internal RPC calls with `Promise.all`; one rejected RPC can fail the stored adapter. The outer `Promise.allSettled` continues to isolate that adapter from external source tasks.
- `deduplicateJobs` keys on normalized title/company/country-or-location; it does not prioritize provider ID or canonical URL. Do not delete duplicates until a provider-ID-aware reconciliation is tested.
- `source_published_at` is aliased to `created_at` by the search RPC; missing source dates must remain unknown and must not be replaced with ingestion time.
- CORS Origin allowlisting is not user authentication. `verify_jwt=false` remains a security review blocker for the service-role-backed public handler. No auth setting was changed because a complete client compatibility test and authorized JWT were unavailable.

**Outstanding gates**
1. Fill/verify official `terms_url` metadata for the 72 rows missing it; resolve the 4 connected rows missing `source_url` before relying on them.
2. Obtain and document provider credentials/registration scope where required (notably USAJOBS); do not put secrets in GitHub or this audit.
3. Test each candidate from a controlled runner that records numeric HTTP status, headers, latency, body bytes, schema, job count and canonical application destination.
4. Reconcile 338 stored `not_found`, 100 redirected, 2 blocked and 2 check_error records with a cautious bounded recheck; do not auto-delete.
5. Resolve the 540 missing countries and 1,246 missing publication dates only from source payloads or verified official pages; revalidate language, remote eligibility and expiry.
6. Obtain an authorized JWT and complete the auth/security review before changing the public function configuration or deploying.

No source registry rows, jobs, users, quotas, subscriptions, credentials, or production function code were changed. No deployment occurred.


#### Supabase security advisor — 2026-12-18 15:39 Africa/Cairo
- Ran the Supabase Security Issues check (complete). It reports one warning for anonymous execution of SECURITY DEFINER function `public.search_jobs_unified(...)`, and 15 warnings for SECURITY DEFINER functions executable by the authenticated role (including search_jobs_unified and employer/contact/quota functions). It also reports leaked-password protection disabled.
- This is a real security review item, not proof of data exposure by itself; function bodies and intended grants must be reviewed before changing EXECUTE privileges. No grants, function definitions, Auth settings, or user data were changed.
- Remediation guidance: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable and https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable .
- Because the handler uses service-role credentials and is configured with `verify_jwt=false`, do not broaden the public entrypoint or deploy a source-adapter change until the endpoint authentication design and SECURITY DEFINER grants are reviewed together.



# Scheduled audit update — 2026-12-19 15:46 Africa/Cairo

## Direct repository and production re-check

- Read the complete default-branch file `supabase/functions/smooth-endpoint/index.ts` from GitHub: **55,726 characters**, blob SHA `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- Retrieved the deployed Supabase Edge Function `smooth-endpoint`: **ACTIVE, version 158, verify_jwt=false**; deployed SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- Compared the complete deployed `index.ts` text with the complete GitHub file: **EXACT MATCH**. No code or deployment setting was changed.
- Current project inventory lists 14 active Edge Functions. This audit concerns `smooth-endpoint`; other functions retain their independently reported JWT settings.

## Live read-only registry recheck

A direct read-only query of `public.job_sources` confirmed **110 rows**. Grouped current counts:

| Registry status | Source class | Enabled | Rows | Missing terms URL | Missing country | Never synced | Missing source URL |
|---|---|---:|---:|---:|---:|---:|---:|
| active | official_government_portal | yes | 5 | 2 | 2 | 3 | 0 |
| active | third_party_aggregator | yes | 1 | 0 | 1 | 1 | 0 |
| connected | public_job_api | yes | 6 | 0 | 6 | 6 | 4 |
| approval_required | employer_career_site | no | 11 | 10 | 11 | 11 | 0 |
| approval_required | public_job_api | no | 1 | 0 | 1 | 1 | 0 |
| approval_required | third_party_aggregator | no | 1 | 0 | 1 | 1 | 0 |
| approval_required | unknown | no | 18 | 8 | 12 | 18 | 0 |
| discovery | third_party_aggregator | no | 1 | 0 | 1 | 1 | 0 |
| discovery | unknown | no | 66 | 52 | 13 | 66 | 0 |

Totals: **12 enabled**, **6 connected**, **31 approval_required**, **67 discovery**. Across all 110 records, **72 lack terms_url**, **48 lack country_code**, **108 lack last_sync_at**, and **4 connected records lack source_url**. A status label is not proof of a working integration or a reuse licence.

## Current active-job data quality snapshot

A fresh read-only aggregate over `public.jobs` (where `status='active'`) returned:

| Metric | Current count |
|---|---:|
| Active jobs | 2,593 |
| Missing source_published_at | 1,246 |
| Missing country | 540 |
| Missing apply_url | 0 |
| Stored apply-link status reachable | 2,060 |
| Stored apply-link status not_found | 392 |
| Stored apply-link status redirected | 133 |

These are stored database values, not a new live HTTP check of all apply links. The apply-link status counts shown here do not cover every possible status value. Do not delete jobs based only on these status fields.

## Current production code review findings

The complete deployed code was retrieved and compared. The current search path calls stored Supabase search, Remotive, Arbeitnow, Jobicy, conditionally JSearch, and conditionally USAJOBS. It uses `Promise.allSettled` for external source isolation. The stored-search branch still uses `Promise.all` for its RPC page requests and throws if any one RPC request errors; this remains a failure-isolation improvement candidate. Deduplication currently keys on normalized title, company, and country/location rather than preferring source-native job ID and canonical URL. These are code-review findings only; no code was changed.

## Security review status

Supabase security issues currently report:

- 1 warning: `public.search_jobs_unified(...)` is callable by `anon` as a SECURITY DEFINER function.
- 15 warnings: SECURITY DEFINER functions callable by `authenticated`, including candidate/employer and job/AI quota-related RPCs.
- 1 warning: leaked-password protection is disabled.

These are findings requiring owner/security review, not proof of exploitation. No grants, function definitions, Auth settings, quotas, or user records were changed. `smooth-endpoint` remains `verify_jwt=false`; changing it without validating all callers and the function's own authorization model could break production or leave an unintended exposure.

## Endpoint test limitations in this run

- No new public job endpoint was promoted or enabled.
- An independent direct HTTP probe from the available runtime could not resolve DNS (temporary name-resolution failure), so no new HTTP status, response schema, job count, or apply-link validation is claimed for this run.
- Existing source documentation and historical endpoint observations above remain historical evidence only; they are not represented as tests performed on 2026-12-19.
- A current end-to-end search invocation with an authorized JWT was not available. No authenticated website search pass is claimed.

## Required next work

1. Resolve the 4 connected records missing source_url and review the 72 missing terms URLs from official publisher documentation.
2. Individually classify the 67 discovery and 31 approval_required rows; do not enable any row solely because a public URL exists.
3. Run bounded HTTP probes from an approved network/runtime and record status, content type, schema validation, non-empty job count, canonical apply URL checks, and UTC timestamp for each source.
4. Reconcile 540 missing country values and 1,246 missing source publication timestamps only from source-provided evidence.
5. Recheck apply URLs in rate-limited batches; preserve redirects for review and do not equate a blocked/redirected link with a dead job.
6. Review SECURITY DEFINER grants and the public Edge Function caller model with the project owner before any security-setting change.
7. Add source-native ID/canonical URL deduplication and isolate stored RPC page failures only after regression tests.

**Change log 2026-12-19:** documentation-only update. No source registry rows, job rows, user data, quotas, subscriptions, Edge Function code, or deployment settings were modified.


---

# Current audit update — 2026-12-20 15:46 Africa/Cairo

This section supersedes earlier dated snapshots above for the current registry, jobs table, and deployed function. Historical sections are retained for traceability; their counts and versions must not be treated as current.

## Production and repository reconciliation

- Supabase Edge Function `smooth-endpoint`: **version 158, ACTIVE**.
- Deployment metadata: `verify_jwt=false`.
- Read the complete deployed `index.ts` and complete default-branch GitHub file.
- Deployed file length: **55,726 characters**; GitHub file length: **55,726 characters**.
- Exact string comparison: **MATCH**.
- GitHub blob SHA: `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No production function, setting, source record, job, user, quota, or subscription was changed.

## Fresh read-only source registry snapshot

The live `public.job_sources` table contains **110 records**:

| sync_status | records | enabled | missing source_url | missing terms_url | missing country_code | never synced |
|---|---:|---:|---:|---:|---:|---:|
| active | 6 | 6 | 0 | 2 | 3 | 4 |
| connected | 6 | 6 | 4 | 0 | 6 | 6 |
| approval_required | 31 | 0 | 0 | 18 | 25 | 31 |
| discovery | 67 | 0 | 0 | 52 | 14 | 67 |
| **Total** | **110** | **12** | **4** | **72** | **48** | **108** |

The six `active` records are Germany Karriere.NRW Open Data, JSearch - OpenWeb Ninja, Spain ECYL Open Vacancies, Sweden JobAd Links, Sweden Platsbanken, and United States USAJOBS. This administrative status is not a substitute for a fresh endpoint check. The six `connected` records are Arbeitnow, Himalayas, Jobicy, Lever - Spotify, Remote OK, and YubHub. Four of these connected records lack a registry `source_url`; their names/status do not prove that a complete, traceable adapter is operating.

All 110 source names and their current metadata were read from the live registry during this run. The detailed inventory already present in this document remains the name-by-name register. Do not infer country codes from names: 48 records still have no `country_code` value.

## Fresh active-job and apply-link snapshot

Read-only query against `public.jobs` using the actual schema (`status='active'`; there is no `is_active` column) returned:

| Metric | Current count |
|---|---:|
| Active jobs | 2,483 |
| Active jobs with non-empty apply_url | 2,483 |
| Active jobs missing country | 516 |
| Active jobs missing original source publication date | 1,222 |
| Active remote jobs | 956 |
| Stored link state: reachable | 1,981 |
| Stored link state: not_found | 360 |
| Stored link state: redirected | 133 |

These are database values and previously stored link-check states, **not** a fresh live HTTP recheck of 2,483 application URLs. A non-empty URL is not proof that the destination is still live, belongs to the employer/source, or accepts applications. Do not delete jobs or infer closure from a stored 404 without a controlled recheck.

## Current code-path and resilience review

The full v158 source confirms:

- Direct search adapters in this function: stored Supabase jobs, Remotive, Arbeitnow, Jobicy, conditional JSearch, and conditional USAJOBS. Other registry entries (for example Sweden, ECYL, Karriere.NRW, ATS boards and hospitality career pages) must not be described as direct adapters in this function without tracing their separate ingestion path.
- External source calls use `Promise.allSettled` for per-source failure isolation.
- External fetches use a per-instance queue capped at **4 concurrent source fetches**.
- External JSON response limit: **8 MiB**; request timeout: **10 seconds**; non-2xx responses throw; JSON parsing is validated.
- The concurrency cap is process/instance-local, not a distributed project-wide rate limiter.
- Stored-job RPC requests are created as a batch and awaited with `Promise.all`; an RPC error currently throws for the stored-source group. The number of internal RPC calls can grow with country candidates and role aliases. This path needs bounded concurrency and per-RPC failure isolation before it is expanded.
- Duplicate suppression currently uses normalized title + company + country/location. It does not first prefer provider-native job ID or canonical source URL; this can merge distinct vacancies or miss duplicates. Improve only with regression tests and a source-native identity strategy.
- Jobicy adapter in deployed code still calls the legacy `/api/v2/remote-jobs` path and expects its `jobs` response shape. Current Jobicy documentation promotes `/api/jobs` with cursor pagination and a seven-day publication window. Do not switch the adapter until the new endpoint is tested from an approved network and its field mapping, original URL semantics, expiry, cursor handling, attribution and request cadence are validated. Do not claim the current adapter uses the new endpoint.
- No deployment or code modification was made.

## Endpoint test results for this run

A direct, low-volume attempt to open the Jobicy, Himalayas and Remotive JSON endpoints from the available runtime failed before HTTP with DNS resolution error `Temporary failure in name resolution`. Therefore this run has **no new HTTP status, payload count, schema pass, or apply-link pass** for those three endpoints. Web documentation/search results are not counted as endpoint tests. Previous dated endpoint checks remain historical and are not re-labelled as tests performed today.

Fresh official documentation reviewed:

- **Jobicy:** public REST API now documents `GET https://jobicy.com/api/jobs`, up to 100 per page with cursor pagination; recent listings have a seven-day window and three-hour publication delay. Public use in a product is permitted under its fair-use terms with visible attribution and preservation of the Jobicy listing URL; obey the documented polling limits and do not present listings as original postings. The code's legacy endpoint has not been migrated. Official docs: https://jobicy.com/jobs-rss-feed and https://github.com/Jobicy/remote-jobs-api. [Documentation reviewed 2026-12-20.]
- **Himalayas:** official current API documentation says no key is required for the public API and own-site commercial display is allowed under API terms. Every Apply action must use `applicationLink` unchanged; visibly credit/link Himalayas; do not redistribute listings to third-party job boards, aggregators, Google Jobs/LinkedIn, feeds, or JobPosting structured data; remove expired listings. Public requests without a key have shared lower limits; optional key provides published rate limits. Official docs: https://himalayas.app/api and https://himalayas.app/docs/remote-jobs-api. [Reviewed 2026-12-20.]
- **Remotive:** official API repository reiterates that each displayed job must link back to its Remotive URL and name Remotive as source; do not submit listings to third-party job websites; data is delayed 24 hours; limit polling to a few times daily (the docs advise max four times daily). Official source: https://github.com/remotive-com/remote-jobs-api. [Reviewed 2026-12-20.]
- **USAJOBS:** official API requires registration and API credentials. The current terms describe public job data as openly reusable for lawful commercial/noncommercial use, while requiring API registration/credential handling and prohibiting false government endorsement. The current project record's missing `terms_url` should be corrected only after a reviewed official terms URL is added to the audit/register; no DB row was changed. Official docs: https://developer.usajobs.gov/apirequest/. [Reviewed 2026-12-20.]
- **U.S. DOL SeasonalJobs:** the official feeds page explicitly invites third-party job-search sites/intermediaries to extract and index its public JSON feeds for advertising to U.S. workers. Feeds update daily and cover only the previous 20 days for H-2A job orders/applications and H-2B applications. This is a documented distribution route, but the feed payload, schema, canonical application/contact path and current job count were not tested in this run. Preserve H-2A/H-2B program and work-authorization context. Official docs: https://seasonaljobs.dol.gov/feeds and https://seasonaljobs.dol.gov/about. [Page last updated 2026-12-18, reviewed 2026-12-20.]
- **France Travail:** official data.gouv service page says the job-offer API is restricted and access requests are reviewed before authorization. Keep in approval-required; do not use unofficial endpoints or scrape as a workaround. https://www.data.gouv.fr/dataservices/api-recherche-doffres-demploi. [Reviewed 2026-12-20.]

## Legal/integration classification for the register

Use these categories independently of the database's administrative `sync_status`:

1. **Documented API/Feed (candidate; not automatically live-validated):** Arbeitnow, Jobicy, Himalayas, Remotive, Remote OK, Sweden JobAd Links/Platsbanken (official Swedish open-data/JobStream routes), Karriere.NRW Open.NRW, Spain ECYL open dataset, USAJOBS (API key registration), U.S. DOL SeasonalJobs (official public JSON feeds), JSearch/OpenWeb Ninja (commercial API key and provider terms), and employer-specific Lever/Ashby/Greenhouse public posting interfaces only where the specific board, application URL and reuse terms are documented. Each adapter still needs a current HTTP 2xx + schema + non-empty jobs + original apply/listing link test and source-specific legal review.
2. **Official application destination only (no public reusable feed proven):** Accor Careers, Hilton Careers, Marriott Careers, and government/employer career portals where no documented public API/feed and reuse permission have been established. Link users to official vacancies; do not scrape or bulk ingest.
3. **Approval/credentials/contract required:** France Travail; Canada Job Bank where partner access/terms apply; Adzuna beyond its evaluation allowance; Reed, Jooble, Careerjet, ZipRecruiter and other commercial publishers where an account, API key, affiliate/publisher approval or licence is required; employer-specific ATS feeds where the employer's permission/terms are not established; USAJOBS API credentials are required for technical access even though public data reuse is open.
4. **Unverified / unavailable / prohibited workaround:** any discovery portal with no documented machine-readable interface or reuse permission; undocumented reverse-engineered endpoints; endpoints that require login/CAPTCHA or blocked access; and any attempt to bypass rate limits, authentication, or provider terms. A normal official careers page is not “prohibited”; it is simply a link-only destination unless a permitted feed is documented.

This classification is a legal/technical research disposition, not a claim that every candidate in category 1 passed an endpoint test. Keep each source's country coverage explicit; remote jobs must retain actual location/time-zone/work-authorization restrictions, language must be taken from the source rather than guessed, and publication/expiry dates must not be synthesized.

## Security and release blockers

- Production `verify_jwt=false` remains unchanged. The function creates a service-role Supabase client. Review caller authentication, abuse/rate limiting, request validation, output exposure and service-role operations before changing this setting or expanding access.
- A previous database security review recorded SECURITY DEFINER grants that require owner review. No permission changes were made in this run.
- No authorized end-to-end JWT invocation was available; no authenticated website search test is claimed.
- No endpoint could be HTTP-validated from the runtime in this run because DNS resolution failed. Do not mark Jobicy/Himalayas/Remotive as newly passed.
- Required before declaring this register complete: per-source legal disposition for all 110 records; official terms URLs for missing records; trace each separate sync/ingestion function; perform low-rate HTTP tests from a permitted network; validate native job IDs, original apply links, expiry/removal, country, language and remote eligibility; add regression tests for bounded RPC concurrency and stable deduplication; obtain credentials/approvals where required.

**Change log 2026-12-20:** documentation-only update. No source enabled/disabled, no job/user data changed, no quota/subscription changed, and no Edge Function deployment performed.


---

# Current audit update — 2026-12-21 15:24 Africa/Cairo

## Production/repository integrity re-check

- Supabase project: `wnmyermxwujdgfqmlngx`.
- Edge Function `smooth-endpoint`: **version 158, ACTIVE**.
- Production setting: `verify_jwt=false` (unchanged).
- Read the full deployed `index.ts` and the full default-branch GitHub file.
- Both files are **55,726 characters** and the exact string comparison returned **true**.
- GitHub blob SHA: `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase deployed source SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No function code, deployment configuration, database row, user data, quota, or subscription was changed.

## Live registry snapshot (read-only SQL, 2026-12-21)

The `public.job_sources` table contains **110 rows**:

| sync_status | rows | enabled | missing source_url | missing terms_url | missing country_code | never synced |
|---|---:|---:|---:|---:|---:|---:|
| active | 6 | 6 | 0 | 2 | 3 | 4 |
| connected | 6 | 6 | 4 | 0 | 6 | 6 |
| approval_required | 31 | 0 | 0 | 18 | 25 | 31 |
| discovery | 67 | 0 | 0 | 52 | 14 | 67 |
| **Total** | **110** | **12** | **4** | **72** | **48** | **108** |

The four connected rows with no `source_url` must not be treated as fully documented source connections. Registry status is administrative metadata, not proof of an operational adapter or permission to republish. The full source-by-source inventory remains in the sections above; rows with missing country/terms are explicitly unresolved.

## Current active-job quality snapshot (read-only SQL, 2026-12-21)

The actual `public.jobs` schema uses `country`, not `country_code`; the first attempted query using `country_code` failed with PostgreSQL 42703 and was corrected without data changes.

| Metric | Current value |
|---|---:|
| Active jobs | 2,483 |
| Active jobs with missing apply_url | 0 |
| Active jobs with missing country | 516 |
| Active jobs with missing source_published_at | 1,222 |
| Active jobs marked remote | 956 |
| Stored link status: reachable | 1,981 |
| Stored link status: not_found | 360 |
| Stored link status: redirected | 133 |

These are stored database states, not a live recheck of all apply URLs. Do not delete or suppress jobs solely from an old link-check result. No job data was modified.

Active jobs by source (selected full grouping from the query):

| Source | Active jobs | Stored reachable | Missing country | Missing original publication date |
|---|---:|---:|---:|---:|
| Arbeitnow | 1,209 | 964 | 162 | 1,119 |
| Himalayas | 375 | 272 | 161 | 0 |
| Jobicy | 366 | 274 | 128 | 0 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 |
| YubHub | 78 | 62 | 30 | 78 |
| Sweden Platsbanken | 77 | 56 | 0 | 0 |
| USAJOBS | 63 | 63 | 0 | 0 |
| Marriott Careers | 54 | 54 | 2 | 0 |
| Remote OK | 40 | 40 | 6 | 0 |
| Hilton Careers | 29 | 29 | 1 | 0 |
| Lever - Spotify | 25 | 21 | 1 | 0 |
| Accor Careers | 25 | 16 | 25 | 25 |
| Germany Karriere.NRW Open Data | 9 | 4 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 |

The remainder of the grouped rows are Ashby - Deepgram (3), Ashby - Vetcove (2), and Ashby - Goodie AI (1). Nonzero stored job counts do not prove that a direct adapter is currently invoked by the public search function; trace ingestion/sync paths separately.

## Fresh public endpoint payload inspection — 2026-12-21

The following three public endpoints were opened directly through the web retrieval channel today. Their JSON bodies and content types were exposed, including non-empty job records and canonical links. **The retrieval channel does not expose the numeric HTTP status code or response headers**, so under the project's strict acceptance rule these are recorded as **payload/schema evidence, HTTP status unverified**, not as fully passed HTTP 2xx tests. A separate low-volume `urllib` request from the execution container failed before HTTP because DNS resolution was unavailable (`Temporary failure in name resolution`). No retry loop, rate-limit bypass, or alternate access path was attempted.

### Jobicy — documented public API candidate; partial live test

- Endpoint: https://jobicy.com/api/jobs
- Country coverage: remote roles with explicit geographic eligibility in each listing; not one country-only feed.
- Observed payload: JSON object; `jobCount=100`, `jobs` array non-empty, `nextCursor` present, `hasMore=true`.
- Observed `lastUpdate`: `2026-12-21T01:12:03+00:00`.
- Inspected records contain original `id`, canonical `url`, title, company, geography, publication and expiry fields. The API notice explicitly requires visible Jobicy credit and Apply buttons linking to the original URL.
- Exact HTTP status: **not exposed by retrieval channel**; do not mark full acceptance.
- Terms: public product use permitted with attribution; preserve canonical Jobicy listing URL; cache and start no more than one automated synchronization pass per hour. Follow 429/Retry-After. Official terms: https://jobicy.com/jobs-rss-feed and https://github.com/Jobicy/remote-jobs-api.
- Production code still uses legacy `/api/v2/remote-jobs`; no migration to `/api/jobs` was made. The new cursor envelope must not be wired into the existing adapter without a separate field-mapping, pagination, expiry, deduplication and regression-test change.

### Arbeitnow — documented public API candidate; partial live test

- Endpoint: https://www.arbeitnow.com/api/job-board-api
- Observed payload: JSON object with non-empty `data` array.
- Inspected records contain `slug`, `company_name`, `title`, `description`, `location`, `remote`, `created_at`, and canonical `url` under Arbeitnow job paths. Sample records included Germany and other European locations; remote is explicitly represented per record.
- Original apply/listing destination: retain the returned canonical `url`; do not synthesize an employer application link.
- Exact HTTP status: **not exposed by retrieval channel**; do not mark full acceptance.
- Terms/source attribution and link-back conditions remain mandatory; re-check the current official terms before a production ingestion change. Official endpoint: https://www.arbeitnow.com/api/job-board-api.

### Remote OK — documented public API candidate; partial live test

- Endpoint: https://remoteok.com/api
- Observed payload: non-empty JSON array. The first object contains API legal notice; job objects include `id`, `date`, `company`, `position`, `location`, `apply_url`, and `url`.
- Inspected examples include dates 2026-12-18 through 2026-12-20 and explicit geographic restrictions such as `US Only`; do not normalize these to unrestricted global remote.
- The API notice requires a follow (not nofollow) link to Remote OK and visible source attribution. Logo use requires written permission.
- Exact HTTP status: **not exposed by retrieval channel**; do not mark full acceptance.
- Official endpoint/terms are embedded in the response; retain the original Remote OK URL for the listing and application path.

No endpoint above is promoted in `job_sources`, no source is enabled, and no records were imported.

## Source classification disposition (not a live-health assertion)

- **Documented API/Feed (candidate, subject to per-endpoint 2xx/schema/apply-link test):** Arbeitnow, Jobicy, Himalayas, Remotive, Remote OK; Sweden Arbetsförmedlingen open-data/JobStream and Platsbanken; Karriere.NRW Open.NRW interface; Spain ECYL Open Data; U.S. DOL SeasonalJobs public JSON feeds; USAJOBS API (credentials required for technical access); JSearch/OpenWeb Ninja (commercial provider key/plan); employer-specific Greenhouse, Lever and Ashby public-board endpoints only for named boards and subject to the board/provider terms.
- **Official application links only:** Marriott Careers, Hilton Careers, Accor Careers, and government/employer portals for which this audit has not established a public machine-readable feed plus reuse terms.
- **Approval/credentials/contract required:** France Travail; Canada Job Bank where partner authorization applies; Norway NAV Partner API; commercial aggregators/publishers such as Adzuna, Reed, Jooble, Careerjet, ZipRecruiter and WhatJobs where account/affiliate/publisher terms apply; Workable account APIs; employer-specific ATS integrations without documented reuse permission. USAJOBS is also credential-gated technically, despite its public-data reuse terms.
- **Unavailable/unverified or prohibited workaround:** portals without a documented permitted feed; undocumented/reverse-engineered endpoints; login/CAPTCHA-protected access without authorization; any bypass of authentication, rate limits, or provider terms. A normal careers page is link-only, not inherently prohibited.

Official references newly reviewed:
- Jobicy API and fair use: https://jobicy.com/api/jobs ; https://jobicy.com/jobs-rss-feed
- Arbeitnow public API: https://www.arbeitnow.com/api/job-board-api
- Remote OK API and embedded terms: https://remoteok.com/api
- U.S. DOL feeds: https://seasonaljobs.dol.gov/feeds (page last updated 2026-12-19; daily feeds, H-2A/H-2B data window limited to the previous 20 days)
- Sweden open data/API terms: https://arbetsformedlingen.se/other-languages/english-engelska/about-the-website/apis-and-open-data
- Karriere.NRW Open.NRW API/licence: https://developer.karriere.nrw/

## Code-path and security review

- Full production source was compared with GitHub and is an exact match at version 158.
- Marker inspection confirms `Promise.allSettled` is present for external source isolation; `Promise.all(` is also present elsewhere and needs contextual review before any refactor. Per-instance `MAX_CONCURRENT` limit and 8 MiB response cap are present; request timeout uses `AbortSignal.timeout`.
- The deployed search function still references Jobicy's legacy `/api/v2/remote-jobs`, not the new `/api/jobs` cursor API.
- Supabase Security Advisor on 2026-12-21 reported: 22 INFO findings for RLS-enabled tables with no policies (including private/internal tables); 1 WARN for `public.search_jobs_unified` executable by `anon` as SECURITY DEFINER; 15 WARN findings for SECURITY DEFINER functions executable by `authenticated`; and 1 WARN that leaked-password protection is disabled. These are review findings, not proof of exploitation. Do not blanket-revoke permissions: several functions may be intentionally used by the app. Review each function's authorization checks and callers first.
- `smooth-endpoint` remains `verify_jwt=false` and creates a service-role client. This is a security review blocker before widening source ingestion or changing the public entrypoint. No JWT-authenticated end-to-end website search was performed.
- No deployment or SQL write was performed. No test was run against a production search invocation.

## Remaining work before the audit can be declared complete

1. Resolve the 72 missing terms URLs and 48 missing country codes in the 110-row registry from official evidence; do not fill guessed values.
2. Resolve the four connected rows missing `source_url` and trace each source to its actual ingestion/sync function.
3. Individually disposition all 67 discovery and 31 approval-required rows.
4. For each API/Feed candidate, obtain numeric HTTP 2xx from an approved network, validate non-empty records, native IDs, canonical original apply/listing URLs, publication/expiry dates, country, language, remote eligibility, and legal reuse terms. The three payloads above remain HTTP-status-unverified in this run.
5. Reconcile the severe missing-publication-date clusters (especially Arbeitnow 1,119 and YubHub 78) from original source fields; never fabricate dates.
6. Review duplicate identity using provider-native IDs and canonical URLs before title/company/country fallbacks.
7. Review the exact `Promise.all` call path and RPC failure isolation; add tests for bounded memory/concurrency and per-source failure handling before modifying code.
8. Obtain the appropriate API keys/partner approvals and a valid authorized JWT for end-to-end authenticated search testing.
9. Review each SECURITY DEFINER finding and the public Edge Function's service-role authorization model before any security-setting change or deployment.

**Change log 2026-12-21:** documentation-only update. No source enabled/disabled, no job inserted/deleted, no user data changed, no quota/subscription changed, and no Edge Function deployment performed.


## Audit update — 2026-12-22

### Direct Supabase registry snapshot (read-only)

Project: `wnmyermxwujdgfqmlngx`; table: `public.job_sources`. The current read-only aggregate returned:

| Registry status | Rows | Enabled | Missing terms URL | Missing country code | Missing source URL | Never synced |
|---|---:|---:|---:|---:|---:|---:|
| active | 6 | 6 | 2 | 3 | 0 | 4 |
| connected | 6 | 6 | 0 | 6 | 4 | 6 |
| approval_required | 31 | 0 | 18 | 25 | 0 | 31 |
| discovery | 67 | 0 | 52 | 14 | 0 | 67 |
| **Total** | **110** | **12** | **72** | **48** | **4** | **108** |

These are registry metadata states, not proof of a live successful integration. In particular, all six Connected rows have no recorded last sync; four have no source URL. Do not treat their status label as a verified feed connection.

### Live public endpoint inspection

| Source | Endpoint | Evidence observed | HTTP acceptance |
|---|---|---|---|
| Arbeitnow | https://www.arbeitnow.com/api/job-board-api | The endpoint opened as JSON; non-empty `data` array, with real titles, employer, location, created_at, remote flag and canonical listing URL. Example records include Berlin and Munich roles. | Numeric HTTP status not exposed by the inspection channel; **not fully accepted** |
| Remote OK | https://remoteok.com/api | The endpoint opened as JSON; non-empty array. Job objects include id, date, company, position, location, apply_url and url. One observed role explicitly says “Remote in the United States”; preserve that geographic restriction. | Numeric HTTP status not exposed by the inspection channel; **not fully accepted** |
| Jobicy | https://jobicy.com/api/jobs?count=3 | Direct open failed in this run. | Not tested / no success claimed |
| Sweden JobStream | https://jobstream.api.jobtechdev.se/v2/snapshot | Direct snapshot request was inaccessible in this inspection channel. Official documentation confirms public JobStream, CC0, no API key or registration. | Not tested / no success claimed |

A separate runtime request attempt from the container failed at DNS resolution for Arbeitnow, Remote OK and Jobicy. This is an environment limitation, not evidence that those providers are down. No ingestion was performed and no source was enabled.

### Official terms and new classification evidence

- **Sweden Arbetsförmedlingen JobStream / JobAd Links — documented public API/feed candidate.** Official JobStream documentation says the API provides current and historical Platsbanken ads, license CC0, public access, and no API key or registration. The official data-services catalogue lists JobStream and JobAd Links as CC0. This is stronger evidence for permitted reuse than a careers-page link, but the actual endpoint still needs a numeric 2xx + payload + canonical application-link test. References: https://data.arbetsformedlingen.se/dataservice/jobstream/ ; https://data.arbetsformedlingen.se/dataservice ; https://jobstream.api.jobtechdev.se/
- **U.S. DOL SeasonalJobs — documented public JSON feed candidate.** Official feed page says third-party job-search sites may extract and index data to advertise to U.S. workers; three JSON feeds cover 790/790A, 9142A and 9142B, updated daily at midnight Eastern. The published window is the previous 20 days. The feed page shows last updated 2026-12-21. Endpoint payloads were not tested in this run. https://seasonaljobs.dol.gov/feeds
- **Remote OK — public JSON/RSS candidate.** Official FAQ confirms free unauthenticated JSON and RSS feeds, requires credit and a direct link to each original job. The live JSON payload included the legal notice and original application/listing URLs. Numeric HTTP status remains unverified in this channel. https://www.remoteok.com/faq
- **Jobicy — public API candidate.** Current official docs specify `GET /api/jobs`, public access without a key, cursor pagination, and a seven-day feed window with a three-hour publication delay. Fair-use rules require attribution, preserving original Jobicy URLs for the public feed, caching, no more than one request per second per IP, and no new automated sync more often than hourly. Commercial API access is optional for direct ATS application URLs. The endpoint did not open in this run. https://github.com/Jobicy/remote-jobs-api ; https://jobicy.com/jobs-rss-feed
- **Arbeitnow — public API candidate.** Official docs describe a free, documented, unauthenticated JSON endpoint; official terms require a link back to Arbeitnow and reserve revocation. The live response contained a populated `data` array and canonical Arbeitnow URLs. Numeric HTTP status remains unverified. https://www.arbeitnow.com/api/job-board-api ; https://www.arbeitnow.com/terms/

### Current jobs-table snapshot (read-only)

Schema inspection confirms the correct fields are `country`, `source_published_at`, `is_remote`, `apply_link_status` and `status`; there is no `country_code` or `posted_at` column in `public.jobs`. An initial aggregate using those nonexistent columns failed with PostgreSQL 42703; the query was corrected and no data was changed.

| Job status | Rows | Missing apply URL | Missing country | Missing source publication date | Remote |
|---|---:|---:|---:|---:|---:|
| active | 2,483 | 0 | 516 | 1,222 | 956 |
| expired | 110 | 0 | 24 | 24 | 86 |

For active rows, stored apply-link states: reachable 1,981; not_found 360; redirected 133. These are database-recorded checker results, not fresh rechecks of every URL during this run. No jobs were deleted or modified.

### Code and security review

The full GitHub function file was fetched (55,726 characters; blob SHA `720cdcd786515f7a83b08329128eff78bb95ad8`). The deployed function source was fetched from Supabase for comparison. Comparison result from this run: `not conclusively comparable from returned payload`. The connector response did not expose a comparable full source string; do not infer deployment parity from this run.

Source inspection confirms:
- External provider calls are isolated with `Promise.allSettled`.
- The stored-job RPC batch still uses `Promise.all` and throws when any one RPC result has an error; this can fail the whole stored-job group.
- External source results are normalized and filtered for valid HTTP(S) apply URLs.
- Cross-provider deduplication currently keys on normalized title + company + country/location, not provider-native ID or canonical URL first.
- Per-instance concurrency and response-size controls are present in the current code; these do not constitute a global concurrency cap across Edge Function instances.
- The deployed function still uses the legacy Jobicy `/api/v2/remote-jobs` path.

Supabase Security Issues (current read-only check) returned:
- 1 warning: `public.search_jobs_unified(...)` SECURITY DEFINER executable by `anon`.
- 15 warnings: SECURITY DEFINER functions executable by `authenticated` (some may be intentional and require caller/body review).
- 1 warning: leaked-password protection disabled.
No permissions, auth settings, or policies were changed. Do not blanket-revoke without reviewing the exact authorization checks and application callers.

### Decisions and remaining blockers

1. Keep all source classifications as candidates until numeric HTTP 2xx, schema, non-empty jobs, original application URLs, geography/remote restrictions, freshness and terms are verified.
2. Do not enable/import JobStream, SeasonalJobs, Jobicy, Remote OK or Arbeitnow from this audit alone.
3. Complete individual review of the 67 Discovery and 31 Approval Required rows, especially the 72 missing terms URLs and 48 missing country codes.
4. Obtain numeric HTTP status evidence in a network environment that can reach the endpoints; the current container DNS failure and browser's missing status field prevent full acceptance.
5. Obtain provider credentials/approvals where required and a valid authorized JWT for authenticated end-to-end search testing.
6. Fix the stored RPC failure isolation and dedup identity only after tests; do not deploy without full compatibility checks.

**Change log 2026-12-22:** documentation-only update. No source status changed, no source enabled/disabled, no job inserted/deleted/updated, no user data changed, no quota/subscription changed, and no Edge Function deployment performed.


### Verification correction — production source comparison (2026-12-22)

A second structured read of the Supabase Edge Function response extracted the `files[].content` field (rather than comparing the connector's serialized wrapper). The actual comparison is **byte-for-byte exact**:

- Supabase function version: `158`, status `ACTIVE`.
- `verify_jwt=false`.
- GitHub `index.ts`: 55,726 characters; blob SHA `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase `index.ts`: 55,726 characters; exact string equality with GitHub.
- Supabase-reported deployed SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.

The initial comparison in this run selected the serialized connector wrapper rather than the extracted file body and therefore produced a false mismatch. That comparison is superseded by this corrected extraction and exact comparison. No deployment occurred.


## Automated source-audit run — 2026-12-23

### Fresh repository / production comparison

- GitHub file: `supabase/functions/smooth-endpoint/index.ts`, fetched in full; 55,726 characters; blob SHA `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase function `smooth-endpoint`: ACTIVE, version 158, `verify_jwt=false`; deployed source extracted from `files[].content`, 55,726 characters; byte-for-byte equal to GitHub.
- Supabase-reported deployed SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No function deployment or database mutation was performed.

### Current source registry snapshot (read-only, 2026-12-23)

The actual schema uses `sync_status`, `is_enabled`, `country_code`, `source_url`, `terms_url`, `integration_method`, `last_sync_at`, and `last_sync_count`; do not query non-existent `status` on `job_sources`.

- Total source records: 110; enabled: 12.
- sync_status groups: active 6, connected 6, approval_required 31, discovery 67.
- Missing source_url: 4 (all in connected group).
- Missing terms_url: 72.
- Missing country_code: 48.
- Missing last_sync_at: 108.
- Active group detail: 5 official_government_portal + 1 third_party_aggregator; 3 have no sync timestamp, 2 have no terms URL, 3 have no country code.
- Connected group: 6 public_job_api; all 6 enabled, all 6 lack country_code and last_sync_at, and 4 lack source_url.
- Approval-required group: 31 (11 employer_career_site, 1 public_job_api, 1 third_party_aggregator, 18 unknown); none enabled.
- Discovery group: 67 (1 third_party_aggregator, 66 unknown); none enabled.

Do not infer a source is operational from `sync_status` alone. The 4 missing source URLs include Arbeitnow, Remote OK and YubHub (plus one additional connected provider); preserve these as registry defects until each exact source URL is established from official documentation. No source records were modified.

### Fresh public endpoint retrieval observations

The web retrieval tool opened the following endpoints and explicitly reported Content-Type `application/json`; the tool did not expose the numeric HTTP status code. Consequently these are **payload/schema observations, not strict HTTP-2xx acceptance tests**. Do not mark them fully passed until a transport test records the numeric status, response headers, schema validation and original apply URL checks.

| Provider | Endpoint | Fresh payload evidence | Count | Decision |
|---|---|---|---:|---|
| Jobicy | https://jobicy.com/api/jobs | JSON object; `jobs` array; `jobCount`; `lastUpdate`; `nextCursor`; `hasMore`; each sampled item has id, jobTitle, companyName, jobGeo, pubDate, expiryDate and canonical Jobicy URL | 100 | Public API documented; not strict-pass (HTTP status not surfaced) |
| Himalayas | https://himalayas.app/jobs/api?limit=20 | JSON object; jobs array; cursor; title, companyName, locationRestrictions, pubDate, expiryDate, applicationLink and guid | 20 requested; payload populated | Public API documented; not strict-pass (HTTP status not surfaced). Apply must use applicationLink unchanged; visible Himalayas credit; do not redistribute to other job boards/Google Jobs/LinkedIn; remove expired listings |
| Arbeitnow | https://www.arbeitnow.com/api/job-board-api | JSON object with populated data array; sampled rows contain slug, company_name, title, location, remote, created_at and canonical Arbeitnow URL | Not counted in this retrieval | Public API documented; not strict-pass (HTTP status not surfaced). Preserve link-back and terms |
| Remote OK | https://remoteok.com/api | JSON array; legal notice in first element; sampled rows contain id, date, company, position, location, apply_url and url | Not counted in this retrieval | Public API documented; not strict-pass (HTTP status not surfaced). Link back with follow link, name Remote OK, no logo without written permission |
| Sweden JobStream | https://jobstream.api.jobtechdev.se/v2/snapshot | Endpoint open failed in web retrieval tool | N/A | No live test in this run; official CC0/public API documentation remains a candidate only |
| DOL 790/790A | https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/jo/2026-12-23 | Endpoint open failed in web retrieval tool | N/A | No live test in this run |
| DOL 9142A | https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2a/2026-12-23 | Endpoint open failed in web retrieval tool | N/A | No live test in this run |
| DOL 9142B | https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/2026-12-23 | Endpoint open failed in web retrieval tool | N/A | No live test in this run |

Official current references reviewed on 2026-12-23:
- Jobicy API / fair use: https://github.com/Jobicy/remote-jobs-api (public no-key API; max 100 per page; seven-day feed window; three-hour publication delay; attribution and original Jobicy URL; do not start new automated sync more than hourly; commercial access may use application URL when available).
- Himalayas API: https://himalayas.app/api and https://himalayas.app/docs/remote-jobs-api (public no-key JSON; optional key for higher rate limits; use applicationLink unchanged; visible credit; display only on own sites/apps; do not pass to other job boards or JobPosting feeds; remove expired jobs; cache at least as recommended).
- Sweden JobStream: https://data.arbetsformedlingen.se/dataservice/jobstream/ and https://jobstream.api.jobtechdev.se/ (official public CC0; no key/registration; snapshot/stream/feed; current payload not tested in this run).
- DOL SeasonalJobs: https://seasonaljobs.dol.gov/feeds (official JSON feeds for 790/790A H-2A orders, 9142A H-2A applications and 9142B H-2B applications; daily update; previous-20-day windows; page last updated 2026-12-22 7 PM; actual endpoints not accessible in this run).
- USAJOBS: https://developer.usajobs.gov/apirequest/ and https://developer.usajobs.gov/api-reference/job-apis (Search API requires issued API key and required headers; public data has open downstream reuse terms subject to third-party metadata restrictions and attribution/non-affiliation guidance).

### Fresh jobs-table snapshot (read-only)

Using actual columns `status`, `apply_url`, `country`, `source_published_at`, and `is_remote`:

| Status | Rows | Missing apply URL | Missing country | Missing source publication date | Remote |
|---|---:|---:|---:|---:|---:|
| active | 2,423 | 0 | 501 | 1,208 | 909 |
| expired | 170 | 0 | 39 | 38 | 133 |

These are current stored-row aggregates, not a live recheck of every application URL. No job rows were changed.

### Code review notes

- The full current GitHub source and deployed source match exactly (see above).
- External source requests use `Promise.allSettled` for isolation.
- Stored-job RPC pagination still aggregates with `Promise.all` and throws if any result has an error; one RPC failure can discard the stored batch. This needs an isolated per-page result strategy and regression tests.
- Cross-provider deduplication currently uses normalized title + company + country/location; provider-native source ID and canonical URL should take precedence, with a conservative fuzzy fallback.
- Concurrency is per function instance, not a global distributed cap.
- Existing Jobicy path is legacy `/api/v2/remote-jobs`; official docs recommend `/api/jobs` for new integrations. Do not switch until adapter compatibility tests prove all normalized fields and apply URLs.
- Do not enable any newly reviewed source until numeric HTTP 2xx, non-empty validated schema, original application URLs, freshness/expiry, geography/remote eligibility and reuse terms are all recorded.

### Change log — 2026-12-23

Documentation-only GitHub update. No job source was added, enabled, disabled or deleted. No jobs or user data were inserted, updated or deleted. No quota/subscription changes. No Edge Function deployment. Strict HTTP status verification remains incomplete because the web retrieval channel exposes response content type and body but not numeric status; three DOL feeds and JobStream snapshot could not be opened. Credentials/approvals and an authorized JWT are still required for gated provider and authenticated end-to-end checks.


---

# Fresh audit update — 2026-12-24 15:07 Africa/Cairo

## Repository / production comparison

- Read the complete default-branch file `supabase/functions/smooth-endpoint/index.ts` from GitHub and the deployed `smooth-endpoint` Edge Function from Supabase.
- Supabase deployment: **version 158, ACTIVE**, `verify_jwt=false`.
- GitHub source length: **55,726 characters**.
- Deployed `index.ts` length: **55,726 characters**.
- Exact string comparison: **MATCH**.
- GitHub blob SHA: `720cdcd786515f7a83b083291e28eff78bb95ad8`.
- Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No production code, deployment setting, source registry row, job row, account, quota, or subscription was changed.

## Current registry snapshot (read-only Supabase queries)

The current `public.job_sources` inventory contains **110 records**:

| sync_status | Records | enabled |
|---|---:|---:|
| active | 6 | 6 |
| connected | 6 | 6 |
| approval_required | 31 | 0 |
| discovery | 67 | 0 |
| **Total** | **110** | **12** |

The 6 active rows are Germany Karriere.NRW Open Data, JSearch - OpenWeb Ninja, Spain ECYL Open Vacancies, Sweden JobAd Links, Sweden Platsbanken, and United States USAJOBS.

The 6 connected rows are Arbeitnow, Himalayas, Jobicy, Lever - Spotify, Remote OK, and YubHub.

The 31 approval_required rows and 67 discovery rows are enumerated in the live registry; their presence is not evidence of live ingestion or permission to republish.

Registry metadata gaps:
- **72** records have no `terms_url`.
- **4** records have no `source_url`.
- **48** records have no `country_code`.
- **108** records have no `last_sync_at`.

The 4 connected rows without source URLs are not assumed to be healthy; the detailed row audit must resolve them. Missing country codes should not be filled by guessing, especially for global aggregators and employer ATS boards.

## Current active-job quality snapshot

Read-only query of `public.jobs`:
- Active jobs: **2,423**.
- Active remote jobs: **909**.
- Active jobs missing country: **501**.
- Active jobs missing original publication timestamp (`source_published_at`): **1,208**.
- Active jobs missing `apply_url`: **0**.

Stored apply-link states for active jobs (not a fresh live recheck):
- reachable: **1,933**
- not_found: **348**
- redirected: **133**
- check_error: **5**
- access_blocked: **4**

A stored `reachable` state is not a guarantee that the employer is still accepting applications. Redirects must be reviewed for final-domain integrity. Do not delete jobs solely because a previously stored link check is stale.

## Fresh public endpoint checks — 2026-12-24

### Jobicy — public JSON API

URL: https://jobicy.com/api/jobs  
Official integration/terms: https://github.com/Jobicy/remote-jobs-api and https://jobicy.com/jobs-rss-feed

The endpoint was opened directly and returned JSON content with:
- `jobCount: 100`
- non-empty `jobs` array
- `nextCursor` and `hasMore: true`
- listing fields including `id`, canonical `url`, `jobTitle`, `companyName`, `jobGeo`, `pubDate`, and `expiryDate`
- response `lastUpdate: 2026-12-24T09:15:36+00:00`

Example record: Vercel, “Account Executive, Commercial”, Germany, with canonical Jobicy listing URL. Its description identifies the Berlin role as hybrid, demonstrating why location and work-mode must be parsed separately.

Legal/operational conditions: public API use in own product is allowed under Jobicy fair-use rules; visibly credit Jobicy, preserve its canonical listing URL, cache, keep at most one request/second/IP, and do not poll/synchronize more often than hourly. Public feed URL is not a blanket grant to misrepresent Jobicy listings as original employer postings.

**Test status:** JSON and job/schema/link presence confirmed. The web retrieval result did not expose a numeric HTTP status, so strict HTTP 2xx acceptance is **not claimed**. Do not promote this run to an HTTP-status-verified pass.

### Himalayas — public JSON API

URL: https://himalayas.app/jobs/api  
Official API terms/docs: https://himalayas.app/api

Direct endpoint returned JSON with `limit: 20`, `totalCount: 122994`, a non-empty `jobs` array and cursor pagination. Inspected records contained `title`, `companyName`, `locationRestrictions`, `pubDate`, `expiryDate`, `applicationLink`, and `guid`. Examples showed explicit restrictions (e.g. UK/Hungary/Italy/Romania/Slovakia/Spain for one role; United States for another).

Terms permit commercial display on a site/app operated by the integrator without prior permission, subject to:
- use `applicationLink` unchanged for every Apply action;
- visible Himalayas attribution/source link;
- do not syndicate Himalayas listings to other job boards, aggregators, Google Jobs or LinkedIn Jobs, including through feeds or JobPosting structured data;
- remove expired jobs;
- cache and respect request limits. The API page says cached responses are generally refreshed hourly or more.

**Test status:** JSON, non-empty jobs, schema, expiry, eligibility restrictions, and application links confirmed. Numeric HTTP status was not exposed by the retrieval tool; strict HTTP 2xx acceptance is **not claimed**.

### Arbeitnow — public JSON API

URL: https://www.arbeitnow.com/api/job-board-api  
Official API/terms: https://www.arbeitnow.com/api

Direct endpoint returned JSON with non-empty `data`. Inspected records contained `slug`, `company_name`, `title`, `description`, `location`, `created_at`, `remote`, and canonical `url` under arbeitnow.com/jobs. Examples included Frechen and Berlin; one role explicitly described hybrid work and another permitted up to 100% home working. This confirms the need not to equate country/location with remote eligibility.

**Test status:** JSON, jobs, schema, publication timestamps, location/work-mode fields and canonical listing URLs confirmed. Numeric HTTP status was not exposed; strict HTTP 2xx acceptance is **not claimed**. Confirm current API terms and source-attribution/link-back conditions before production changes.

### Remote OK — public JSON API

URL: https://remoteok.com/api  
Official API terms are included in the response and documented by Remote OK.

Direct endpoint returned JSON array data. The first object contained legal/source instructions; subsequent job objects included `id`, `epoch`, `date`, `company`, `position`, `location`, `apply_url`, and `url`. Example listing was explicitly marked `US Only`, not worldwide. The response asks integrators to link back to Remote OK with a follow link and mention Remote OK as source; logo use requires written permission.

**Test status:** JSON, jobs, source terms, identifiers, dates, geographic restriction and application/listing URLs confirmed. Numeric HTTP status was not exposed; strict HTTP 2xx acceptance is **not claimed**. Apply URL and source URL must remain distinct if the API distinguishes them; do not label all records globally eligible.

### U.S. Department of Labor SeasonalJobs feeds

Official landing page: https://seasonaljobs.dol.gov/feeds

Landing page opened successfully and states third-party job-search sites/intermediaries may extract and index the feeds to advertise opportunities to U.S. workers. Feeds update daily at midnight Eastern. It documents:
- 790/790A: H-2A job orders submitted/updated in previous 20 days;
- 9142A: H-2A applications with Notice of Acceptance in previous 20 days;
- 9142B: H-2B applications with Notice of Acceptance in previous 20 days.

Landing page last updated: **12/23/2026 7 PM**.

The linked ZIP/JSON resources were attempted on this run but the retrieval tool returned inaccessible/internal errors for all three URLs. No ZIP payload, schema, job count, or original application URL was verified. Classification: **documented public feed and explicit third-party indexing permission; technical payload test NOT PASSED**. Keep disabled until a supported runtime can validate archive contents and apply/source URL fields. Label H-2A/H-2B and work-authorization conditions clearly.

### Sweden Arbetsförmedlingen JobStream

Official page: https://data.arbetsformedlingen.se/dataservice/jobstream/

The official page confirms CC0, public access, no API key/registration, and current plus historical Platsbanken ads. This is a documented open-data route. The JobStream endpoint payload itself was not fetched/validated in this run. Treat it as an alternative transport for the existing Swedish Platsbanken dataset, not a duplicate country/source count.

## Current classification decision

### Documented API/Feed — eligible for controlled integration after required tests/terms checks
- Jobicy — own-product use permitted with attribution, canonical source link, hourly maximum polling.
- Himalayas — own-site display permitted with unchanged `applicationLink`, visible attribution, no onward job-board/structured-data syndication, expiry removal.
- Arbeitnow — documented public job API; preserve canonical listing URL and comply with current API terms.
- Remote OK — public JSON; visible follow link and source mention required; no logo without written permission; preserve geographic eligibility.
- Sweden JobStream / Platsbanken — CC0 public feed/API, no key; payload still needs validation.
- U.S. DOL SeasonalJobs — explicit public third-party indexing permission; ZIP/JSON payload still needs validation.
- Germany Karriere.NRW Open Data and Spain ECYL — registry describes official open-data APIs/licences; no fresh payload test in this run, so not a test-passed integration.
- USAJOBS — official federal API route, requires registered API credentials; keep approval/credential conditions explicit.
- JSearch/OpenWeb Ninja — commercial API requiring valid API key and adherence to provider terms; no live API test in this run.

### Official application/careers links only (until a documented feed and reuse permission are verified)
- Accor Careers, Hilton Careers, Marriott Careers.
- Other government/employer career portals in discovery for which this audit did not establish a documented public feed and reuse permission.

### Approval / credential / partner agreement required
- Adzuna (commercial licence/branding conditions after evaluation).
- Careerjet Job Data API (commercial Job Data API for stored/high-volume use; free search API restrictions make it unsuitable as an independent stored job index).
- France Travail, Finland Job Market Finland, Norway NAV, Denmark Jobnet webservice, Canada Job Bank where applicable access/partner conditions apply.
- Reed, Jooble, ZipRecruiter, WhatJobs, Fantastic.jobs, TheirStack and other commercial providers until written/registered access and reuse scope are documented.
- Employer-specific ATS boards (Ashby, Greenhouse, Lever): a public endpoint or visible listing is not blanket permission for bulk republication; require source-specific terms/consent or keep to official employer application links.

### Unavailable / prohibited for this integration
- Undocumented endpoints with no verified reuse permission.
- Sources requiring bypass of login, CAPTCHA, bot protection, rate limits, or other access controls.
- Any feed whose terms prohibit the intended storage, display, redistribution, or use of application links.
- No source is declared permanently prohibited solely because a test tool could not reach it; transient/tool access failures remain “not tested”, not “blocked”.

## Code review findings (read-only)

The full current GitHub file and deployed function source match byte-for-byte. The current search handler uses `Promise.allSettled` across external providers (Remotive, Arbeitnow, Jobicy, conditional JSearch, conditional USAJOBS), but `fetchStoredJobs` uses `Promise.all` for the internal `search_jobs_unified` RPC pages and throws if one RPC fails. This can discard the entire stored-results batch when a single page fails.

The current `deduplicateJobs` key is normalized title + company + country/location. This can merge distinct vacancies with similar titles and fail to merge the same listing when title/location text changes. Recommended safe future design: prefer stable source ID, then canonicalized original listing/apply URL, then a conservative title/company/location fallback with freshness checks.

No code change was made because a safe implementation needs regression tests for query pagination, RPC partial failure, provider-specific IDs/URLs, and duplicate precedence. Current per-instance concurrency is not a globally coordinated distributed cap.

## Completion blockers

- The 72 missing terms URLs and 4 missing source URLs require source-by-source resolution; no guessed URLs were inserted.
- The 48 missing country codes require source owner/jurisdiction evidence; global providers should not receive a fabricated country.
- 108 missing sync timestamps mean the registry is not a reliable live-health dashboard.
- 501 active jobs have no country and 1,208 have no source publication timestamp; derive only from source payloads, not ingestion timestamps or inferred location.
- Stored apply-link checks show 1,933 reachable, 348 not_found, 133 redirected, 5 check_error, and 4 access_blocked. These are stored checks, not a live check today.
- Numeric HTTP status codes were not exposed for the JSON retrievals in this web channel. Jobicy, Himalayas, Arbeitnow and Remote OK passed content/schema/job/link checks, but **strict HTTP 2xx status verification remains outstanding**.
- DOL ZIP resources and JobStream payload need a supported endpoint-testing runtime.
- Authenticated end-to-end search still needs an authorized user JWT. Do not ask for or store service-role secrets in chat.
- SECURITY DEFINER/public entry-point review remains required before changing `verify_jwt` or deploying code.

**Change log 2026-12-24:** documentation-only update. No production deployment, job/source data mutation, user-data mutation, quota change, or subscription change.


# Audit run — 2026-12-25 15:19 Africa/Cairo

## Repository/production integrity

- GitHub file: `supabase/functions/smooth-endpoint/index.ts`, blob `720cdcd786515f7a83b083291e28eff78bb95ad8`, 55,726 characters.
- Supabase `smooth-endpoint`: ACTIVE, version 158, SHA-256 `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`, `verify_jwt=false`.
- Retrieved the complete deployed `files[0].content` and compared it with GitHub: exact match (55,726 characters).
- No production deployment or source/data/plan mutation was made.

## Current source registry (read-only)

The actual schema uses `sync_status`, `is_enabled`, `source_url`, `terms_url`, `last_sync_at`, and `last_sync_count`; previous queries using `status`, `enabled`, `terms_of_use_url`, or `posted_at` are invalid for this schema and must not be reused.

| Registry state | Enabled | Count |
|---|---:|---:|
| active | yes | 6 |
| connected | yes | 6 |
| approval_required | no | 31 |
| discovery | no | 67 |
| **Total** | | **110** |

Missing registry metadata: 72 records have no terms URL; 48 have no country code; 4 have no source URL; 108 have no last-sync timestamp. These are registry metadata gaps, not proof that the sites themselves lack terms or locations.

## Current jobs snapshot (read-only)

- Active: 2,423; expired: 170.
- Active rows without country: 501; without `source_published_at`: 1,208; without `apply_url`: 0.
- Active source distribution and stored application-link states are listed in the table below. Stored link status is not a fresh HTTP check on 2026-12-25.

| Source | Active jobs | Reachable | Not found | Redirected |
|---|---:|---:|---:|---:|
| Arbeitnow | 1,195 | 912 | 283 | 0 |
| Himalayas | 375 | 270 | 0 | 105 |
| Jobicy | 320 | 222 | 98 | 0 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 |
| YubHub | 78 | 61 | 2 | 13 |
| Sweden Platsbanken | 77 | 56 | 10 | 10 |
| USAJOBS | 63 | 63 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 0 |
| Remote OK | 40 | 40 | 0 | 0 |
| Hilton Careers | 29 | 29 | 0 | 0 |
| Lever - Spotify | 25 | 21 | 3 | 0 |
| Accor Careers | 25 | 16 | 6 | 0 |
| Germany Karriere.NRW Open Data | 9 | 4 | 2 | 1 |
| Greenhouse - Stripe | 7 | 0 | 0 | 7 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 |
| Ashby - Goodie AI | 1 | 1 | 0 | 0 |

## Endpoint tests performed in this run

- Arbeitnow `GET https://www.arbeitnow.com/api/job-board-api`: web retrieval returned `application/json`, a non-empty `data` array, actual vacancy descriptions, company/title/location/created_at/remote fields and canonical `www.arbeitnow.com/jobs/...` URLs. Numeric HTTP status was not exposed by the retrieval tool; therefore strict HTTP-2xx gate is **not certified**.
- Remote OK `GET https://remoteok.com/api`: web retrieval returned `application/json`, a non-empty array, API terms in the first object, job ids, dates, company/position/location, and original `apply_url`/listing URLs. Numeric HTTP status was not exposed; strict HTTP-2xx gate is **not certified**.
- Jobicy `GET https://jobicy.com/api/jobs?count=5`: direct open was inaccessible in this run; no successful test claimed.
- Himalayas `GET https://himalayas.app/jobs/api?limit=5`: direct open was inaccessible in this run; no successful test claimed.
- DOL SeasonalJobs landing page opened and states third-party job-search sites/intermediaries may extract/index the public feeds for advertising to U.S. workers; feeds update daily and include 790/790A H-2A job orders, 9142A H-2A applications, and 9142B H-2B applications for the prior 20 days. The three linked ZIP endpoints were inaccessible to the retrieval tool; no feed payload/schema/apply-link test passed.
- Sweden JobStream root opened but had no readable payload; historical registry note records a bounded HTTP 200 test on 2026-12-04 for an 18-record stream response. This is historical evidence only, not a new 2026-12-25 test.

Strict test rule: do not mark a source as production-tested unless an HTTP success status, expected schema, at least one real job, and original usable application/listing URL are all evidenced in the same test. Current live checks above do not satisfy the numeric-status part. No endpoint was ingested or activated.

## Legal/integration classification rules

- **Documented API/Feed**: provider documents an endpoint/feed and a reuse route compatible with display in Global Career AI, subject to attribution, original apply URL, freshness and restrictions. Himalayas is suitable only for this site's own display: use `applicationLink` unchanged, visibly credit Himalayas, remove expired jobs, and do not syndicate its data to third-party job boards/aggregators or JobPosting feeds. Jobicy permits own-product/aggregator use under its Fair Use rules, with attribution and original Jobicy URL for public feed; do not poll more than hourly and respect per-IP rate guidance. Remote OK requires followed link to its listing and source credit. Arbeitnow is a documented public API; preserve canonical listing/application URL and verify current reuse terms before production promotion. Sweden JobStream/JobAd Links are CC0 per official Swedish portal notes; avoid duplicating Platsbanken as a second provider.
- **Official application links only**: official employer/government career destinations with no verified public read API/feed and no documented republication grant. Link users to the official vacancy; do not scrape or bulk-copy.
- **Approval/authorization required**: registry state `approval_required`, or API whose owner requires partner onboarding, API credentials, paid plan, or written license (e.g. France Travail, NAV private JWT, Finland KEHA activation, STAR Jobnet webservice onboarding, Adzuna beyond evaluation, Careerjet commercial data API, Reed key, paid/partner feeds).
- **Unavailable/restricted**: endpoint currently unavailable, applicant not eligible, service no longer exposes API, or access is expressly restricted. Do not retry through mirrors or scraping. Example: VDAB record says API unavailable and applicant needs Belgian entity/branch; keep disabled.

## Complete registry inventory — all 110 records

The table is a point-in-time registry transcription. “Active jobs” is a count of current `public.jobs` rows for the matching `source_name`; zero does not mean the provider has no live vacancies. “Last sync” is the registry timestamp, not this audit timestamp. Missing legal URLs remain explicitly unverified.

| Source | Country | Registry state | Classification | Official source URL | Terms URL | Active jobs | Last sync |
|---|---|---|---|---|---|---:|---|
| Abu Dhabi Government Jobs | AE | discovery | Official application portal only / discovery | https://www.tamm.abudhabi/ | Not recorded | 0 | Not recorded |
| Accor Careers | — | approval_required | Approval/authorization required | https://careers.accor.com/global/en/jobs | Not recorded | 25 | Not recorded |
| Adzuna API | — | approval_required | Approval/authorization required | https://developer.adzuna.com/ | https://developer.adzuna.com/docs/terms_of_service | 0 | Not recorded |
| Arbeitnow | — | connected / enabled | Documented API/feed candidate | — | https://www.arbeitnow.com/ | 1195 | Not recorded |
| Ashby - Constructor | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/constructor | Not recorded | 0 | Not recorded |
| Ashby - Deepgram | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/deepgram | Not recorded | 3 | Not recorded |
| Ashby - Goodie AI | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/goodie-ai | Not recorded | 1 | Not recorded |
| Ashby - Hire Hangar | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/hirehangar | Not recorded | 0 | Not recorded |
| Ashby - Hostinger | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/hostinger | Not recorded | 0 | Not recorded |
| Ashby - Linear | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/Linear | https://linear.app/legal/terms | 0 | Not recorded |
| Ashby - n8n | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/n8n | Not recorded | 0 | Not recorded |
| Ashby - Perchwell | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/Perchwell | Not recorded | 0 | Not recorded |
| Ashby - Reflow | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/reflow | Not recorded | 0 | Not recorded |
| Ashby - Take In | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/takein | Not recorded | 0 | Not recorded |
| Ashby - Vetcove | — | approval_required | Approval/authorization required | https://jobs.ashbyhq.com/Vetcove | Not recorded | 2 | Not recorded |
| Ashby Public Job Posting API (Employer Boards) | — | discovery | Documented API/feed candidate | https://developers.ashbyhq.com/docs/public-job-posting-api | https://developers.ashbyhq.com/docs/public-job-posting-api | 0 | Not recorded |
| Australia APS Jobs | AU | discovery | Official application portal only / discovery | https://www.apsjobs.gov.au/s/ | Not recorded | 0 | Not recorded |
| Austria AMS Jobroom | AT | discovery | Official application portal only / discovery | https://jobs.ams.at/ | Not recorded | 0 | Not recorded |
| Belgium Actiris | BE | discovery | Official application portal only / discovery | https://www.actiris.brussels/ | Not recorded | 0 | Not recorded |
| Belgium Le Forem | BE | discovery | Official application portal only / discovery | https://www.leforem.be/ | Not recorded | 0 | Not recorded |
| Belgium VDAB | BE | discovery | Unavailable/restricted pending change | https://www.vdab.be/vindeenjob/vacatures | https://extranet.vdab.be/api-center-excellence-coe/vacatures-ophalen-met-de-vacatures-api | 0 | Not recorded |
| Brazil SINE - Emprega Brasil | BR | discovery | Official application portal only / discovery | https://servicos.mte.gov.br/ | Not recorded | 0 | Not recorded |
| Bulgaria Employment Agency | BG | discovery | Official application portal only / discovery | https://www.az.government.bg/ | Not recorded | 0 | Not recorded |
| Canada Job Bank | CA | approval_required | Approval/authorization required | https://www.jobbank.gc.ca/jobsearch/ | Not recorded | 0 | Not recorded |
| Careerjet Job Data API | — | approval_required | Approval/authorization required | https://www.careerjet.com/recruiter/jobs-data-api | https://www.careerjet.com/partners/api/terms-and-conditions | 0 | Not recorded |
| Chile Bolsa Nacional de Empleo | CL | discovery | Official application portal only / discovery | https://www.bne.cl/ | Not recorded | 0 | Not recorded |
| Chile Empleos Públicos | CL | discovery | Official application portal only / discovery | https://www.empleospublicos.cl/ | Not recorded | 0 | Not recorded |
| Colombia Servicio Público de Empleo | CO | discovery | Official application portal only / discovery | https://www.serviciodeempleo.gov.co/ | Not recorded | 0 | Not recorded |
| Croatia HZZ Burza rada | HR | discovery | Official application portal only / discovery | https://burzarada.hzz.hr/ | Not recorded | 0 | Not recorded |
| Czechia Labour Office | CZ | discovery | Official application portal only / discovery | https://www.uradprace.cz/ | Not recorded | 0 | Not recorded |
| Czechia MPSV Open Vacancies | — | discovery | Documented API/feed candidate | https://data.mpsv.cz/od/soubory/volna-mista/volna-mista.json | https://data.mpsv.cz/od/soubory/volna-mista/volna-mista-metadata.jsonld | 0 | Not recorded |
| Denmark Jobnet | DK | discovery | Official application portal only / discovery | https://job.jobnet.dk/ | Not recorded | 0 | Not recorded |
| Denmark Jobnet JobannonceService | — | approval_required | Approval/authorization required | https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice | https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice | 0 | Not recorded |
| Dubai Careers | AE | discovery | Official application portal only / discovery | https://www.dubaicareers.ae/ | Not recorded | 0 | Not recorded |
| Egypt Government Jobs Portal - CAOA | EG | discovery | Documented API/feed candidate | https://jobs.caoa.gov.eg/Index.aspx | Not recorded | 0 | Not recorded |
| Egypt Ministry of Labour - Egyptian Work Platform | EG | discovery | Documented API/feed candidate | https://egywork.labour.gov.eg/ | Not recorded | 0 | Not recorded |
| Estonia Töötukassa | EE | discovery | Official application portal only / discovery | https://www.tootukassa.ee/en | Not recorded | 0 | Not recorded |
| EURES - European Job Mobility Portal | — | approval_required | Approval/authorization required | https://eures.europa.eu/ | Not recorded | 0 | Not recorded |
| Fantastic.jobs API | — | approval_required | Approval/authorization required | https://fantastic.jobs/api | https://developer.fantastic.jobs/terms | 0 | Not recorded |
| Findwork API | — | discovery | Documented API/feed candidate | https://findwork.dev/developers/ | https://findwork.dev/developers/ | 0 | Not recorded |
| Finland Job Market Finland | FI | approval_required | Approval/authorization required | https://tyomarkkinatori.fi/en | https://tyomarkkinatori.fi/en/instructions-and-support/interfaces/interfaces-for-job-postings/terms-of-use-for-job-market-finlands-job-posting-apis | 0 | Not recorded |
| France Travail | FR | approval_required | Approval/authorization required | https://www.francetravail.fr/ | Not recorded | 0 | Not recorded |
| Freehire Commercial Jobs API | — | discovery | Documented API/feed candidate | https://freehire.me/api/v1/jobs/search | https://freehire.me/jobs-api | 0 | Not recorded |
| Germany Bundesagentur für Arbeit Jobsuche | DE | discovery | Documented API/feed candidate | https://www.arbeitsagentur.de/jobsuche/ | Not recorded | 0 | Not recorded |
| Germany Karriere.NRW Open Data | — | active / enabled | Documented API/feed candidate | https://api.karriere.nrw/v1.0/opennrw/suche | https://www.govdata.de/dl-de/by-2-0 | 9 | Not recorded |
| Greece DYPA | GR | discovery | Official application portal only / discovery | https://www.dypa.gov.gr/ | Not recorded | 0 | Not recorded |
| Greenhouse - Stripe | — | approval_required | Approval/authorization required | https://stripe.com/jobs | https://developers.greenhouse.io/job-board.html | 7 | Not recorded |
| Hilton Careers | — | approval_required | Approval/authorization required | https://efet.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1009/jobs | Not recorded | 29 | Not recorded |
| Himalayas | — | connected / enabled | Documented API/feed candidate | https://himalayas.app/ | https://himalayas.app/terms | 375 | Not recorded |
| Iceland Directorate of Labour | IS | discovery | Official application portal only / discovery | https://island.is/en/o/directorate-of-labour | Not recorded | 0 | Not recorded |
| India National Career Service | IN | discovery | Official application portal only / discovery | https://www.ncs.gov.in/ | Not recorded | 0 | Not recorded |
| Indonesia Karirhub SIAPkerja | ID | discovery | Official application portal only / discovery | https://karirhub.kemnaker.go.id/ | Not recorded | 0 | Not recorded |
| Ireland JobsIreland | IE | discovery | Official application portal only / discovery | https://jobsireland.ie/en-US/home | Not recorded | 0 | Not recorded |
| Italy Cliclavoro | IT | discovery | Official application portal only / discovery | https://www.cliclavoro.gov.it/ | Not recorded | 0 | Not recorded |
| Japan Hello Work Internet Service | JP | approval_required | Approval/authorization required | https://www.hellowork.mhlw.go.jp/ | Not recorded | 0 | Not recorded |
| Jobiba Public Jobs API | — | discovery | Documented API/feed candidate | https://jobiba.com/marketplace/public-jobs-api | https://jobiba.com/job-feeds | 0 | Not recorded |
| Jobicy | — | connected / enabled | Documented API/feed candidate | — | https://jobicy.com/terms | 320 | Not recorded |
| Jooble API | — | approval_required | Approval/authorization required | https://jooble.org/api/about | https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation | 0 | Not recorded |
| JSearch - OpenWeb Ninja | — | active / enabled | Documented API/feed candidate | https://www.openwebninja.com/api/jsearch | https://www.openwebninja.com/terms | 0 | Not recorded |
| Latvia State Employment Agency | LV | discovery | Official application portal only / discovery | https://www.nva.gov.lv/en | Not recorded | 0 | Not recorded |
| Lets Employ SourceTracker oJobPub | — | discovery | Documented API/feed candidate | https://sources.letsemploy.org/exports/download-latest | https://docs.letsemploy.org/consuming/ | 0 | Not recorded |
| Lever - Spotify | — | connected / enabled | Documented API/feed candidate | https://jobs.lever.co/spotify | https://github.com/lever/postings-api | 25 | Not recorded |
| Lever Public Postings API | — | discovery | Documented API/feed candidate | https://github.com/Lever/postings-api | https://github.com/Lever/postings-api | 0 | Not recorded |
| Lithuania Užimtumo tarnyba | LT | discovery | Official application portal only / discovery | https://uzt.lt/en/ | Not recorded | 0 | Not recorded |
| Luxembourg ADEM | LU | discovery | Official application portal only / discovery | https://adem.public.lu/en.html | Not recorded | 0 | Not recorded |
| Malaysia MYFutureJobs | MY | discovery | Official application portal only / discovery | https://www.myfuturejobs.gov.my/ | Not recorded | 0 | Not recorded |
| Marriott Careers | — | approval_required | Approval/authorization required | https://ejwl.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX/jobs | Not recorded | 54 | Not recorded |
| Mexico Servicio Nacional de Empleo - Portal del Empleo | MX | discovery | Official application portal only / discovery | https://www.empleo.gob.mx/ | Not recorded | 0 | Not recorded |
| Netherlands Werk.nl | NL | discovery | Official application portal only / discovery | https://www.werk.nl/ | Not recorded | 0 | Not recorded |
| New Zealand Government Jobs | NZ | discovery | Official application portal only / discovery | https://jobs.govt.nz/portal/ | Not recorded | 0 | Not recorded |
| New Zealand Work and Income Jobs | NZ | discovery | Official application portal only / discovery | https://www.workandincome.govt.nz/work/find-jobs/ | Not recorded | 0 | Not recorded |
| NHS Jobs (England & Wales) | — | discovery | Documented API/feed candidate | https://www.jobs.nhs.uk/ | https://www.nhsbsa.nhs.uk/about-nhs-jobs/nhs-jobs-integration-and-benefits | 0 | Not recorded |
| Norway Arbeidsplassen NAV | NO | approval_required | Approval/authorization required | https://arbeidsplassen.nav.no/ | https://arbeidsplassen.nav.no/vilkar-api | 0 | Not recorded |
| Pakistan Overseas Employment Corporation | PK | discovery | Official application portal only / discovery | https://jobs.oec.gov.pk/ | Not recorded | 0 | Not recorded |
| Peru Empleos Perú | PE | discovery | Documented API/feed candidate | https://www.empleosperu.gob.pe/ | Not recorded | 0 | Not recorded |
| Philippines PhilJobNet | PH | discovery | Official application portal only / discovery | https://philjobnet.gov.ph/ | Not recorded | 0 | Not recorded |
| Poland ePraca | PL | discovery | Official application portal only / discovery | https://oferty.praca.gov.pl/ | Not recorded | 0 | Not recorded |
| Portugal IEFP Online | PT | discovery | Official application portal only / discovery | https://iefponline.iefp.pt/ | Not recorded | 0 | Not recorded |
| Reed API | — | approval_required | Approval/authorization required | https://www.reed.co.uk/developers | https://www.reed.co.uk/developers | 0 | Not recorded |
| Remote OK | — | connected / enabled | Documented API/feed candidate | — | https://remoteok.com/faq | 40 | Not recorded |
| Romania ANOFM | RO | discovery | Documented API/feed candidate | https://www.anofm.ro/ | Not recorded | 0 | Not recorded |
| Rwanda Civil Service Recruitment Portal | RW | discovery | Official application portal only / discovery | https://recruitment.mifotra.gov.rw/ | Not recorded | 0 | Not recorded |
| Saudi Arabia Jadarat | SA | discovery | Official application portal only / discovery | https://jadarat.sa/ | Not recorded | 0 | Not recorded |
| Singapore MyCareersFuture | SG | discovery | Documented API/feed candidate | https://www.mycareersfuture.gov.sg/ | Not recorded | 0 | Not recorded |
| Slovakia Employment Services | SK | discovery | Official application portal only / discovery | https://www.sluzbyzamestnanosti.gov.sk/ | Not recorded | 0 | Not recorded |
| Slovenia Employment Service | SI | discovery | Official application portal only / discovery | https://www.ess.gov.si/en/ | Not recorded | 0 | Not recorded |
| South Africa Department of Employment and Labour Vacancies | ZA | discovery | Official application portal only / discovery | https://www.labour.gov.za/Vacancies/Pages/Vacancies-List.aspx | Not recorded | 0 | Not recorded |
| South Africa DPSA Vacancy Circular | ZA | discovery | Official application portal only / discovery | https://www.dpsa.gov.za/newsroom/psvc/ | Not recorded | 0 | Not recorded |
| South Korea Work24 | KR | discovery | Official application portal only / discovery | https://www.work24.go.kr/ | Not recorded | 0 | Not recorded |
| Spain ECYL Open Vacancies | — | active / enabled | Documented API/feed candidate | https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/ofertas-de-empleo/records | https://creativecommons.org/licenses/by/4.0/deed.es | 4 | Not recorded |
| Spain Empléate | ES | approval_required | Approval/authorization required | https://empleate.gob.es/empleo/ | Not recorded | 0 | Not recorded |
| Spain Feina Activa SOC | — | discovery | Documented API/feed candidate | https://feinaactiva.gencat.cat/api/offers/offers-xml | https://administraciodigital.gencat.cat/ca/dades/dades-obertes/informacio-practica/llicencies/ | 0 | Not recorded |
| Sweden JobAd Links | SE | active / enabled | Documented API/feed candidate | https://links.api.jobtechdev.se/ | https://data.arbetsformedlingen.se/dataservice/jobad-links/ | 116 | Not recorded |
| Sweden Platsbanken | SE | active / enabled | Documented API/feed candidate | https://arbetsformedlingen.se/platsbanken/ | Not recorded | 77 | 2026-12-03 13:54:35.052475+00 |
| Switzerland Federal Jobs Portal | CH | discovery | Documented API/feed candidate | https://www.jobs.admin.ch/ | Not recorded | 0 | Not recorded |
| The Muse API | — | discovery | Documented API/feed candidate | https://www.themuse.com/developers/api/v2 | https://www.themuse.com/developers/api/v2 | 0 | Not recorded |
| TheirStack API | — | approval_required | Approval/authorization required | https://theirstack.com/ | https://theirstack.com/en/pricing | 0 | Not recorded |
| Türkiye İŞKUR | TR | discovery | Official application portal only / discovery | https://www.iskur.gov.tr/ | Not recorded | 0 | Not recorded |
| UAE Federal Government Jobs - iRecruitment | AE | discovery | Official application portal only / discovery | https://www.fahr.gov.ae/ | Not recorded | 0 | Not recorded |
| UK Civil Service Jobs | — | discovery | Unavailable/restricted pending change | https://www.civilservicejobs.service.gov.uk/ | https://www.gov.uk/government/publications/open-standards-for-government/publishing-vacancies-online-standards-profile--2 | 0 | Not recorded |
| UK DfE Teaching Vacancies | — | discovery | Documented API/feed candidate | https://teaching-vacancies.service.gov.uk/ | https://teaching-vacancies.service.gov.uk/pages/terms-and-conditions | 0 | Not recorded |
| UK Find a Job | GB | discovery | Documented API/feed candidate | https://www.gov.uk/find-a-job | Not recorded | 0 | Not recorded |
| United States USAJOBS | US | active / enabled | Official application portal only / discovery | https://www.usajobs.gov/ | Not recorded | 0 | 2026-12-03 13:37:25.547401+00 |
| US DOL SeasonalJobs Feeds | — | discovery | Documented API/feed candidate | https://seasonaljobs.dol.gov/feeds | https://seasonaljobs.dol.gov/feeds | 0 | Not recorded |
| Vietnam National Employment Exchange | VN | discovery | Documented API/feed candidate | https://vieclam.gov.vn/ | Not recorded | 0 | Not recorded |
| WhatJobs Publisher/Affiliate | — | approval_required | Approval/authorization required | https://www.whatjobs.com/affiliates | https://www.whatjobs.com/affiliates | 0 | Not recorded |
| Workcamino Data Sources | — | discovery | Documented API/feed candidate | https://workcamino.com/en/data | https://workcamino.com/en/data | 0 | Not recorded |
| Workforce Australia | AU | discovery | Documented API/feed candidate | https://www.workforceaustralia.gov.au/individuals/jobs/search | Not recorded | 0 | Not recorded |
| YubHub | — | connected / enabled | Documented API/feed candidate | — | https://yubhub.co/api/ | 78 | Not recorded |
| ZipRecruiter Publisher | — | approval_required | Approval/authorization required | https://www.ziprecruiter.com/publishers | https://www.ziprecruiter.com/publishers | 0 | Not recorded |

## Code review and safety

- Read the complete 55,726-character GitHub file and complete deployed Edge Function source; exact match confirmed.
- External source tasks use `Promise.allSettled`, `MAX_CONCURRENT_SOURCE_FETCHES = 4`, an 8 MiB response cap, and a 10-second timeout. The concurrency cap is per Edge Function instance, not globally distributed.
- Stored-job RPC fan-out uses `Promise.all(requests)`; one RPC rejection can fail the stored-job batch. This remains a code-level defect candidate; no patch was made because tests and safe deployment proof were not available in this run.
- Cross-source de-duplication currently keys on normalized title + company + country/location, not source job ID/canonical URL first. This can over-collapse distinct openings and miss changed-title duplicates. No change made.
- The Jobicy adapter still calls legacy `/api/v2/remote-jobs`; current official docs identify `/api/jobs` as canonical for new integrations. Migration requires fixture/schema and pagination tests; not changed in production.
- The function is public with `verify_jwt=false` and uses a service-role client internally. This needs a dedicated security review (authorization model, abuse controls, RPC exposure) before changing auth or adding more source traffic.
- No authenticated end-to-end website search JWT was available. No Deno test suite/build was run through the connector environment.

## Actions and non-actions

- Updated this audit document only. No job source rows, jobs, users, quotas, subscriptions, secrets, or production code were changed.
- No deployment performed.
- Blockers: numeric HTTP status for two publicly readable JSON endpoints; accessible test runtime for Jobicy/Himalayas/DOL ZIP payloads; written credentials/approvals for gated providers; authenticated JWT for end-to-end search; and individual terms review for the 72 rows without stored terms URL.

**Audit timestamp:** 2026-12-25 15:19 Africa/Cairo.


# Fresh audit update — 2026-12-26 15:40 Africa/Cairo

## Repository and production verification

- Read the complete default-branch `supabase/functions/smooth-endpoint/index.ts` from GitHub (55,726 characters; blob `720cdcd786515f7a83b08329128eff78bb95ad8`).
- Retrieved the complete deployed `smooth-endpoint` function source from Supabase project `wnmyermxwujdgfqmlngx`; deployment metadata reports version **158**, **ACTIVE**, `verify_jwt=false`.
- Compared the complete deployed `files[].content` string with the GitHub file: **exact_match = true**, both 55,726 characters. Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No code deployment or production setting change was made.

## Fresh read-only Supabase registry and jobs snapshot

- `public.job_sources`: **110** rows: active 6, connected 6, approval_required 31, discovery 67. Enabled records: **12**.
- Enabled names: Arbeitnow; Germany Karriere.NRW Open Data; Himalayas; Jobicy; JSearch - OpenWeb Ninja; Lever - Spotify; Remote OK; Spain ECYL Open Vacancies; Sweden JobAd Links; Sweden Platsbanken; United States USAJOBS; YubHub.
- Missing stored terms URL: **72**; missing country_code: **48**; missing source_url: **4**; missing last_sync_at: **108**.
- Current `public.jobs` read-only aggregate: **2,423 active**, **1,042 remote**, **540 missing country**, **1,246 missing source_published_at**, **0 missing apply_url**. These are database field counts, not live link checks or proof every source is currently running.
- Notable freshness gap: Sweden Platsbanken and USAJOBS have recorded last sync at 2026-12-03; all six connected records have no last_sync_at. Other enabled records also lack sync evidence. Do not infer health from is_enabled/sync_status.

## Public endpoint checks performed 2026-12-26

| Source / endpoint | Observed result | Assessment |
|---|---|---|
| Arbeitnow `https://www.arbeitnow.com/api/job-board-api` | Web retrieval returned `application/json`, non-empty `data`; inspected live records included slug, company_name, title, description, location, created_at, remote, canonical `https://www.arbeitnow.com/jobs/...` URL. One visible listing was a Berlin on-site role published 2026-12-26. | Payload/schema/listing/apply-destination content observed. Numeric HTTP status was not exposed by this inspection tool; therefore strict HTTP 2xx gate is **not certified**. Terms require link-back; API permission can be revoked. Commercial reuse is not sufficiently unambiguous from the general site licence vs API clause; obtain written clarification before expanding commercial ingestion. |
| Remote OK `https://remoteok.com/api` | Web retrieval returned `application/json`, non-empty array; first record contained id, company, position, date, location, apply_url, url. Example listing dated 2026-12-25 and labelled Remote MEX/North America. Response itself states follow-link to Remote OK and attribution are mandatory; do not use logo without written permission. | Payload/schema/job/original listing/apply URL observed. Numeric HTTP status not exposed, so strict HTTP 2xx gate is **not certified**. Country/region constraints must be preserved. |
| Ashby Linear public board `https://api.ashbyhq.com/posting-api/job-board/linear` | Web retrieval returned `application/json`, a non-empty `jobs` array with id, title, location, publishedAt, isListed, isRemote, jobUrl and applyUrl. Sample returned records had publication timestamps in 2021. | Schema and original links observed, but sample records are stale; **fails freshness acceptance** and is not a production-ready source. Ashby's official API documentation describes the endpoint as data for an organization's own careers page. Do not treat this as blanket third-party republication permission; obtain employer authorization/terms confirmation for an aggregator. Only listed jobs should be displayed. |
| Lever Spotify `https://api.lever.co/v0/postings/spotify?mode=json` | Web retrieval returned JSON array `[]`. | HTTP status number not exposed; no jobs were present, so **fails usable-source acceptance** for this board at this check. Public Lever Postings API is intended for custom job sites and returns published postings; this board currently supplied no records. |
| Jobicy `https://jobicy.com/api/jobs?count=10` | Current direct open attempt was inaccessible in this inspection tool. Official documentation was reviewed. | No live HTTP/schema/job test passed in this run. Official docs specify `/api/jobs` for new integrations, cursor pagination, public keyless access, attribution and canonical Jobicy listing links; hourly polling maximum and 1 request/second/IP. Do not migrate the adapter from the legacy path without fixture/pagination/status tests. |
| Himalayas `https://himalayas.app/jobs/api` | Current direct open attempt was inaccessible in this inspection tool. Official API documentation was reviewed. | No live HTTP/schema/job test passed in this run. Current docs say no key is required; requests without key have lower shared limits; keyed limits are 60/minute and 10,000/day; cached responses are hourly or longer. Use `applicationLink` unchanged and visible Himalayas attribution. Its terms prohibit syndicating these listings to other job boards/aggregators, Google Jobs/LinkedIn Jobs, or via JobPosting structured data. |
| Sweden JobStream | Official JobStream landing page opened and states CC0, public access, no API key/registration; dataset contains current and historical Platsbanken ads. API root returned no readable response body in this tool. | Legal/access documentation verified; payload/schema/jobs/apply links **not tested**. |
| U.S. DOL SeasonalJobs | Official feeds landing page opened. It explicitly invites third-party job-search sites/intermediaries to extract/index data for advertising to U.S. workers and states daily updates. Linked JSON resource resolves to a dated ZIP URL but was inaccessible in this inspection environment. Landing page says 790/790A H-2A job orders, 9142A H-2A applications and 9142B H-2B applications; current landing-page update shown as 12/25/2026 7 PM. | Reuse permission/documentation verified; feed payload, schema, current job count and application-link fields **not tested**. Do not enable until ZIP contents and application destination are validated. Clearly mark H-2A/H-2B and eligibility/work-authorization constraints. |

**Strict acceptance rule:** none of the above is recorded as fully passing the requested numeric HTTP-success + schema + fresh job + original apply URL gate in this run, because the web inspection output does not expose numeric status codes. Arbeitnow and Remote OK passed the content/schema/listing checks; Ashby failed freshness; Lever returned no jobs; Jobicy/Himalayas/DOL/JobStream were not payload-tested successfully.

## Current legal/integration classification clarifications

- **Documented API/feed, conditional display terms:** Himalayas, Jobicy, Remote OK, Sweden JobStream/JobAd Links, U.S. DOL SeasonalJobs, USAJOBS (API key approval), and the documented public feeds for Arbeitnow subject to its link-back and unresolved commercial licence interpretation. An endpoint's public availability is not a universal republication licence.
- **Employer-specific official careers/API only:** Ashby public job-posting endpoints and Lever Postings API expose published/listed postings for employer career-site use. Keep each employer board separate, preserve employer-hosted `jobUrl`/`applyUrl`, filter out unlisted/draft roles, and obtain written permission or clear terms for a multi-employer aggregator before production enablement. The live Ashby Linear response was stale; Lever Spotify returned an empty array.
- **Approval/credential required:** USAJOBS Search API requires an approved API key and required headers; the database source remains enabled but its API credentials/last sync were not evidenced in this check. Adzuna, Careerjet paid Job Data API, Reed, WhatJobs, ZipRecruiter, EURES/France Travail and the listed partner-only services remain gated until credentials/licence/partner permission are documented. France Travail must not be replaced by unofficial mirrors or scraping workarounds.
- **Official careers links only until feed and reuse rights are proven:** the remaining government portals and hospitality career pages in discovery/approval_required should remain links, not crawled feeds, until official API/feed and reuse terms are verified.
- **Not available/blocked for this run:** inaccessible endpoint responses or empty payloads are classified as unverified/unusable for this check, not as proof that a provider permanently blocks access. Do not bypass access controls, CAPTCHA, auth, robots restrictions or rate limits.

## Code review and operational safety

- The complete current function source was re-read from GitHub and Supabase and exact-match verified before considering any code change.
- Existing code still uses `Promise.allSettled` for external source isolation, a per-instance concurrency limit of 4, 8 MiB response cap and 10-second fetch timeout. Per-instance concurrency is not a global distributed quota.
- Stored-job RPC fan-out still uses `Promise.all`; one rejected RPC can reject the whole stored-job batch. This remains a candidate defect, not patched in this run.
- Cross-source deduplication still relies on normalized title + company + country/location rather than source job ID/canonical URL as the primary identity. This remains a candidate defect, not patched.
- Jobicy adapter still uses the legacy endpoint path; migration requires contract, fixture, pagination, freshness and link tests.
- Public function metadata still reports `verify_jwt=false` while the function uses a service-role client. This needs dedicated authorization/abuse/RPC exposure review. No JWT was available for authenticated end-to-end testing.
- No Deno build/test runner was available through the current GitHub/Supabase tools. No deployment was performed.

## Actions and non-actions

- Updated this audit document only. No job_sources rows, jobs, user data, quotas, subscriptions, secrets, source enablement, or production code were changed.
- Required to complete strict technical certification: a controlled runtime that exposes numeric HTTP status/headers and can perform bounded GETs; a valid JWT for authenticated end-to-end search; credentials/approvals for gated providers; and written clarification for commercial reuse where terms are ambiguous.

**Audit timestamp:** 2026-12-26 15:40 Africa/Cairo.


# Audit update — 2026-12-27 15:05 Africa/Cairo

## Fresh repository / production comparison

Read the complete default-branch file `supabase/functions/smooth-endpoint/index.ts` and the deployed `smooth-endpoint` file from Supabase.

- GitHub blob SHA: `720cdcd786515f7a83b08329128eff78bb95ad8`.
- GitHub source length: **55,726 characters**.
- Supabase deployment: **version 158, ACTIVE**.
- Supabase deployed source length: **55,726 characters**.
- Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- Exact content comparison: **MATCH**.
- `verify_jwt=false` remains configured. No setting was changed.

The older 2026-12-07 header at the top of this document is a historical snapshot and is superseded for current production state by this 2026-12-27 section and the 2026-12-26 entry below. The registry snapshot is still read-only; no source rows were changed.

## Current source registry (read-only)

The actual `public.job_sources` schema uses `name`, `source_type`, `terms_url`, `integration_method`, `is_enabled`, `source_url`, `country_code`, `source_category`, `sync_status`, `last_sync_at`, `last_sync_count`, `source_class`, `source_identity_status`, `source_review_note`, and `source_reviewed_at`. Earlier audit queries using a generic `status` or `enabled` column are invalid for this table; use `sync_status` and `is_enabled`.

Current grouping:
- `active`: 6 (5 official_government_portal, 1 third_party_aggregator), all enabled.
- `connected`: 6 public_job_api records, all enabled.
- `approval_required`: 31 (11 employer_career_site, 1 public_job_api, 1 third_party_aggregator, 18 unknown), all disabled.
- `discovery`: 67 (1 third_party_aggregator, 66 unknown), all disabled.
- Total: **110 records; 12 enabled**.

Enabled/connected source names and current registry metadata:
- Germany Karriere.NRW Open Data — Germany (country_code currently null); official Open.NRW API; enabled/active; terms URL is DL-DE BY 2.0; last_sync_at null and last_sync_count 0.
- Spain ECYL Open Vacancies — Spain (country_code currently null); official Opendatasoft API; enabled/active; CC BY 4.0; last_sync_at null and last_sync_count 0.
- Sweden JobAd Links — Sweden; public CC0 API; enabled/active; last_sync_at null and last_sync_count 0.
- Sweden Platsbanken — Sweden; JobSearch API and JobStream v2; enabled/active; last recorded sync 2026-12-03 with 49 jobs.
- United States USAJOBS — United States; federal API adapter; enabled/active; last recorded sync 2026-12-03 with 21 jobs.
- JSearch - OpenWeb Ninja — commercial API requiring x-api-key; enabled/active; country_code null; last_sync_at null and count 0. Do not run without the configured credential and applicable plan/terms.
- Arbeitnow — public API; enabled/connected; source_url is null in registry, terms_url currently points to the site root rather than a specific API terms page; no last sync timestamp/count.
- Himalayas — public API; enabled/connected; official terms/API docs are available; no last sync timestamp/count.
- Jobicy — public API; enabled/connected; registry source_url null and terms_url points to /terms rather than current API fair-use page; no last sync timestamp/count.
- Lever - Spotify — employer-specific public Lever postings endpoint; enabled/connected; employer/country scope is Spotify; no last sync timestamp/count.
- Remote OK — public JSON API; enabled/connected; FAQ currently stored as terms URL; no last sync timestamp/count.
- YubHub — public read-only API with stated 30 requests/minute per IP and 60-day freshness policy; enabled/connected; no last sync timestamp/count.

Administrative enabled/connected states do not prove live health. The 108 rows without last_sync_at remain operationally unverified by sync telemetry.

## Current jobs and apply-link health

Read-only SQL on `public.jobs`:
- Active jobs: **2,423**.
- Active remote jobs: **909**.
- Active jobs missing country: **501**.
- Active jobs missing source_published_at: **1,208**.
- Active jobs with stored apply_url: **2,423** (stored URL presence is not proof the destination is still valid).

Stored apply-link status among active jobs:
- reachable: **1,829**
- not_found: **429**
- redirected: **158**
- access_blocked: **2**
- check_error: **2**
- server_error: **3**

These are stored checker outcomes, not fresh live checks performed for every job during this audit. Redirects require canonical destination review; blocked/error links must not be treated as confirmed working.

## Limited live public endpoint inspection in this run

- Remote OK: the public endpoint `https://remoteok.com/api` opened as `application/json`. The response includes a legal notice requiring a followed link to the original Remote OK listing and source attribution, and says not to use its logo without written permission. The inspected payload contained job records with IDs, dates, company, position, location, `apply_url`, and canonical `url`. Example record date: 2026-12-26; example location restriction: US Only. **Numeric HTTP status was not exposed by this inspection tool**, so this is a content/schema observation, not strict HTTP-2xx certification.
- Arbeitnow: `https://www.arbeitnow.com/api/job-board-api` opened as `application/json`, with a non-empty `data` array. Inspected records included slug, company_name, title, description, location, created_at, remote, and canonical `url` on arbeitnow.com. **Numeric HTTP status was not exposed**, so strict HTTP-2xx certification is not claimed.
- Jobicy: direct open of `https://jobicy.com/api/jobs?count=5` was inaccessible in this web inspection channel. No live success claimed.
- Himalayas: direct open of `https://himalayas.app/jobs/api?limit=5` was inaccessible in this web inspection channel. No live success claimed.
- No DOL ZIP or Sweden JobStream endpoint payload was re-tested in this run.

### Updated documented API / feed classification

1. **Documented API/feed, subject to provider-specific use conditions**
   - Jobicy: current canonical API is `GET https://jobicy.com/api/jobs`, no key for public feed, cursor pagination and seven-day feed window. Public integrations must credit Jobicy and preserve canonical Jobicy listing URLs; polling/sync no more than hourly and rate no more than one request/second/IP. Commercial API for direct ATS application URLs is optional and requires an API key. The production adapter still calls legacy `/api/v2/remote-jobs`; migration is not performed in this audit.
   - Himalayas: public `GET https://himalayas.app/jobs/api` and search API; no key for basic use. Use `applicationLink` unchanged and visibly credit Himalayas. Expired listings must be removed. Its terms prohibit passing listings to third-party job boards/aggregators, Google Jobs or LinkedIn Jobs, including through feeds or JobPosting structured data. Do not integrate into a syndication route that violates these restrictions.
   - Remote OK: public JSON API; preserve its original listing URL, followed backlink and source attribution; no logo without written permission. Payload includes country restrictions such as US Only.
   - Sweden JobStream / JobAd Links: official public open data; CC0. JobStream overlaps Platsbanken, so treat it as a transport for the same provider, not an additional source. Respect tombstones/removal events and durable incremental cursors.
   - U.S. DOL SeasonalJobs: official H-2A/H-2B feeds and documented third-party job-site use. The actual ZIP/JSON payload schema and original application links still require a successful bounded test before activation.
   - Karriere.NRW Open.NRW: documented JSON search API under DL-DE BY 2.0; include provider, licence, dataset URI, and modification notice. Current source row lacks country_code and sync telemetry.
   - Spain ECYL: official Opendatasoft dataset under CC BY 4.0; attribution to Junta de Castilla y León and licence/dataset link required. Current source row lacks country_code and sync telemetry.

2. **Official employer application/career links only unless an employer-specific permission is recorded**
   - Employer-specific Ashby, Greenhouse and Lever boards. A visible public board endpoint is not blanket permission for a third-party aggregator to republish all employer listings. Preserve canonical employer/ATS application URL and listing visibility; do not infer a general platform-wide licence.
   - Marriott, Hilton, Accor and other employer career portals remain official application destinations until a documented public feed and reuse terms are verified.

3. **Approval / credentials required**
   - JSearch / OpenWeb Ninja requires a configured x-api-key and applicable commercial plan/terms; do not attempt unauthenticated workarounds.
   - USAJOBS API requires its official API credentials for production use; retain key only server-side.
   - Adzuna, TheirStack, WhatJobs Publisher, ZipRecruiter Publisher and similar commercial/affiliate sources require their own accounts, written licences, publisher approval or credentials as stated by each provider.
   - France Travail job-offer distribution API is not a general anonymous public feed; use its official approval/contact route and do not scrape or use unofficial mirrors.
   - Germany BA HR-BA XML requires an interface/partner agreement and employer participation/consent.

4. **Not available / blocked for this run**
   - Jobicy and Himalayas direct URL opens failed in the web inspection channel; this is a tool-access failure, not proof that the providers permanently block access.
   - Ashby - Linear prior sample had stale publication dates (2021) and must remain unapproved until fresh open listings are confirmed.
   - Lever - Spotify previously returned an empty array; do not count it as a successful live source until non-empty current jobs are observed.
   - No CAPTCHA, authentication, robots policy, or rate limit was bypassed.

## Complete function code review — current v158

The complete 55,726-character GitHub file and the complete deployed `index.ts` were read and exact-match verified. Current direct external search adapters in this function are Remotive, Arbeitnow, Jobicy, and USAJOBS, plus the stored-job RPC. Registry presence for Himalayas, Remote OK, YubHub, Lever and other providers does **not** mean those are directly invoked by this function.

Current safeguards:
- External source calls use `Promise.allSettled` to isolate provider failures.
- Per-instance source concurrency cap: 4.
- Maximum response body: 8 MiB.
- Fetch timeout: 10 seconds.
- The concurrency cap is local to one Edge Function instance, not a distributed global limit.

Outstanding code issues confirmed in the exact current file:
- Stored RPC fan-out in `fetchStoredJobs` still uses `Promise.all`; one failed page rejects the entire stored-job batch. Safer page-level isolation needs a regression test proving successful pages survive.
- Cross-source deduplication still uses normalized title + company + country/location as its only key. It can collapse distinct vacancies or miss the same vacancy across providers. Future fix should prioritize provider + source_job_id, then canonical listing URL, then a conservative normalized fallback.
- Jobicy still uses the legacy endpoint `/api/v2/remote-jobs`; migrate only after contract, cursor, freshness, normalization and link tests.
- Current function has no direct Himalayas or Remote OK adapter, despite those providers being present in the registry.
- `verify_jwt=false` plus internal service-role access requires a dedicated authorization, input validation, abuse/rate-limit and privileged-RPC exposure review. No auth setting change was made.
- No Deno test/build runner or authorized end-to-end user JWT was available through the current connected tools; no deployment was performed.

## Actions and non-actions

- Updated this audit document only.
- No job source rows, job rows, user records, quotas, subscriptions, source enablement, secrets, Edge Function code, or deployment settings were changed.
- Strict source certification still requires an HTTP client/runtime that exposes numeric status and headers, successful bounded response/schema/link checks, and valid credentials/approvals for gated providers.
- The next safe code change should be developed with fixture-based tests for RPC page isolation and source-ID/canonical-URL deduplication, then reviewed against the exact production version before any deployment.

**Audit timestamp:** 2026-12-27 15:05 Africa/Cairo.


---

# Fresh audit update — 2026-12-28 15:36 Africa/Cairo

## Live repository and production verification

- Read the complete default-branch `supabase/functions/smooth-endpoint/index.ts` from GitHub and the complete deployed Edge Function file from Supabase.
- GitHub source length: **55,726 characters**; blob SHA: `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase deployed version: **158**, status **ACTIVE**, `verify_jwt=false`; deployed file length: **55,726 characters**; deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- Exact string comparison of GitHub and deployed `index.ts`: **MATCH**.
- Supabase project `wnmyermxwujdgfqmlngx`: **ACTIVE_HEALTHY**.
- No source rows, job rows, user records, quotas, subscriptions, secrets, Edge Function code or deployment settings were changed.

## Fresh live endpoint checks — 2026-12-28

The web inspection tool exposed JSON content for the following public endpoints. It did **not** expose the numeric HTTP status code in the returned page metadata; therefore this is recorded as successful JSON retrieval and schema/content inspection, but **not a fully certified HTTP 2xx test** under the project's strict acceptance rule.

| Source | Endpoint | Observed result | Jobs in inspected response | Apply/source link | Decision |
|---|---|---|---:|---|---|
| Remote OK | https://remoteok.com/api | JSON; current listings dated 2026-12-26 and 2026-12-27; fields include id, epoch, company, position, tags, description, apply_url, url | Non-empty; full response has 1,263 lines | Canonical Remote OK URL and apply_url present | Payload/schema pass; numeric HTTP status unobserved |
| Arbeitnow | https://www.arbeitnow.com/api/job-board-api | JSON; non-empty data array; inspected records include slug, company_name, title, description, location, created_at, remote, url | Non-empty; full response has 2,622 lines | Canonical Arbeitnow listing URL present | Payload/schema pass; numeric HTTP status unobserved |
| Himalayas | https://himalayas.app/jobs/api | JSON; updatedAt 2026-12-28; totalCount 125,426; nextCursor present; inspected jobs include title, companyName, pubDate, expiryDate, applicationLink, guid and locationRestrictions | 20 in the returned page | applicationLink and guid present | Payload/schema pass; numeric HTTP status unobserved |
| Jobicy | https://jobicy.com/api/jobs?count=5 | URL inaccessible through this web inspection tool | Not observed | Not observed | Test blocked by inspection tool; do not label provider unavailable |
| Sweden JobStream | https://jobstream.api.jobtechdev.se/ and /snapshot, /v2/snapshot | Root returned no readable lines; snapshot URLs inaccessible through inspection tool | Not observed | Not observed | No payload test |
| U.S. DOL SeasonalJobs | Official feed landing page | Landing page readable; it explicitly says third-party job-search sites/intermediaries may extract/index feeds for advertising to U.S. workers; daily updates at midnight Eastern | Feed payload not retrieved | Data dictionaries and feeds are linked on official page | Reuse route documented; ZIP/JSON payload test blocked |

### Official DOL feed endpoints linked by the landing page

- H-2A 790/790A: `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/jo/2026-12-28`
- H-2A 9142A: `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2a/2026-12-28`
- H-2B 9142B: `https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/h2b/2026-12-28`

All three linked feed payload URLs were inaccessible through the inspection tool. No ZIP contents, schema, job count or original application links were verified. Keep payload test **NOT PASSED** until a permitted HTTP client can inspect the files.

Official landing page: https://seasonaljobs.dol.gov/feeds (page states last updated 12/27/2026, 7 PM).

## Source registry re-check

A fresh read-only query of `public.job_sources` returned the following exact grouping (110 total records):

| sync_status | source_class | enabled | records |
|---|---|---:|---:|
| active | official_government_portal | yes | 5 |
| active | third_party_aggregator | yes | 1 |
| connected | public_job_api | yes | 6 |
| approval_required | employer_career_site | no | 11 |
| approval_required | public_job_api | no | 1 |
| approval_required | third_party_aggregator | no | 1 |
| approval_required | unknown | no | 18 |
| discovery | third_party_aggregator | no | 1 |
| discovery | unknown | no | 66 |
| **Total** | | | **110** |

Totals: **12 enabled**, **6 connected**, **31 approval_required**, **67 discovery**. These are registry states, not proof of live adapter health.

Fresh jobs aggregate query (using the actual schema columns) returned: **2,423 active jobs**, **1,042 remote**, **540 missing country**, **1,246 missing source_published_at**, **0 missing apply_url**. Presence of a stored apply_url does not prove that it is reachable or still open.

## Important legal and data-quality observations

- Himalayas' current API documentation says public API access requires no key, supports cursor pagination, and permits displaying jobs on a site/app operated by the integrator. Every Apply action must use `applicationLink` unchanged; visibly link Himalayas as source; remove expired listings; do not syndicate these listings to other job boards/aggregators or Google Jobs/LinkedIn Jobs, including via feeds or JobPosting structured data. Current API page: https://himalayas.app/api.
- Jobicy's current official documentation identifies `GET https://jobicy.com/api/jobs` as the preferred endpoint for new integrations; public access needs no key, provides cursor pagination and listings in a seven-day publication window. Keep Jobicy's canonical listing URL for public access; direct employer application URL is part of its optional Commercial API. Respect fair-use and polling limits. Docs: https://jobicy.com/jobs-rss-feed and https://github.com/Jobicy/remote-jobs-api.
- USAJOBS public job data has open downstream reuse terms, but its Search API requires a registered API key and the required Host, User-Agent and Authorization-Key headers. No unauthenticated workaround should be attempted. Official docs: https://developer.usajobs.gov/apirequest/ and https://developer.usajobs.gov/guides/authentication.
- Ashby's public job posting API is documented for obtaining currently published postings for an organization's own careers page. It is not blanket authorization to aggregate every employer's listings; only use employer-authorized board identifiers and listed public jobs. Official docs: https://developers.ashbyhq.com/docs/public-job-posting-api.
- Sweden JobStream remains a documented public CC0 API, but this run did not retrieve a readable snapshot/stream payload. Official docs: https://jobstream.api.jobtechdev.se/ and https://data.arbetsformedlingen.se/dataservice/jobstream/.

## Code and deployment decision

- Current deployed v158 code matches GitHub exactly.
- The audit's previously recorded code concerns remain open: stored RPC page fan-out uses `Promise.all`; cross-source deduplication needs provider/source-job-ID and canonical-URL precedence; Jobicy adapter still needs a tested migration to `/api/jobs`; no direct Himalayas or Remote OK adapter exists in `smooth-endpoint`.
- No Deno test/build runner or authorized end-to-end user JWT was available through the connected tools. No source adapter or production code was changed, and no deployment was performed.
- Numeric HTTP status evidence for the three JSON payloads inspected above remains unavailable from the web inspection response. This must not be silently converted into an HTTP 2xx assertion.

## Current blockers and next safe work

1. Use an authorized HTTP runtime that reports numeric status, headers, body size and timeout behavior to certify the three JSON endpoints and test Jobicy, JobStream and DOL feed payloads.
2. Validate each returned application link and source link without replacing provider URLs; test expiry, country restrictions, language and remote eligibility.
3. Review individual terms/attribution for all remaining registry rows; do not infer permission from a public careers page or an enabled DB flag.
4. Develop fixture-based regression tests for stored-RPC page isolation and conservative deduplication before changing production code.
5. Obtain valid USAJOBS/JSearch credentials and any required provider approvals through official channels.

**Audit timestamp:** 2026-12-28 15:36 Africa/Cairo.


---

# Audit update — 2026-12-29 15:05 Africa/Cairo

## Repository / production integrity

- Repository: `ehab3333/Global-career-Ai`; Supabase project: `wnmyermxwujdgfqmlngx`.
- Read the full GitHub `supabase/functions/smooth-endpoint/index.ts` and the deployed Edge Function file.
- GitHub file length: **55,726 characters**; deployed file length: **55,726 characters**; exact string comparison: **MATCH**.
- GitHub blob SHA: `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase function: `smooth-endpoint`, version **158**, status **ACTIVE**, `verify_jwt=false`.
- Deployed function SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No function code, auth setting, source row, job, user, quota, or subscription was changed.

## Current source registry (read-only database query)

The actual schema uses `sync_status`, `source_class`, and `is_enabled` (not a generic `status` column on `job_sources`). Current grouping:

| sync_status | source_class | enabled | records |
|---|---|---:|---:|
| active | official_government_portal | yes | 5 |
| active | third_party_aggregator | yes | 1 |
| connected | public_job_api | yes | 6 |
| approval_required | employer_career_site | no | 11 |
| approval_required | public_job_api | no | 1 |
| approval_required | third_party_aggregator | no | 1 |
| approval_required | unknown | no | 18 |
| discovery | third_party_aggregator | no | 1 |
| discovery | unknown | no | 66 |
| **Total** | | | **110** |

Therefore 12 records are enabled, 6 are marked connected, 31 require approval, and 67 remain discovery. These are administrative classifications only; they do not prove current endpoint health or rights to republish.

## Current active job quality (read-only query)

| Metric | Current count |
|---|---:|
| Active jobs | 2,423 |
| Active remote jobs | 909 |
| Active jobs missing country | 501 |
| Active jobs missing original source publication date | 1,208 |
| Active jobs missing stored apply_url | 0 |

A stored apply URL is not proof that the destination is currently reachable. Preserve source-specific eligibility and never infer worldwide eligibility from a generic “Remote” label.

## Current deployed search-path review

The complete deployed function confirms direct external adapters for Remotive, Arbeitnow, Jobicy, and conditional USAJOBS, plus stored-job RPC search. Other sources present in `job_sources` are not thereby proven to be invoked by this search handler.

Two concrete code findings remain:

1. `fetchStoredJobs` uses `Promise.all(requests)`; one failed page RPC throws and can discard successful page results. Replace only with bounded per-page settlement after regression tests prove partial results are retained and errors are diagnosed.
2. `deduplicateJobs` still keys only on normalized title + company + country/location. This can merge distinct vacancies and miss duplicates whose title/location changes. Prefer stable source identity (source name + source_job_id), then canonical source URL, then a conservative fallback.
3. The deployed Jobicy adapter still references the legacy `/api/v2/remote-jobs` route. Official current documentation recommends `/api/jobs`; migrate only after mapping the new response fields and cursor semantics. The public feed's canonical Jobicy job URL must remain the source/apply destination; a direct employer ATS URL is not guaranteed by the free feed.
4. The existing external source fan-out uses `Promise.allSettled`, a per-instance concurrency cap of 4, an 8 MiB response cap and a 10-second fetch timeout. The cap is per Edge Function instance, not a distributed global rate limiter.

No source adapter or code was changed because Deno regression tests and an authenticated end-to-end invocation were not available.

## Fresh public endpoint inspection — 2026-12-29

The web inspection tool successfully opened the following endpoints and exposed JSON content. It did not expose the numeric HTTP status code in its result. To follow the strict audit rule, these are recorded as **payload/schema observed; numeric HTTP 2xx not independently evidenced**, not as full HTTP-pass certification.

| Source | Official endpoint | Payload observed | Jobs / sample validation | Original destination / freshness |
|---|---|---|---|---|
| Jobicy | https://jobicy.com/api/jobs | JSON object; `jobs`, `jobCount`, `lastUpdate`, `nextCursor`, `hasMore` | `jobCount=100`; sample includes id, jobTitle, companyName, jobGeo, jobType, jobDescription | `url` points to canonical Jobicy job page; sample feed updated 2026-12-29 09:20 UTC; sample expiry dates available |
| Himalayas | https://himalayas.app/jobs/api?limit=20 | JSON object; jobs array, cursor, estimated totalCount | 20 jobs in returned page; sample includes title, companyName, employmentType, locationRestrictions, timezoneRestrictions, pubDate, expiryDate | `applicationLink` and `guid` observed; use applicationLink unchanged and visibly credit Himalayas; do not syndicate to third-party job boards/Google Jobs/LinkedIn Jobs or JobPosting structured data |
| Arbeitnow | https://www.arbeitnow.com/api/job-board-api | JSON object; `data`, `links`, `meta` | `meta.per_page=300`; sample has slug, company_name, title, description, remote, location, created_at | `url` is canonical Arbeitnow job page; created_at present; sample includes Germany, UK, France, Switzerland and Netherlands domains/locations. Terms in response request backlink and say commercial use should contact provider/propose fee |
| Remote OK | https://remoteok.com/api | JSON array; first item contains API terms notice; subsequent objects contain job fields | Non-empty job objects observed, with id, slug, company, position, date, location, apply_url, url | apply_url/url point to Remote OK job pages; sample dates 2026-12-22 through 2026-12-28; enforce location restrictions such as US Only, UK Only, Canada Only, Europe, Asia and Worldwide |

### Direct validation observations

- Jobicy sample includes a role explicitly “100% Remote within Spain” with `jobGeo=Spain`; another sample shows a Singapore-located job. Treat remote status and geographic eligibility as separate fields.
- Himalayas sample contains a United States-restricted position; locationRestrictions and timezoneRestrictions must be preserved. The `applicationLink` is a Himalayas URL and must not be rewritten to an employer link.
- Arbeitnow returned a Germany-heavy page but also UK, France, Switzerland and Netherlands entries. The endpoint is not Germany-only; infer country carefully from canonical country/location fields and do not mark every record remote.
- Remote OK explicitly includes location constraints. A “Remote” title is not evidence of global eligibility.
- The Jobicy free-feed record exposes the canonical Jobicy listing URL. Do not fabricate a direct ATS apply URL if the payload does not contain one.
- These are one-page snapshots only; no exhaustive pagination, complete URL HEAD checks, language coverage audit, or duplicate-rate calculation was performed.

### Public official documentation reviewed on 2026-12-29

- Himalayas API terms/docs: https://himalayas.app/api and https://himalayas.app/docs/remote-jobs-api. Public API requires no key; keyed tier documents 60 requests/minute and 10,000/day. Use `applicationLink` unchanged, visible source credit, and no third-party job-board/feed/JobPosting syndication.
- Jobicy API docs/fair use: https://github.com/Jobicy/remote-jobs-api and https://jobicy.com/jobs-rss-feed. New route is `/api/jobs`; public API does not require a key; commercial use is allowed under published fair-use rules with Jobicy attribution and canonical listing URL. Poll no more than hourly and stay within 1 request/second/IP.
- Remote OK: https://remoteok.com/api. Response itself requires followed link-back and source credit; no logo without written permission.
- Arbeitnow: https://www.arbeitnow.com/api/job-board-api. Response states free public API, requests backlink, and asks commercial users to contact the provider/propose a monthly fee. Treat commercial republication as requiring clarification/arrangement until confirmed.
- Sweden JobStream: https://data.arbetsformedlingen.se/dataservice/jobstream/ and https://jobstream.api.jobtechdev.se/. Official docs state CC0 and public access/no API key; direct `/v2/snapshot` could not be read by this inspection tool, so payload validation remains pending.
- USAJOBS: https://developer.usajobs.gov/guides/authentication and https://developer.usajobs.gov/apirequest/. Search APIs require approved API key and headers (Host, User-Agent, Authorization-Key); do not call without issued credentials.
- Lever: https://github.com/lever/postings-api and https://hire.lever.co/developer/documentation. The public postings API is designed for an employer's own job site; it is not a global cross-company search API. Keep each employer board isolated and preserve hostedUrl/applyUrl.
- DOL SeasonalJobs: https://seasonaljobs.dol.gov/feeds. The official page states third-party job-search websites/intermediaries may extract/index the feeds for advertising to U.S. workers; feeds update daily. On 2026-12-29 the landing page reported last update 12/28/2026 7 PM. All three linked JSON resources resolve to dated ZIP URLs but could not be opened by this inspection tool; no payload/schema/job count is claimed.

## Classification guidance for this inventory

- **Documented API/Feed:** Himalayas, Jobicy, Remote OK, Sweden JobStream (payload test pending), DOL SeasonalJobs (ZIP payload test pending), Lever only for each participating employer's own public postings. Arbeitnow has a public API, but its commercial-use wording requires provider clarification/arrangement before treating it as unrestricted commercial republication.
- **Official application links only:** Marriott, Hilton, Accor and other employer career pages where no generally authorized third-party feed/republication terms have been established.
- **Approval / credentials required:** USAJOBS Search API (issued API key); JSearch/OpenWeb Ninja (valid API key/plan); France Travail and partner-only services; Germany HR-BA XML partner distribution; other providers whose current records explicitly say approval_required.
- **Unavailable / not validated:** Sweden JobStream payload in this inspection channel; DOL ZIP payloads in this inspection channel; any discovery record lacking a documented endpoint/permission. Do not mark these “blocked/prohibited” unless the provider actually prohibits the intended use; “not validated” is distinct from “prohibited.”

## Outstanding blockers and next safe actions

- No USAJOBS API key/JWT was available for authenticated integration testing.
- No JSearch API key was available.
- No approved runtime was available for DOL ZIP extraction or JobStream snapshot validation.
- No Deno test runner was available for the RPC failure-isolation and deduplication regression suite.
- The audit has not yet individually resolved all 67 discovery records and 31 approval-required records; this remains necessary before calling the full source inventory complete.
- No deployment was performed. No database writes were made. No job source was enabled/disabled. No user data, jobs, quota, subscription, or production auth setting was changed.

**Change log 2026-12-29:** documentation-only audit update. The public endpoint payloads above were inspected; numeric HTTP status codes were not exposed by the inspection tool, so no endpoint is falsely marked as a complete HTTP 2xx pass.


## Additional official-source discovery — 2026-12-29

These findings refine the inventory and should be carried into the per-source rows before the audit is called complete.

| Provider / country | Official method | Classification | Conditions / current finding |
|---|---|---|---|
| Canada Job Bank | XML job feed request via https://www.jobbank.gc.ca/network | **Approval required** | Official page requires an active Canadian Business Number, an established employment website aimed at a Canadian audience, free job-seeker access without account, and a direct Job Bank backlink for each feed listing. No feed credentials or approval were available; do not scrape the public search UI as a workaround. |
| New Zealand jobs.govt.nz | Official public-service careers portal | **Official application links only; sunset announced** | Official Public Service Commission notice says no new vacancies from 2027-02-01 and full site closure 2027-03-01. Existing listings remain only until normal closing dates or site closure. Do not build a long-lived integration; preserve agency career-site destinations. |
| Australia Jobs and Skills Australia (JSA) | JSA data API factsheet | **Not a vacancy feed / access registration** | Official October 2026 factsheet describes labour-market/statistical data API, planned public availability December 2026, free but requires myID to request access. It is not evidence of an individual vacancy feed. |
| Australia Workforce Australia | Official search portal | **Official links only / no public API validated** | Current official search page exposes vacancy totals and web filters, but no official public third-party job feed/API terms were found in this run. No automated extraction attempted. |
| EURES / EU | Official EURES job-search portal and help pages | **Official links only pending authorization** | Official portal says vacancy data is updated daily by European PES and details include application method/contact. The publicly found OpenAPI spec is explicitly reverse-engineered and non-official; do not integrate that undocumented endpoint without EURES authorization/official documentation. |
| Germany Karriere.NRW | Official Open.NRW JSON API | **Documented API; source publication consent is scoped** | Official PDF says only externally advertised state jobs explicitly released by editors as Open Data are returned; archived jobs are not included. Attribution licence DL-DE BY 2.0 applies. Do not infer all NRW jobs are available. |

Official references:
- Canada Job Bank network/feed request: https://www.jobbank.gc.ca/network
- New Zealand closure notice: https://www.publicservice.govt.nz/publications/information-on-the-closure-of-jobs-govt-nz
- JSA API factsheet (October 2026): https://www.jobsandskills.gov.au/sites/default/files/2026-10/jsa_data_api_-_roadshow_2026_factsheet.pdf
- Workforce Australia official search: https://www.workforceaustralia.gov.au/individuals/jobs/search
- EURES vacancy information: https://eures.europa.eu/eures-services/help-and-support_en
- Karriere.NRW Open Data API documentation: https://karriere.nrw/karriere.nrw-opendata-api.pdf

## Verification boundary

The direct web opens on 2026-12-29 exposed JSON payloads and Content-Type for Jobicy, Himalayas, Arbeitnow and Remote OK, but did not expose numeric HTTP status codes. The container's independent urllib probe could not resolve DNS in its isolated runtime. Thus the source payload/schema checks are documented, but no numeric HTTP 2xx result is claimed. DOL ZIP downloads and JobStream v2 snapshot remained inaccessible to the inspection channel. Do not promote these to “fully tested” solely from documentation or an accessible landing page.



# Fresh production and source audit — 2026-12-30 15:12 Africa/Cairo

## Authoritative current-state verification

- Supabase project `wnmyermxwujdgfqmlngx` is ACTIVE_HEALTHY.
- Edge Function `smooth-endpoint`: version 158, status ACTIVE, `verify_jwt=false`.
- Deployed entrypoint SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- GitHub default-branch entrypoint: blob 720cdcd786515f7a83b083291e28eff78bb95ad8, 55726 characters.
- Full deployed entrypoint retrieved and compared: EXACT MATCH (55726 deployed characters vs 55726 GitHub characters).
- No production function, auth setting, database row, source flag, job, user, quota or subscription was changed.

## Current registry status (read-only SQL)

- active / official_government_portal / enabled=true: 5
- active / third_party_aggregator / enabled=true: 1
- approval_required / employer_career_site / enabled=false: 11
- approval_required / public_job_api / enabled=false: 1
- approval_required / third_party_aggregator / enabled=false: 1
- approval_required / unknown / enabled=false: 18
- connected / public_job_api / enabled=true: 6
- discovery / third_party_aggregator / enabled=false: 1
- discovery / unknown / enabled=false: 66
- Total registry rows: 110.
- Enabled rows: 12.
- Registry states are administrative, not live API certification.

## Current active-job quality snapshot (read-only SQL)

- Active jobs: 2423; remote: 909; missing country: 501; missing source_published_at: 1208; missing apply_url: 0.
- Stored-row fields are not a fresh HTTP recheck of every application destination.

## Fresh public endpoint checks — 2026-12-30

| Source | Direct inspection | Observed data | Strict result |
|---|---|---|---|
| Himalayas | Opened `https://himalayas.app/jobs/api?limit=20`; browser reported application/json and rendered 20 job objects | totalCount=123719; nextCursor present; first job includes title/company, locationRestrictions, pubDate, expiryDate, applicationLink, guid | Payload/schema/jobs/apply field verified. Numeric HTTP status not exposed; HTTP 2xx gate NOT certified. |
| Arbeitnow | Opened `https://www.arbeitnow.com/api/job-board-api`; browser reported application/json and rendered non-empty data array | First job includes slug, company_name, title, description, remote, url, created_at | Payload/schema/jobs/canonical listing URL verified. Numeric HTTP status not exposed; HTTP 2xx gate NOT certified. Commercial reuse needs clarification. |
| Remote OK | Opened `https://remoteok.com/api`; browser reported application/json | Non-empty array; first record includes ID, date, company, position, apply_url, url; embedded API notice requires followed source link and no logo without written permission | Payload/schema/jobs/apply URL verified. Numeric HTTP status not exposed; HTTP 2xx gate NOT certified. |
| Jobicy | Direct endpoint `https://jobicy.com/api/jobs?count=5` inaccessible in this run | Official docs say public no-key, 7-day feed, cursor pagination; public url is Jobicy listing URL; direct ATS URL needs optional paid key | Endpoint test NOT PASSED. |
| U.S. DOL SeasonalJobs | Official feeds page opened as HTML and dated 12/29/2026 7 PM; three JSON links resolve to dated ZIP URLs but ZIPs inaccessible | Official page explicitly permits third-party job-search sites/intermediaries to extract/index daily feeds for U.S. workers; H-2A/H-2B, prior 20 days | Permission route documented; payload/schema/job/apply-link test NOT PASSED. |
| Sweden JobStream | Snapshot endpoint inaccessible in this run | Official open-data/CC0 documentation remains relevant | Payload test NOT PASSED this run. |

**Strict HTTP rule:** Browser-rendered JSON with application/json is evidence of retrieval, but the inspection interface did not expose numeric HTTP status. Do not mark the three inspected APIs as passing the numeric HTTP 2xx gate until a runtime records response.status and validates payloads.

## Terms and implementation constraints confirmed from current official documentation

- **Himalayas:** current official docs dated 2026-12-30 permit display on the operator's own site/app without prior approval; use applicationLink unchanged; visible source credit/link required; no syndication to third-party boards/aggregators or JobPosting structured data; remove expired jobs. Browse max 20/page; cursor pagination; unauthenticated limits lower. https://himalayas.app/api
- **Jobicy:** public API requires no key and returns Jobicy listing URL; direct ATS links require optional paid API key and wallet charges. Feed window 7 days; cursor pagination; obey Retry-After on 429 and cache. https://jobicy.com/jobs-rss-feed
- **Remote OK:** API notice requires followed link back to the exact Remote OK URL and source attribution; no logo without written permission. https://remoteok.com/api
- **Arbeitnow:** endpoint returns canonical listing URLs and current content. Treat commercial reuse terms as unresolved until explicit provider terms or permission are documented; preserve attribution and canonical listing links. https://www.arbeitnow.com/api-job-board-api
- **U.S. DOL:** public third-party extraction/indexing permission is stated on the feeds page; daily update, prior 20 days. Payload validation still required. https://seasonaljobs.dol.gov/feeds
- **Canada Job Bank:** XML feed is approval-based; requirements include active Canadian Business Number, established Canadian-facing job board, free no-account access for job seekers, and direct Job Bank links. https://www.jobbank.gc.ca/network

## Code review and safety findings

- GitHub code includes `await Promise.all(requests)` in stored RPC page fan-out. One rejected RPC promise can reject the whole stored-job fetch. Replace with per-request settled handling only after regression tests.
- Final aggregator deduplicates by normalized title + company + country/location, not stable source job ID or canonical URL first. Safer key priority: source+source_job_id, canonical apply/listing URL, then conservative title/company/location fallback.
- Jobicy adapter still calls legacy `/api/v2/remote-jobs` while current docs recommend `/api/jobs`. Public `url` points to Jobicy, not necessarily original ATS. Do not reinterpret it as employer apply URL.
- Production metadata reports `verify_jwt=false` while the entrypoint creates a service-role client. Review caller authorization, abuse/rate limiting and privileged RPC exposure before auth changes or new sources.
- Do not infer direct live invocation from registry rows or stored job counts; trace separate ingestion/sync functions independently.

## Classification for this audit

- **Documented API/Feed, technical test incomplete:** Himalayas, Jobicy, Remote OK, U.S. DOL SeasonalJobs, Sweden JobStream. Arbeitnow has a public JSON endpoint and listing links, but commercial reuse terms need clarification.
- **Official application links only / employer-specific:** Marriott, Hilton, Accor and individual employer career pages unless employer-specific feed and reuse terms are established.
- **Approval/credentials required:** Canada Job Bank XML partner feed; USAJOBS API credentials; JSearch/OpenWeb Ninja credentials; commercial APIs/affiliate feeds such as Adzuna, TheirStack, WhatJobs and ZipRecruiter; France Travail access where required; employer ATS bulk use without a documented reuse grant.
- **Unavailable / not validated:** endpoints that could not be retrieved or whose response contained no current usable jobs. A transient inspection failure alone does not prove permanent blocking.

## Required next steps / blockers

1. Run an authorized minimal HTTP client test recording numeric status, content-type, response size, schema, job count, canonical application URL and timestamp.
2. Test DOL ZIP payloads and Sweden JobStream through an approved runtime; process withdrawals/tombstones and preserve durable cursors before ingestion.
3. Review all 67 discovery rows and 31 approval-required rows individually, including official URL, terms, geography, integration, approval evidence and live test state.
4. Add regression tests for partial RPC failures, stable-ID/URL dedupe, freshness, country restrictions, languages, remote eligibility and application-link safety before code changes.
5. Obtain valid JWT/API credentials and written partner approvals where required. No such credentials were used or exposed in this audit.

**Change log 2026-12-30:** documentation-only update. No database writes, source enablement, job mutation, user/account change, quota/subscription change, function deployment or auth-setting change.


## Complete current source register — read-only Supabase snapshot, 2026-12-30

All 110 registry rows are listed below with country, administrative state, enabled flag, integration method, official URL, recorded terms URL, active job count and last sync. A missing terms URL is a registry documentation gap, not evidence that terms do not exist. Active-job counts use exact case-insensitive source-name joins; zero can also mean the jobs table uses a different display name. The test column distinguishes live observations from untested records. No source was promoted based on a browser inspection.

| Source | Country | Registry | Enabled | Integration | Official URL | Terms URL | Active jobs | Last sync | Test status |
|---|---|---|---:|---|---|---|---:|---|---|
| Abu Dhabi Government Jobs | AE | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.tamm.abudhabi/) | not recorded | 0 | — | Not tested in this run |
| Accor Careers | — | approval_required | no | Official Accor careers platform; connector discovery required | [official](https://careers.accor.com/global/en/jobs) | not recorded | 25 | — | Not tested in this run |
| Adzuna API | — | approval_required | no | Search API; commercial/ongoing use beyond 14-day evaluation requires written licence. Displayed ads require prescribed J | [official](https://developer.adzuna.com/) | [terms](https://developer.adzuna.com/docs/terms_of_service) | 0 | — | Not tested in this run |
| Arbeitnow | — | connected | yes | official public API | — | [terms](https://www.arbeitnow.com/) | 1195 | — | JSON inspected; HTTP numeric status unavailable; reuse terms unresolved |
| Ashby - Constructor | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/constructor) | not recorded | 0 | — | Not tested in this run |
| Ashby - Deepgram | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/deepgram) | not recorded | 3 | — | Not tested in this run |
| Ashby - Goodie AI | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/goodie-ai) | not recorded | 1 | — | Not tested in this run |
| Ashby - Hire Hangar | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/hirehangar) | not recorded | 0 | — | Not tested in this run |
| Ashby - Hostinger | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/hostinger) | not recorded | 0 | — | Not tested in this run |
| Ashby - Linear | — | approval_required | no | Official Ashby public job-posting API; employer board slug Linear identified from live employer-hosted job postings; API | [official](https://jobs.ashbyhq.com/Linear) | [terms](https://linear.app/legal/terms) | 0 | — | Not tested in this run |
| Ashby - n8n | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/n8n) | not recorded | 0 | — | Not tested in this run |
| Ashby - Perchwell | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/Perchwell) | not recorded | 0 | — | Not tested in this run |
| Ashby - Reflow | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/reflow) | not recorded | 0 | — | Not tested in this run |
| Ashby - Take In | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/takein) | not recorded | 0 | — | Not tested in this run |
| Ashby - Vetcove | — | approval_required | no | Ashby documented public job-posting API; employer board slug verified from current public job listing; API test and reus | [official](https://jobs.ashbyhq.com/Vetcove) | not recorded | 2 | — | Not tested in this run |
| Ashby Public Job Posting API (Employer Boards) | — | discovery | no | Official employer-specific public JSON posting endpoint; each employer board slug must be individually identified and ve | [official](https://developers.ashbyhq.com/docs/public-job-posting-api) | [terms](https://developers.ashbyhq.com/docs/public-job-posting-api) | 0 | — | Not tested in this run |
| Australia APS Jobs | AU | discovery | no | Federal public service roles | [official](https://www.apsjobs.gov.au/s/) | not recorded | 0 | — | Not tested in this run |
| Austria AMS Jobroom | AT | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://jobs.ams.at/) | not recorded | 0 | — | Not tested in this run |
| Belgium Actiris | BE | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.actiris.brussels/) | not recorded | 0 | — | Not tested in this run |
| Belgium Le Forem | BE | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.leforem.be/) | not recorded | 0 | — | Not tested in this run |
| Belgium VDAB | BE | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.vdab.be/vindeenjob/vacatures) | [terms](https://extranet.vdab.be/api-center-excellence-coe/vacatures-ophalen-met-de-vacatures-api) | 0 | — | Not tested in this run |
| Brazil SINE - Emprega Brasil | BR | discovery | no | Official government employment portal; connector implementation and data reuse terms review required. | [official](https://servicos.mte.gov.br/) | not recorded | 0 | — | Not tested in this run |
| Bulgaria Employment Agency | BG | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.az.government.bg/) | not recorded | 0 | — | Not tested in this run |
| Canada Job Bank | CA | approval_required | no | Public job search portal | [official](https://www.jobbank.gc.ca/jobsearch/) | not recorded | 0 | — | Not tested in this run |
| Careerjet Job Data API | — | approval_required | no | Paid commercial Job Data API supports high-volume structured listings and storage; free Job Search API is restricted to  | [official](https://www.careerjet.com/recruiter/jobs-data-api) | [terms](https://www.careerjet.com/partners/api/terms-and-conditions) | 0 | — | Not tested in this run |
| Chile Bolsa Nacional de Empleo | CL | discovery | no | Official government employment portal; connector implementation and data reuse terms review required. | [official](https://www.bne.cl/) | not recorded | 0 | — | Not tested in this run |
| Chile Empleos Públicos | CL | discovery | no | Official government employment portal; connector implementation and data reuse terms review required. | [official](https://www.empleospublicos.cl/) | not recorded | 0 | — | Not tested in this run |
| Colombia Servicio Público de Empleo | CO | discovery | no | Official public employment service portal; confirm machine-readable access and reuse permissions before ingestion. | [official](https://www.serviciodeempleo.gov.co/) | not recorded | 0 | — | Not tested in this run |
| Croatia HZZ Burza rada | HR | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://burzarada.hzz.hr/) | not recorded | 0 | — | Not tested in this run |
| Czechia Labour Office | CZ | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.uradprace.cz/) | not recorded | 0 | — | Not tested in this run |
| Czechia MPSV Open Vacancies | — | discovery | no | Official daily JSON/JSON-LD open-data export from the Czech Ministry of Labour and Social Affairs / Labour Office. Curre | [official](https://data.mpsv.cz/od/soubory/volna-mista/volna-mista.json) | [terms](https://data.mpsv.cz/od/soubory/volna-mista/volna-mista-metadata.jsonld) | 0 | — | Not tested in this run |
| Denmark Jobnet | DK | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://job.jobnet.dk/) | not recorded | 0 | — | Not tested in this run |
| Denmark Jobnet JobannonceService | — | approval_required | no | Official STAR Jobnet JobannonceService is event-driven and supports near-real-time import/export synchronization of job  | [official](https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice) | [terms](https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice) | 0 | — | Not tested in this run |
| Dubai Careers | AE | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.dubaicareers.ae/) | not recorded | 0 | — | Not tested in this run |
| Egypt Government Jobs Portal - CAOA | EG | discovery | no | Official government portal; public feed/API discovery required | [official](https://jobs.caoa.gov.eg/Index.aspx) | not recorded | 0 | — | Not tested in this run |
| Egypt Ministry of Labour - Egyptian Work Platform | EG | discovery | no | Official government portal; public feed/API discovery required | [official](https://egywork.labour.gov.eg/) | not recorded | 0 | — | Not tested in this run |
| Estonia Töötukassa | EE | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.tootukassa.ee/en) | not recorded | 0 | — | Not tested in this run |
| EURES - European Job Mobility Portal | — | approval_required | no | — | [official](https://eures.europa.eu/) | not recorded | 0 | — | Not tested in this run |
| Fantastic.jobs API | — | approval_required | no | Fantastic.jobs API; paid subscription required for ongoing use | [official](https://fantastic.jobs/api) | [terms](https://developer.fantastic.jobs/terms) | 0 | — | Not tested in this run |
| Findwork API | — | discovery | no | Developer API; key and current service availability to be verified. | [official](https://findwork.dev/developers/) | [terms](https://findwork.dev/developers/) | 0 | — | Not tested in this run |
| Finland Job Market Finland | FI | approval_required | no | Official Job Market Finland REST retrieval API; requires KEHA Centre activation, eligibility review, credentials and acc | [official](https://tyomarkkinatori.fi/en) | [terms](https://tyomarkkinatori.fi/en/instructions-and-support/interfaces/interfaces-for-job-postings/terms-of-use-for-job-market-finlands-job-posting-apis) | 0 | — | Not tested in this run |
| France Travail | FR | approval_required | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.francetravail.fr/) | not recorded | 0 | — | Not tested in this run |
| Freehire Commercial Jobs API | — | discovery | no | Paid API plan: GET /api/v1/jobs/search with keyword, country, category, seniority, skill, work mode and other filters; u | [official](https://freehire.me/api/v1/jobs/search) | [terms](https://freehire.me/jobs-api) | 0 | — | Not tested in this run |
| Germany Bundesagentur für Arbeit Jobsuche | DE | discovery | no | Official government job search service; API terms and access review required | [official](https://www.arbeitsagentur.de/jobsuche/) | not recorded | 0 | — | Not tested in this run |
| Germany Karriere.NRW Open Data | — | active | yes | Official Open.NRW CKAN dataset with JSON search API. Data licence Germany attribution 2.0 permits commercial copying, pr | [official](https://api.karriere.nrw/v1.0/opennrw/suche) | [terms](https://www.govdata.de/dl-de/by-2-0) | 9 | — | Not tested in this run |
| Greece DYPA | GR | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.dypa.gov.gr/) | not recorded | 0 | — | Not tested in this run |
| Greenhouse - Stripe | — | approval_required | no | Public Greenhouse Job Board API | [official](https://stripe.com/jobs) | [terms](https://developers.greenhouse.io/job-board.html) | 7 | — | Not tested in this run |
| Hilton Careers | — | approval_required | no | Oracle Recruiting Cloud Candidate Experience public jobs endpoint | [official](https://efet.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1009/jobs) | not recorded | 29 | — | Not tested in this run |
| Himalayas | — | connected | yes | Public remote-jobs JSON API; search by keyword and country; apply through the unchanged Himalayas applicationLink; show  | [official](https://himalayas.app/) | [terms](https://himalayas.app/terms) | 375 | — | JSON inspected; HTTP numeric status unavailable |
| Iceland Directorate of Labour | IS | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://island.is/en/o/directorate-of-labour) | not recorded | 0 | — | Not tested in this run |
| India National Career Service | IN | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.ncs.gov.in/) | not recorded | 0 | — | Not tested in this run |
| Indonesia Karirhub SIAPkerja | ID | discovery | no | Official public employment service portal; confirm machine-readable access and reuse permissions before ingestion. | [official](https://karirhub.kemnaker.go.id/) | not recorded | 0 | — | Not tested in this run |
| Ireland JobsIreland | IE | discovery | no | All-sector employer vacancies; some candidate features require MyGovID | [official](https://jobsireland.ie/en-US/home) | not recorded | 0 | — | Not tested in this run |
| Italy Cliclavoro | IT | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.cliclavoro.gov.it/) | not recorded | 0 | — | Not tested in this run |
| Japan Hello Work Internet Service | JP | approval_required | no | Official Hello Work job-information external provision API (XML); access restricted to approved employment-information s | [official](https://www.hellowork.mhlw.go.jp/) | not recorded | 0 | — | Not tested in this run |
| Jobiba Public Jobs API | — | discovery | no | Public JSON/XML feed and API without key, but every returned job links to Jobiba; employer apply URL is not provided in  | [official](https://jobiba.com/marketplace/public-jobs-api) | [terms](https://jobiba.com/job-feeds) | 0 | — | Not tested in this run |
| Jobicy | — | connected | yes | official public API | — | [terms](https://jobicy.com/terms) | 320 | — | Endpoint inaccessible; docs reviewed |
| Jooble API | — | approval_required | no | Regional REST API; one key per country; free tier currently 100 requests/day/key. Publisher partnership application only | [official](https://jooble.org/api/about) | [terms](https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation) | 0 | — | Not tested in this run |
| JSearch - OpenWeb Ninja | — | active | yes | OpenWeb Ninja direct JSearch REST API; GET https://api.openwebninja.com/jsearch/search-v2; x-api-key header; only explic | [official](https://www.openwebninja.com/api/jsearch) | [terms](https://www.openwebninja.com/terms) | 0 | — | Not tested in this run |
| Latvia State Employment Agency | LV | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.nva.gov.lv/en) | not recorded | 0 | — | Not tested in this run |
| Lets Employ SourceTracker oJobPub | — | discovery | no | Official SourceTracker daily export of validated employer-hosted oJobPub JSON feeds. CC0 applies to the oJobPub schema,  | [official](https://sources.letsemploy.org/exports/download-latest) | [terms](https://docs.letsemploy.org/consuming/) | 0 | — | Not tested in this run |
| Lever - Spotify | — | connected | yes | Official public Lever postings feed for Spotify. Read-only published jobs; canonical hostedUrl retained; Apply URL is no | [official](https://jobs.lever.co/spotify) | [terms](https://github.com/lever/postings-api) | 25 | — | Not tested in this run |
| Lever Public Postings API | — | discovery | no | Official Lever public postings REST API: GET /v0/postings/{SITE}?skip={n}&limit={n}; JSON mode; company-specific boards  | [official](https://github.com/Lever/postings-api) | [terms](https://github.com/Lever/postings-api) | 0 | — | Not tested in this run |
| Lithuania Užimtumo tarnyba | LT | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://uzt.lt/en/) | not recorded | 0 | — | Not tested in this run |
| Luxembourg ADEM | LU | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://adem.public.lu/en.html) | not recorded | 0 | — | Not tested in this run |
| Malaysia MYFutureJobs | MY | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.myfuturejobs.gov.my/) | not recorded | 0 | — | Not tested in this run |
| Marriott Careers | — | approval_required | no | Oracle Recruiting Cloud Candidate Experience public jobs endpoint | [official](https://ejwl.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX/jobs) | not recorded | 54 | — | Not tested in this run |
| Mexico Servicio Nacional de Empleo - Portal del Empleo | MX | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.empleo.gob.mx/) | not recorded | 0 | — | Not tested in this run |
| Netherlands Werk.nl | NL | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.werk.nl/) | not recorded | 0 | — | Not tested in this run |
| New Zealand Government Jobs | NZ | discovery | no | Public Service vacancies; applications may redirect to agency sites | [official](https://jobs.govt.nz/portal/) | not recorded | 0 | — | Not tested in this run |
| New Zealand Work and Income Jobs | NZ | discovery | no | Search/apply service may require MyMSD login | [official](https://www.workandincome.govt.nz/work/find-jobs/) | not recorded | 0 | — | Not tested in this run |
| NHS Jobs (England & Wales) | — | discovery | no | Official NHS Jobs Self-Serve XML/RSS feed; feed scope is employer-specific, not a verified universal vacancy API | [official](https://www.jobs.nhs.uk/) | [terms](https://www.nhsbsa.nhs.uk/about-nhs-jobs/nhs-jobs-integration-and-benefits) | 0 | — | Not tested in this run |
| Norway Arbeidsplassen NAV | NO | approval_required | no | Official NAV Job Vacancy Feed API v1; active-status filtering; bounded incremental-feed page reads; original application | [official](https://arbeidsplassen.nav.no/) | [terms](https://arbeidsplassen.nav.no/vilkar-api) | 0 | — | Not tested in this run |
| Pakistan Overseas Employment Corporation | PK | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://jobs.oec.gov.pk/) | not recorded | 0 | — | Not tested in this run |
| Peru Empleos Perú | PE | discovery | no | Official government/public employment portal; validate current feed/API and data reuse permissions before ingestion. | [official](https://www.empleosperu.gob.pe/) | not recorded | 0 | — | Not tested in this run |
| Philippines PhilJobNet | PH | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://philjobnet.gov.ph/) | not recorded | 0 | — | Not tested in this run |
| Poland ePraca | PL | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://oferty.praca.gov.pl/) | not recorded | 0 | — | Not tested in this run |
| Portugal IEFP Online | PT | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://iefponline.iefp.pt/) | not recorded | 0 | — | Not tested in this run |
| Reed API | — | approval_required | no | Developer API for UK job search; API key required. | [official](https://www.reed.co.uk/developers) | [terms](https://www.reed.co.uk/developers) | 0 | — | Not tested in this run |
| Remote OK | — | connected | yes | Official public JSON feed; attribute Remote OK and link to original listing; ignore listings older than 60 days | — | [terms](https://remoteok.com/faq) | 40 | — | JSON inspected; HTTP numeric status unavailable |
| Romania ANOFM | RO | discovery | no | Official government/public employment portal; validate current feed/API and data reuse permissions before ingestion. | [official](https://www.anofm.ro/) | not recorded | 0 | — | Not tested in this run |
| Rwanda Civil Service Recruitment Portal | RW | discovery | no | Official government employment portal; connector implementation and data reuse terms review required. | [official](https://recruitment.mifotra.gov.rw/) | not recorded | 0 | — | Not tested in this run |
| Saudi Arabia Jadarat | SA | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://jadarat.sa/) | not recorded | 0 | — | Not tested in this run |
| Singapore MyCareersFuture | SG | discovery | no | Official Singapore government career portal; no documented public job-search API/feed or third-party redistribution perm | [official](https://www.mycareersfuture.gov.sg/) | not recorded | 0 | — | Not tested in this run |
| Slovakia Employment Services | SK | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.sluzbyzamestnanosti.gov.sk/) | not recorded | 0 | — | Not tested in this run |
| Slovenia Employment Service | SI | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.ess.gov.si/en/) | not recorded | 0 | — | Not tested in this run |
| South Africa Department of Employment and Labour Vacancies | ZA | discovery | no | Official government employment portal; connector implementation and data reuse terms review required. | [official](https://www.labour.gov.za/Vacancies/Pages/Vacancies-List.aspx) | not recorded | 0 | — | Not tested in this run |
| South Africa DPSA Vacancy Circular | ZA | discovery | no | National and provincial public service vacancies | [official](https://www.dpsa.gov.za/newsroom/psvc/) | not recorded | 0 | — | Not tested in this run |
| South Korea Work24 | KR | discovery | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://www.work24.go.kr/) | not recorded | 0 | — | Not tested in this run |
| Spain ECYL Open Vacancies | — | active | yes | Official regional open-data API (Opendatasoft Explore API 2.1) for ECYL job vacancies. Machine-readable JSON and CSV/XML | [official](https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/ofertas-de-empleo/records) | [terms](https://creativecommons.org/licenses/by/4.0/deed.es) | 4 | — | Not tested in this run |
| Spain Empléate | ES | approval_required | no | Official national/regional public employment service portal; connector implementation and data reuse terms review requir | [official](https://empleate.gob.es/empleo/) | not recorded | 0 | — | Not tested in this run |
| Spain Feina Activa SOC | — | discovery | no | Official XML feed of job offers published on the Catalonia Feina Activa portal, supplied by Servei Públic d’Ocupació de  | [official](https://feinaactiva.gencat.cat/api/offers/offers-xml) | [terms](https://administraciodigital.gencat.cat/ca/dades/dades-obertes/informacio-practica/llicencies/) | 0 | — | Not tested in this run |
| Sweden JobAd Links | SE | active | yes | Public CC0 API; source attribution and original listing link | [official](https://links.api.jobtechdev.se/) | [terms](https://data.arbetsformedlingen.se/dataservice/jobad-links/) | 116 | — | Not tested in this run |
| Sweden Platsbanken | SE | active | yes | Official JobSearch API for keyword search; JobStream v2 snapshot/stream reserved for bulk and incremental synchronizatio | [official](https://arbetsformedlingen.se/platsbanken/) | not recorded | 77 | 2026-12-03 13:54:35.052475+00 | JobStream snapshot inaccessible |
| Switzerland Federal Jobs Portal | CH | discovery | no | Official government/public employment portal; validate current feed/API and data reuse permissions before ingestion. | [official](https://www.jobs.admin.ch/) | not recorded | 0 | — | Not tested in this run |
| The Muse API | — | discovery | no | Developer API for jobs and company profiles; confirm current availability, key requirements and terms. | [official](https://www.themuse.com/developers/api/v2) | [terms](https://www.themuse.com/developers/api/v2) | 0 | — | Not tested in this run |
| TheirStack API | — | approval_required | no | Commercial job-posting/company intelligence API; account/API key and paid credits likely required. | [official](https://theirstack.com/) | [terms](https://theirstack.com/en/pricing) | 0 | — | Not tested in this run |
| Türkiye İŞKUR | TR | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.iskur.gov.tr/) | not recorded | 0 | — | Not tested in this run |
| UAE Federal Government Jobs - iRecruitment | AE | discovery | no | Official government/public employment portal; connector implementation and data reuse terms review required. | [official](https://www.fahr.gov.ae/) | not recorded | 0 | — | Not tested in this run |
| UK Civil Service Jobs | — | discovery | no | Official portal; no public API verified | [official](https://www.civilservicejobs.service.gov.uk/) | [terms](https://www.gov.uk/government/publications/open-standards-for-government/publishing-vacancies-online-standards-profile--2) | 0 | — | Not tested in this run |
| UK DfE Teaching Vacancies | — | discovery | no | Official public API; endpoint verification pending | [official](https://teaching-vacancies.service.gov.uk/) | [terms](https://teaching-vacancies.service.gov.uk/pages/terms-and-conditions) | 0 | — | Not tested in this run |
| UK Find a Job | GB | discovery | no | Official GOV.UK job search service; API/feed access review required | [official](https://www.gov.uk/find-a-job) | not recorded | 0 | — | Not tested in this run |
| United States USAJOBS | US | active | yes | Federal government vacancies only | [official](https://www.usajobs.gov/) | not recorded | 0 | 2026-12-03 13:37:25.547401+00 | Not tested in this run |
| US DOL SeasonalJobs Feeds | — | discovery | no | Official JSON feeds: 790/790A H-2A job orders, 9142A H-2A applications, 9142B H-2B applications. Daily updates; data lim | [official](https://seasonaljobs.dol.gov/feeds) | [terms](https://seasonaljobs.dol.gov/feeds) | 0 | — | Landing page reviewed; ZIP payload inaccessible |
| Vietnam National Employment Exchange | VN | discovery | no | Official government/public employment portal; validate current feed/API and data reuse permissions before ingestion. | [official](https://vieclam.gov.vn/) | not recorded | 0 | — | Not tested in this run |
| WhatJobs Publisher/Affiliate | — | approval_required | no | Publisher/affiliate partnership route; API/feed access and revenue model require approval. | [official](https://www.whatjobs.com/affiliates) | [terms](https://www.whatjobs.com/affiliates) | 0 | — | Not tested in this run |
| Workcamino Data Sources | — | discovery | no | Research candidate only: inspect documented data sources and any public API/feed; no automated ingestion until endpoint  | [official](https://workcamino.com/en/data) | [terms](https://workcamino.com/en/data) | 0 | — | Not tested in this run |
| Workforce Australia | AU | discovery | no | Official government job search service; API/feed access review required | [official](https://www.workforceaustralia.gov.au/individuals/jobs/search) | not recorded | 0 | — | Not tested in this run |
| YubHub | — | connected | yes | Public read-only search API; use employer application URL; show source attribution as Data by YubHub (https://yubhub.co) | — | [terms](https://yubhub.co/api/) | 78 | — | Not tested in this run |
| ZipRecruiter Publisher | — | approval_required | no | Publisher partnership route; API/feeds require approval and credentials. | [official](https://www.ziprecruiter.com/publishers) | [terms](https://www.ziprecruiter.com/publishers) | 0 | — | Not tested in this run |


---

# Fresh verification — 2026-12-31 15:44 Africa/Cairo

## GitHub / Supabase production comparison
- Project `wnmyermxwujdgfqmlngx`: `ACTIVE_HEALTHY`.
- Edge Function `smooth-endpoint`: version **158**, ACTIVE, `verify_jwt=false`.
- Deployed entrypoint and GitHub default-branch `supabase/functions/smooth-endpoint/index.ts` were both retrieved in full.
- GitHub file: 55,726 characters, blob SHA `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Deployed file: 55,726 characters; exact string comparison: **MATCH**.
- Deployed SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No code deployment or database mutation was performed.

## Correct live registry schema and snapshot
The live `public.job_sources` columns were read from `information_schema.columns`. Correct fields include `name`, `source_type`, `terms_url`, `integration_method`, `is_enabled`, `source_url`, `country_code`, `source_category`, `sync_status`, `last_sync_at`, `last_sync_count`, `source_class`, `source_identity_status`, `source_review_note`, `source_reviewed_at`. Earlier attempts using `status` or ordering by `source_name` on this table were invalid; they are not successful reads.

Fresh grouped query: **110 records**:
- active: 6 (5 official-government-portal + 1 third-party-aggregator), all enabled.
- connected: 6 public-job-API, all enabled.
- approval_required: 31 (11 employer-career-site, 1 public-job-API, 1 third-party-aggregator, 18 unknown), all disabled.
- discovery: 67 (1 third-party-aggregator, 66 unknown), all disabled.
- 12 enabled; 6 connected; 31 approval_required; 67 discovery.
- Missing metadata: 4 without source_url, 72 without terms_url, 48 without country_code, 108 without last_sync_at. These are registry gaps, not proof of legal prohibition.

## Fresh active job/link status by source
Fresh query grouped active `public.jobs` by `source_name` (17 source names):

| Source | Active | Reachable | Not found | Missing country |
|---|---:|---:|---:|---:|
| Arbeitnow | 1,195 | 889 | 304 | 160 |
| Himalayas | 375 | 249 | 0 | 161 |
| Jobicy | 320 | 221 | 99 | 115 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 |
| YubHub | 78 | 61 | 2 | 30 |
| Sweden Platsbanken | 77 | 57 | 10 | 0 |
| USAJOBS | 63 | 63 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 2 |
| Remote OK | 40 | 40 | 0 | 6 |
| Hilton Careers | 29 | 29 | 0 | 1 |
| Lever - Spotify | 25 | 21 | 3 | 1 |
| Accor Careers | 25 | 16 | 9 | 25 |
| Germany Karriere.NRW Open Data | 9 | 3 | 2 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 |

These are stored status values, not a fresh HTTP probe of every apply URL. Null/unchecked does not mean reachable. Prioritize revalidation of 304 Arbeitnow and 99 Jobicy rows marked not_found, plus Accor (9) and Platsbanken (10).

## Direct public endpoint checks on 2026-12-31

### Himalayas
- Opened `https://himalayas.app/jobs/api?limit=20`; web retrieval returned application/json, a non-empty `jobs` array with 20 records and `nextCursor`; provider-reported `totalCount=122313` (not independently traversed).
- Inspected `title`, `companyName`, `locationRestrictions`, `pubDate`, `expiryDate`, `applicationLink`, `guid`.
- Sampled listings included MDY restricted to Peru and TryHackMe restricted to the UK; remote is not synonymous with worldwide.
- Terms allow display on own site, require unchanged `applicationLink` and visible Himalayas attribution/link, prohibit onward distribution to third-party job boards/aggregators and JobPosting structured data, and require removal after expiry.
- Numeric HTTP status was not exposed by this retrieval tool; JSON/schema/content verified, strict HTTP 2xx certification remains pending.
- Official docs: https://himalayas.app/api

### Arbeitnow
- Opened `https://www.arbeitnow.com/api/job-board-api`; application/json and non-empty `data` array observed.
- Fields include `slug`, `company_name`, `title`, `description`, `location`, `created_at`, `remote`, and canonical `url` on arbeitnow.com.
- Current sample included Berlin vacancies with German-language descriptions. Preserve original language and canonical listing URL.
- Confirm commercial reuse scope/attribution with provider before treating as unrestricted syndication.
- Numeric HTTP status not exposed; strict HTTP 2xx certification pending.

### Remote OK
- Opened `https://remoteok.com/api`; application/json, non-empty array, legal notice and job records observed.
- Fields include `id`, `date`, `company`, `position`, `description`, `url`, `apply_url`.
- Current example: Zscaler Sales Engineering Director - Emerging Markets, described as remote based in Dubai, UAE; not worldwide.
- API notice requires followed link-back and visible source credit; no logo without written permission.
- Numeric HTTP status not exposed; strict HTTP 2xx certification pending.

### Jobicy
- Official docs and maintained repo reviewed: https://jobicy.com/jobs-rss-feed and https://github.com/Jobicy/remote-jobs-api.
- New integrations should use `GET https://jobicy.com/api/jobs`; legacy `/api/v2/remote-jobs` remains documented for compatibility.
- Public endpoint needs no key, uses cursor pagination, returns Jobicy listing URLs, and covers listings from the last seven days. Public fair-use requires attribution and preservation of canonical Jobicy URL; sync no more than hourly.
- Original employer ATS URLs are part of optional paid Commercial API and may cost USD 0.01 per job on first retrieval per API key.
- Direct endpoint open attempt was inaccessible in this run. No HTTP success, payload, job count or original employer apply link verified; do not mark passed.

## v158 code-path review
- Direct adapters: Remotive, Arbeitnow, Jobicy, USAJOBS conditionally; JSearch conditionally; stored jobs through `search_jobs_unified`.
- Top-level external source fan-out uses `Promise.allSettled`.
- Important correction: `fetchStoredJobs` itself uses `Promise.all(requests)` for RPC pages/aliases and throws if any page errors. One failed stored RPC page can discard the entire stored result; the other external sources can still return. Thus stored-page failure isolation is not complete.
- `deduplicateJobs` uses normalized title + company + country/location only; it does not prioritize provider IDs or canonical apply URLs. Similar distinct vacancies can collide and wording variations can leave cross-source duplicates.
- Per-instance external concurrency cap 4, response limit 8 MiB, fetch timeout 10 seconds. Concurrency cap is per instance, not globally distributed.
- Jobicy adapter still calls legacy `/api/v2/remote-jobs`; do not change until schema and cursor compatibility are tested with numeric HTTP status and complete bodies.
- No Deno regression test or authenticated end-to-end JWT test was available. No code or deployment changes made.

## Classification
- **Documented API/Feed, with provider-specific restrictions:** Himalayas, Remote OK, Jobicy, Arbeitnow, Sweden JobStream/JobAd Links, DOL SeasonalJobs and documented open-data feeds. Documentation alone is not live test success.
- **Official application links only:** Marriott, Hilton, Accor and employer-specific boards where no general republication permission was established.
- **Approval/credentials required:** Canada Job Bank, Adzuna beyond evaluation, USAJOBS API credentials, JSearch/OpenWeb Ninja, France Travail, Germany BA HR-BA XML, WhatJobs, ZipRecruiter, Careerjet Data API, TheirStack.
- **Unavailable/not validated:** endpoints inaccessible in this run or lacking payload, terms or original apply-link validation. Do not label inaccessible as prohibited absent an explicit provider denial.

## Remaining acceptance gates
1. Use an approved HTTP runtime to record numeric status, content type, response size, schema, non-empty job count and original apply-link host.
2. Retry Jobicy from an approved backend runtime without increasing polling frequency.
3. Validate DOL ZIP and JobStream payloads, including removals/tombstones.
4. Revalidate stored apply URLs in bounded batches; never treat unchecked links as reachable.
5. Add regression tests for RPC-page failure isolation and identity-based deduplication.
6. Obtain provider credentials/approvals and a valid JWT for authenticated end-to-end testing.

**Change log 2026-12-31:** documentation-only update. No source flags, job rows, users, quotas, subscriptions, production code or deployment changed.


---

# Current audit update — 2027-01-01 15:52 Africa/Cairo

## Fresh repository and production verification

- Supabase project: `wnmyermxwujdgfqmlngx`.
- Edge Function `smooth-endpoint`: **version 158, ACTIVE**.
- `verify_jwt=false`.
- Deployed `index.ts`: **55,726 characters**.
- GitHub default-branch `supabase/functions/smooth-endpoint/index.ts`: **55,726 characters**.
- Exact string comparison of the complete deployed file and GitHub file: **MATCH**.
- GitHub blob SHA: `84020097922c0276c699d8409c9008aea17224e1`.
- Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No production code, deployment setting, registry row, job row, account, quota or subscription was changed.

## Current source registry snapshot (read-only SQL)

The current schema uses `is_enabled`, not `enabled`. Querying the actual columns produced:

| sync_status | source_class | is_enabled | records |
|---|---|---:|---:|
| active | official_government_portal | true | 5 |
| active | third_party_aggregator | true | 1 |
| connected | public_job_api | true | 6 |
| approval_required | employer_career_site | false | 11 |
| approval_required | public_job_api | false | 1 |
| approval_required | third_party_aggregator | false | 1 |
| approval_required | unknown | false | 18 |
| discovery | third_party_aggregator | false | 1 |
| discovery | unknown | false | 66 |
| **Total** | | | **110** |

Thus 12 records are enabled (6 active + 6 connected), 31 require approval, and 67 remain discovery. These are administrative states, not live health or permission proof.

Important registry data-quality findings from the actual columns:
- Several enabled records have no country code or no terms URL.
- Some enabled records have no `last_sync_at`; therefore last-sync count/time cannot be treated as a fresh health check.
- The source registry has fields `name`, `source_type`, `source_url`, `terms_url`, `integration_method`, `country_code`, `source_category`, `source_class`, `sync_status`, `is_enabled`, `last_sync_count`, `last_sync_at`, `source_identity_status`, and `source_review_note`. Future audit queries must use these actual names.

## Current stored jobs snapshot (read-only SQL)

| status | rows | remote | missing country | missing source publication date | missing apply URL |
|---|---:|---:|---:|---:|---:|
| active | 2,334 | 827 | 462 | 1,184 | 0 |
| expired | 259 | 215 | 78 | 62 | 0 |

Every active row has a non-empty `apply_url` field, but this does not prove the link is reachable or employer-hosted. Link-check state for active rows by source:

| Source | Active rows | Reachable | Not found | Unknown/other |
|---|---:|---:|---:|---:|
| Arbeitnow | 1,171 | 847 | 322 | 2 |
| Himalayas | 375 | 245 | 0 | 130 |
| Jobicy | 255 | 146 | 109 | 0 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 |
| YubHub | 78 | 61 | 2 | 15 |
| Sweden Platsbanken | 77 | 57 | 10 | 10 |
| USAJOBS | 63 | 63 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 0 |
| Remote OK | 40 | 40 | 0 | 0 |
| Hilton Careers | 29 | 29 | 0 | 0 |
| Lever - Spotify | 25 | 21 | 3 | 1 |
| Accor Careers | 25 | 16 | 9 | 0 |
| Germany Karriere.NRW Open Data | 9 | 3 | 2 | 4 |
| Greenhouse - Stripe | 7 | 0 | 0 | 7 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 |
| Ashby - Goodie AI | 1 | 1 | 0 | 0 |

Do not delete or automatically expire rows based only on a `not_found` state; perform a bounded recheck and preserve evidence first. Unknown is not reachable.

## Fresh public endpoint checks — 2027-01-01

### Himalayas

Opened `https://himalayas.app/jobs/api?limit=20`. The response was rendered as `application/json` and contained a non-empty `jobs` array with 20 records, `totalCount`, `nextCursor`, job GUIDs, publication/expiry timestamps, location restrictions and `applicationLink`. Example records included a Sales Agent role restricted to the United States and an Art Producer role restricted to Portugal. This confirms the returned schema and original application links exist in the sample; it does not mean all remote jobs are worldwide.

Official terms reviewed on 2027-01-01: own-site display is allowed, use `applicationLink` unchanged, visibly credit/link Himalayas, remove expired jobs, and do not redistribute listings to third-party job boards/aggregators or through JobPosting structured data. No API key is required for basic access; documented keyed limits are 60 requests/minute and 10,000/day. The page renderer did not expose a numeric HTTP status code, so the strict numeric HTTP-2xx acceptance gate remains **not evidenced by this tool output**.

Official references:
- https://himalayas.app/api
- https://himalayas.app/docs/remote-jobs-api
- https://github.com/Himalayas-App/remote-jobs-api

### Arbeitnow

Opened `https://www.arbeitnow.com/api/job-board-api`. The response was rendered as `application/json` with a non-empty `data` array. Sample records included `slug`, `company_name`, `title`, `description`, `remote`, `url`, `tags`, `job_types`, `location`, and `created_at`. Canonical job URLs were under `www.arbeitnow.com/jobs/...`. Records included German-language vacancies, so source language must be retained and not silently labeled English. The rendered response did not expose a numeric HTTP status code; strict numeric HTTP-2xx evidence remains outstanding.

Official endpoint: https://www.arbeitnow.com/api/job-board-api

### Remote OK

Opened `https://remoteok.com/api`. The response was rendered as `application/json` with a non-empty array. Sample record included provider job ID, slug, ISO date, company, position, description and original `apply_url`/listing URL fields. The sample included a Samsara role explicitly restricted to US residents (with metro-area exclusions); Remote must not be normalized to worldwide eligibility.

The API response itself states its terms: provide a followed link to the Remote OK listing, name Remote OK as the source, and do not use its logo without written permission. The rendered response did not expose a numeric HTTP status code; strict numeric HTTP-2xx evidence remains outstanding.

Official endpoint: https://remoteok.com/api

### Jobicy

A fresh open attempt to `https://jobicy.com/api/jobs?count=10` failed in the inspection tool with an inaccessible-URL error. No HTTP status, JSON payload, job count or apply-link validation is claimed for this attempt. Official current documentation and the provider's API repository were reviewed: the canonical new endpoint is `/api/jobs`, cursor pagination is documented, and the public feed covers recent remote jobs. Preserve the canonical Jobicy listing URL and attribution for public API responses; the commercial API may provide direct ATS URLs when available. Do not change the deployed legacy adapter until a real backend test validates response fields, pagination and apply-link semantics.

References:
- https://jobicy.com/jobs-rss-feed
- https://github.com/Jobicy/remote-jobs-api

### HTTP evidence boundary

The public endpoint inspection tool exposed response content and content type for Himalayas, Arbeitnow and Remote OK, but did not expose the numeric HTTP status. They are therefore recorded as **payload/schema sample observed; numeric 2xx not independently evidenced**, not fully accepted under the project's strict HTTP gate. Jobicy was inaccessible in this attempt. No source was enabled or added.

## Code-path review

- The complete deployed v158 function and complete GitHub file were fetched and compared byte-for-byte: MATCH.
- The source still contains `Promise.allSettled` for external source fan-out.
- The stored-job path still contains `Promise.all(requests)`; one failed RPC page can reject the combined stored result. External-source isolation does not fix this internal stored-page failure mode.
- The Jobicy adapter still references the legacy `/api/v2/remote-jobs` path.
- The deployed file has not been edited. No Deno regression run or authenticated end-to-end JWT search was performed in this audit.

## Updated classification

| Classification | Sources / interpretation |
|---|---|
| Documented API/Feed, provider-specific terms | Himalayas, Remote OK, Jobicy, Arbeitnow, Sweden JobStream/JobAd Links, US DOL SeasonalJobs, Germany Karriere.NRW Open.NRW, Spain ECYL Open Data. Documentation and/or observed payload do not waive the per-source HTTP, schema, link and terms gates. |
| Official application links only | Marriott Careers, Hilton Careers, Accor Careers, and employer-specific ATS boards where no general feed/republication grant is established. |
| Approval / credentials / partner agreement required | USAJOBS API credentials, JSearch/OpenWeb Ninja credentials, Canada Job Bank XML feed approval, France Travail access, Germany BA HR-BA XML partner/employer consent, and commercial providers such as Adzuna, Jooble, Reed, Careerjet, ZipRecruiter, WhatJobs and TheirStack where account/contract/API approval applies. |
| Unavailable / not validated | Jobicy live endpoint in this attempt; DOL ZIP payload and Sweden JobStream payload not verified here; undocumented or reverse-engineered interfaces. Do not call a source prohibited unless the provider explicitly prohibits it. |

## Outstanding completion gates

1. Obtain an approved HTTP test runtime that exposes numeric status, headers, bounded response size and timeout for each public endpoint.
2. Re-test Jobicy's current endpoint from that runtime and validate cursor pagination, job count and original apply-link semantics.
3. Validate DOL ZIP and Sweden JobStream payloads and removal/tombstone handling without exceeding published limits.
4. Recheck links in bounded batches; distinguish reachable, redirect, not-found, blocked and unknown, retaining final host and HTTP status.
5. Add Deno regression tests for RPC page isolation, canonical ID/apply URL deduplication, stale-job expiry, country restrictions, source language and remote eligibility.
6. Obtain required provider credentials/approvals and a valid JWT for authenticated end-to-end search.
7. Review public Edge Function exposure (`verify_jwt=false`) and privileged service-role/RPC result handling before any production code change.

**Change log 2027-01-01:** documentation-only update. No source registry rows, jobs, users, quotas, subscriptions, production code or deployment settings were changed.


---

# Current audit update — 2027-01-02 15:50 Africa/Cairo

## Fresh repository / production comparison

- Supabase project: `wnmyermxwujdgfqmlngx`.
- Edge Function `smooth-endpoint`: **version 158, ACTIVE**, `verify_jwt=false`.
- Complete deployed `index.ts`: 55,726 characters.
- Complete GitHub default-branch `supabase/functions/smooth-endpoint/index.ts`: 55,726 characters.
- Exact string comparison in this run: **MATCH**.
- GitHub blob SHA: `720cdcd786515f7a83b08329128eff78bb95ad8`.
- Supabase deployment SHA-256: `99dae8086e8383ab4e6cbaab201e6d8d16b99709066186942b1f882c55eae167`.
- No production code or deployment setting changed.

## Live registry snapshot (read-only)

Queried the current schema fields (not the obsolete `status` column). The registry still contains **110** records:

| sync_status | source_class | enabled | records |
|---|---|---:|---:|
| active | official_government_portal | yes | 5 |
| active | third_party_aggregator | yes | 1 |
| connected | public_job_api | yes | 6 |
| approval_required | employer_career_site | no | 11 |
| approval_required | public_job_api | no | 1 |
| approval_required | third_party_aggregator | no | 1 |
| approval_required | unknown | no | 18 |
| discovery | third_party_aggregator | no | 1 |
| discovery | unknown | no | 66 |
| **Total** | | | **110** |

This is 12 enabled records, 31 approval-required records and 67 discovery records. Administrative flags do not certify endpoint health or republication permission.

## Current jobs table snapshot (read-only)

| status | rows | remote | missing country | missing source publication date | missing apply URL |
|---|---:|---:|---:|---:|---:|
| active | 1,244 | 584 | 324 | 249 | 0 |
| expired | 1,349 | 458 | 216 | 997 | 0 |

These counts differ materially from the 2027-01-01 snapshot. Treat this query as the current point-in-time database state; do not reuse older totals. A non-empty apply_url is not proof of a currently reachable employer application page.

### Active rows by source and stored link-check state

| Source | Active | Reachable | Not found | Missing country | Missing source date |
|---|---:|---:|---:|---:|---:|
| Himalayas | 375 | 217 | 4 | 161 | 0 |
| Arbeitnow | 236 | 159 | 77 | 37 | 146 |
| Sweden JobAd Links | 116 | 116 | 0 | 0 | 0 |
| Jobicy | 100 | 50 | 50 | 61 | 0 |
| YubHub | 78 | 62 | 2 | 30 | 78 |
| Sweden Platsbanken | 77 | 57 | 10 | 0 | 0 |
| USAJOBS | 63 | 63 | 0 | 0 | 0 |
| Marriott Careers | 54 | 54 | 0 | 2 | 0 |
| Remote OK | 40 | 40 | 0 | 6 | 0 |
| Hilton Careers | 29 | 29 | 0 | 1 | 0 |
| Lever - Spotify | 25 | 21 | 3 | 1 | 0 |
| Accor Careers | 25 | 13 | 12 | 25 | 25 |
| Germany Karriere.NRW Open Data | 9 | 2 | 3 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 | 0 | 0 |
| Spain ECYL Open Vacancies | 4 | 4 | 0 | 0 | 0 |
| Ashby - Deepgram | 3 | 3 | 0 | 0 | 0 |
| Ashby - Vetcove | 2 | 2 | 0 | 0 | 0 |
| Ashby - Goodie AI | 1 | 1 | 0 | 0 | 0 |

These are stored link-check states, not fresh HTTP checks performed today. Unknown is not reachable. Do not delete/expire records solely from a stored not_found state; perform bounded rechecks and preserve evidence.

## Public endpoint checks — 2027-01-02

### Himalayas — sample payload observed

Opened `https://himalayas.app/jobs/api?limit=20`. The tool rendered an `application/json` body containing 20 jobs, `nextCursor`, `totalCount=123183`, and records with `title`, `companyName`, `locationRestrictions`, `timezoneRestrictions`, `pubDate`, `expiryDate`, `applicationLink`, and `guid`. The first sample was a US-restricted Enterprise Client Partner role; another sample had empty country restrictions and broad timezone eligibility. This reinforces that remote eligibility must be interpreted from each record's country/timezone restrictions, not a generic remote flag.

The official API page is current as of 2027-01-01. It explicitly permits own-site display without prior permission, requires the unchanged `applicationLink`, visible Himalayas source credit/link, expiry removal, and prohibits onward redistribution to other job boards/aggregators and JobPosting structured data. Cursor pagination is preferred; browse page maximum is 20; keyed limits are 60/minute and 10,000/day, while unkeyed limits are lower. Do not poll more often than the documented cache interval. Numeric HTTP status was not surfaced by the inspection tool; do not mark strict HTTP-2xx acceptance complete.

References:
- https://himalayas.app/api
- https://himalayas.app/docs/remote-jobs-api

### Arbeitnow — sample payload observed

Opened `https://www.arbeitnow.com/api/job-board-api`. The tool rendered `application/json` with a non-empty `data` array. Current records included German-language job descriptions, canonical `https://www.arbeitnow.com/jobs/...` URLs, location, remote boolean and `created_at`. A sampled remote role stated explicitly that it was remote within Germany, not worldwide. Preserve original language and country restrictions. Numeric HTTP status was not surfaced by the inspection tool; strict HTTP-2xx acceptance remains unproven.

Reference: https://www.arbeitnow.com/api/job-board-api

### Remote OK — sample payload observed

Opened `https://remoteok.com/api`. The tool rendered `application/json` with a non-empty array, including a current record with job ID, ISO date, company, position, description, `apply_url`, and listing `url`. The sampled VetsEZ role was US-only and required US residence/citizenship and security-related eligibility; it must not be shown as worldwide. The API response itself requires a followed link to the Remote OK listing and visible source credit; no logo without written permission. Numeric HTTP status was not surfaced by the inspection tool; strict HTTP-2xx acceptance remains unproven.

Reference: https://remoteok.com/api

### Jobicy — endpoint still inaccessible in this inspection

Direct open of `https://jobicy.com/api/jobs?count=10` returned an inspection-tool inaccessible-URL error. No live HTTP status, payload, job count or apply-link validation is claimed. The official documentation is current and documents public JSON, `jobs` array, `jobCount`, `nextCursor`, `hasMore`, `success`, and `statusCode`; public `url` is the Jobicy listing URL, while original ATS URLs require the optional paid Commercial API. The public feed is limited to the last seven days with a three-hour publication delay. Follow the shared 30 requests/second/IP ceiling, one-second pause between cursor pages in the published example, and retry-after on 429. Routine batch status checks should be hourly or less often. No API key or commercial spend was used.

References:
- https://jobicy.com/jobs-rss-feed
- https://github.com/Jobicy/remote-jobs-api

### Sweden JobStream and Norway Jobbnorge

The official Sweden JobStream Swagger remains documented with public snapshot/stream/feed endpoints and CC0 ads, but the opened Swagger host returned no readable body in this inspection. No live payload/count is claimed. Official dataset page describes current and historical ads plus publication, update and unpublish events, making it the preferred documented public-data route to assess for the existing Sweden Platsbanken source (avoid a duplicate registry source).

The official Jobbnorge Swagger lists GET jobs, job count, suggestions, categories, counties and employer endpoints. This run did not validate a live response, original apply links, terms, or republication permission. Keep it in discovery pending those checks.

References:
- https://jobstream.api.jobtechdev.se/
- https://data.arbetsformedlingen.se/dataset/job-ads/
- https://publicapi.jobbnorge.no/swagger/index.html

## Current code-path findings

- Full GitHub function and full deployed v158 function were fetched in this run and compared exactly: **MATCH**.
- The function still calls `Promise.all(requests)` inside `fetchStoredJobs`. One rejected RPC request can reject the whole stored-job aggregation; top-level `Promise.allSettled` only isolates the external adapter promises, not the internal stored RPC pages.
- Stored rows are first deduplicated by `job_id` within the RPC result. The final cross-source `deduplicateJobs` still keys on normalized title + company + country/location, without provider ID or canonical apply URL priority. This can both collapse distinct roles with similar labels and miss duplicates when title/company/location formatting differs.
- Direct adapters in the deployed search handler: stored RPC, Remotive, Arbeitnow, Jobicy (legacy `/api/v2/remote-jobs` path), conditional USAJOBS, and conditional JSearch. Registry presence for other sources does not prove they are directly called by this handler; separate ingestion/sync paths must be traced.
- External fan-out uses `Promise.allSettled`. The previous documented per-instance concurrency and response-size/timeout limits remain implementation-level safeguards, but are not a globally coordinated provider quota.
- No Deno test run, authenticated JWT end-to-end test, source activation, or production deployment was performed.

## Classification carried forward

- **Documented API/Feed (with source-specific terms):** Himalayas, Remote OK, Jobicy, Arbeitnow, Sweden JobStream/JobAd Links, US DOL SeasonalJobs, Germany Karriere.NRW Open.NRW and Spain ECYL Open Data. The live payload checks above do not establish numeric HTTP 2xx, complete pagination, all-link validity or universal republication rights.
- **Official application links only:** Marriott Careers, Hilton Careers, Accor Careers and employer-specific ATS boards without a general reuse grant.
- **Approval / credentials / partner agreement required:** USAJOBS API credentials, JSearch/OpenWeb Ninja, Canada Job Bank feed approval, France Travail access, Germany BA HR-BA XML partner/employer consent, and commercial providers whose terms require a key, publisher account or contract.
- **Unavailable / not validated:** Jobicy live endpoint in this attempt; Sweden JobStream and Jobbnorge payloads/terms not validated in this run; any undocumented/reverse-engineered interface. Do not label a source prohibited unless its owner explicitly prohibits the intended use.

## Completion gates

1. Obtain an approved runtime that exposes numeric HTTP status and headers for each endpoint; capture response size, content type, schema, job count and apply-link host.
2. Re-test Jobicy in that runtime and validate its current `jobs` schema and original-apply-link semantics (public vs paid API).
3. Validate Sweden JobStream snapshot/stream payload and tombstone handling; validate DOL ZIP files and Jobbnorge payload/terms.
4. Recheck stale/unknown/not-found apply links in bounded batches with explicit status and final host; no automatic deletion.
5. Add and run Deno regression tests for RPC-page isolation, provider-ID/apply-URL deduplication, freshness, country eligibility, source language and remote restrictions.
6. Obtain required API keys/approvals and a valid JWT for authenticated end-to-end search.
7. Review the public function's `verify_jwt=false` configuration and service-role/RPC exposure before any production code change.

**Change log 2027-01-02:** documentation-only update. No job source, job row, user, quota, subscription, production code or deployment setting was modified.
