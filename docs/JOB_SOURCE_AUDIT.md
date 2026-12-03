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
