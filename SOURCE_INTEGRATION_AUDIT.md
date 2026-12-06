> **Historical snapshot notice (2026-12-06):** This audit's detailed registry counts and Edge Function versions describe the 2026-12-03 state and are not current production values. The current production function/version inventory and the 2026-12-06 search root-cause repair are recorded in `SUPABASE_PRODUCTION_SYNC.md`. Do not use the historical version numbers below as deployment truth.

# Global Career AI — Source Integration & Reliability Audit

**Date:** 2026-12-03  
**Repository:** ehab3333/Global-career-Ai  
**Supabase project:** wnmyermxwujdgfqmlngx  
**Live site:** https://global-career-ai.vercel.app/  
**Search function:** `smooth-endpoint` v79 (ACTIVE; JWT required)  
**Link checker:** `job-report-review` v9 (ACTIVE)

## Current state

- Source registry: **97** entries: 2 active, 6 connected, 9 approval_required, 80 discovery.
- Active job records: **1,661**.
- Link-check history: **132** records: 131 reachable, 1 not_found. This is a partial sample, not a claim that all links work.
- Link checker runs every 10 minutes with batch size 10.
- 1,491/1,661 active jobs were seen in the last 7 days; none has last_seen_at older than 30 days.

## Critical search fix deployed in v79

The previous search allow-list excluded only `approval_required`. Twelve registry records that were incorrectly flagged enabled while still in `discovery` or `approval_required` have also been switched to `is_enabled=false`; this aligns the dashboard state with the runtime eligibility gate. No jobs or user data were changed. Thus a registry row with `sync_status=discovery` and `is_enabled=true` could still be queried. Eleven Ashby employer rows had that contradictory state, and the Ashby loop iterated the full source list rather than only reviewed sources. This increased outbound fan-out and could send requests to unverified boards.

Version 79 now creates `eligibleSources` from records whose state is exactly `connected` or `active`. The regular provider allow-list and Ashby loop both use this same collection. Discovery and approval-required sources are not queried, even if an enabled flag is accidentally true.

**Verified:** re-fetched the deployed Edge Function; version 80 is ACTIVE and both guards are present. No job, user, saved-job, subscription, or quota records were changed. Registry flags for 12 unapproved discovery/approval-required records were corrected to disabled. A full authenticated live search still needs a signed-in session through the website.

## Active/connected registry entries

| Source | State | Active jobs stored under exact same source name |
|---|---|---:|
| Sweden Platsbanken | active | 49 |
| United States USAJOBS | active | 0 |
| Arbeitnow | connected | 1110 |
| Himalayas | connected | 22 |
| Jobicy | connected | 392 |
| Lever - Spotify | connected | 0 |
| Remote OK | connected | 5 |
| YubHub | connected | 44 |

**Reporting mismatch:** registry name `United States USAJOBS` differs from stored job `source_name=USAJOBS`; exact-name join shows 0 even though the jobs table contains 26 USAJOBS rows. Fix reporting/mapping without deleting or reinserting job records.

## Job records by stored source name

| Stored source | Jobs | Empty/short descriptions | Invalid/non-HTTP apply URLs |
|---|---:|---:|---:|
| Arbeitnow | 1,110 | 0 | 0 |
| Jobicy | 392 | 0 | 0 |
| Sweden Platsbanken | 49 | 0 | 0 |
| YubHub | 44 | 0 | 0 |
| USAJOBS | 26 | 0 | 0 |
| Himalayas | 22 | 0 | 0 |
| Greenhouse - Stripe | 7 | 0 | 0 |
| Remote OK | 5 | 0 | 0 |
| Ashby - Deepgram | 3 | 0 | 0 |
| Ashby - Vetcove | 2 | 0 | 0 |
| Ashby - Goodie AI | 1 | 0 | 0 |

A syntactically valid HTTP(S) URL is not proof of current reachability or commercial reuse rights.

## Current registry inventory

| Source | Type | State | Enabled flag | Active jobs |
|---|---|---|---:|---:|
| Sweden Platsbanken | government_jobs | active | true | 49 |
| United States USAJOBS | government_jobs | active | true | 0 |
| Arbeitnow | api | connected | true | 1110 |
| Himalayas | remote_job_board | connected | true | 22 |
| Jobicy | api | connected | true | 392 |
| Lever - Spotify | employer_ats | connected | true | 0 |
| Remote OK | api | connected | true | 5 |
| YubHub | public_job_search_api | connected | true | 44 |
| Canada Job Bank | government_jobs | approval_required | false | 0 |
| Denmark Jobnet JobannonceService | government_job_aggregation_webservice | approval_required | false | 0 |
| EURES - European Job Mobility Portal | government_jobs | approval_required | false | 0 |
| Finland Job Market Finland | government_jobs | approval_required | false | 0 |
| France Travail | government_jobs | approval_required | false | 0 |
| Greenhouse - Stripe | employer_ats | approval_required | false | 7 |
| Japan Hello Work Internet Service | government_jobs | approval_required | false | 0 |
| Norway Arbeidsplassen NAV | government_jobs | approval_required | false | 0 |
| Spain Empléate | government_jobs | approval_required | false | 0 |
| Abu Dhabi Government Jobs | government_jobs | discovery | false | 0 |
| Accor Careers | company_careers | discovery | false | 0 |
| Ashby - Constructor | employer_ats | discovery | false | 0 |
| Ashby - Deepgram | employer_ats | discovery | false | 3 |
| Ashby - Goodie AI | employer_ats | discovery | false | 1 |
| Ashby - Hire Hangar | employer_ats | discovery | false | 0 |
| Ashby - Hostinger | employer_ats | discovery | false | 0 |
| Ashby - Linear | employer_ats | discovery | false | 0 |
| Ashby - n8n | employer_ats | discovery | false | 0 |
| Ashby - Perchwell | employer_ats | discovery | false | 0 |
| Ashby - Reflow | employer_ats | discovery | false | 0 |
| Ashby - Take In | employer_ats | discovery | false | 0 |
| Ashby - Vetcove | employer_ats | discovery | false | 2 |
| Ashby Public Job Posting API (Employer Boards) | employer_ats | discovery | false | 0 |
| Australia APS Jobs | government_jobs | discovery | false | 0 |
| Austria AMS Jobroom | government_jobs | discovery | false | 0 |
| Belgium Actiris | government_jobs | discovery | false | 0 |
| Belgium Le Forem | government_jobs | discovery | false | 0 |
| Belgium VDAB | government_jobs | discovery | false | 0 |
| Brazil SINE - Emprega Brasil | government_jobs | discovery | false | 0 |
| Bulgaria Employment Agency | government_jobs | discovery | false | 0 |
| Chile Bolsa Nacional de Empleo | government_jobs | discovery | false | 0 |
| Chile Empleos Públicos | government_jobs | discovery | false | 0 |
| Colombia Servicio Público de Empleo | government_jobs | discovery | false | 0 |
| Croatia HZZ Burza rada | government_jobs | discovery | false | 0 |
| Czechia Labour Office | government_jobs | discovery | false | 0 |
| Czechia MPSV Open Vacancies | government_open_data | discovery | false | 0 |
| Denmark Jobnet | government_jobs | discovery | false | 0 |
| Dubai Careers | government_jobs | discovery | false | 0 |
| Egypt Government Jobs Portal - CAOA | government_jobs | discovery | false | 0 |
| Egypt Ministry of Labour - Egyptian Work Platform | government_jobs | discovery | false | 0 |
| Estonia Töötukassa | government_jobs | discovery | false | 0 |
| Freehire Commercial Jobs API | commercial_job_data_api | discovery | false | 0 |
| Germany Bundesagentur für Arbeit Jobsuche | government_jobs | discovery | false | 0 |
| Germany Karriere.NRW Open Data | government_open_data | discovery | false | 0 |
| Greece DYPA | government_jobs | discovery | false | 0 |
| Hilton Careers | company_careers | discovery | false | 0 |
| Iceland Directorate of Labour | government_jobs | discovery | false | 0 |
| India National Career Service | government_jobs | discovery | false | 0 |
| Indonesia Karirhub SIAPkerja | government_jobs | discovery | false | 0 |
| Ireland JobsIreland | government_jobs | discovery | false | 0 |
| Italy Cliclavoro | government_jobs | discovery | false | 0 |
| Latvia State Employment Agency | government_jobs | discovery | false | 0 |
| Lets Employ SourceTracker oJobPub | aggregated_employer_open_job_feed | discovery | false | 0 |
| Lever Public Postings API | employer_ats_public_api | discovery | false | 0 |
| Lithuania Užimtumo tarnyba | government_jobs | discovery | false | 0 |
| Luxembourg ADEM | government_jobs | discovery | false | 0 |
| Malaysia MYFutureJobs | government_jobs | discovery | false | 0 |
| Marriott Careers | company_careers | discovery | false | 0 |
| Mexico Servicio Nacional de Empleo - Portal del Empleo | government_jobs | discovery | false | 0 |
| Netherlands Werk.nl | government_jobs | discovery | false | 0 |
| New Zealand Government Jobs | government_jobs | discovery | false | 0 |
| New Zealand Work and Income Jobs | government_jobs | discovery | false | 0 |
| NHS Jobs (England & Wales) | government_jobs | discovery | false | 0 |
| Pakistan Overseas Employment Corporation | government_jobs | discovery | false | 0 |
| Peru Empleos Perú | government_jobs | discovery | false | 0 |
| Philippines PhilJobNet | government_jobs | discovery | false | 0 |
| Poland ePraca | government_jobs | discovery | false | 0 |
| Portugal IEFP Online | government_jobs | discovery | false | 0 |
| Romania ANOFM | government_jobs | discovery | false | 0 |
| Rwanda Civil Service Recruitment Portal | government_jobs | discovery | false | 0 |
| Saudi Arabia Jadarat | government_jobs | discovery | false | 0 |
| Singapore MyCareersFuture | government_jobs | discovery | false | 0 |
| Slovakia Employment Services | government_jobs | discovery | false | 0 |
| Slovenia Employment Service | government_jobs | discovery | false | 0 |
| South Africa Department of Employment and Labour Vacancies | government_jobs | discovery | false | 0 |
| South Africa DPSA Vacancy Circular | government_jobs | discovery | false | 0 |
| South Korea Work24 | government_jobs | discovery | false | 0 |
| Spain ECYL Open Vacancies | government_open_data_api | discovery | false | 0 |
| Spain Feina Activa SOC | government_open_data_feed | discovery | false | 0 |
| Sweden JobAd Links | public_job_search_api | discovery | false | 0 |
| Switzerland Federal Jobs Portal | government_jobs | discovery | false | 0 |
| Türkiye İŞKUR | government_jobs | discovery | false | 0 |
| UAE Federal Government Jobs - iRecruitment | government_jobs | discovery | false | 0 |
| UK Civil Service Jobs | government_jobs | discovery | false | 0 |
| UK DfE Teaching Vacancies | government_jobs | discovery | false | 0 |
| UK Find a Job | government_jobs | discovery | false | 0 |
| US DOL SeasonalJobs Feeds | government_jobs_api | discovery | false | 0 |
| Vietnam National Employment Exchange | government_jobs | discovery | false | 0 |
| Workforce Australia | government_jobs | discovery | false | 0 |

## Large-payload / reliability safeguards in search code

- Maximum 4 concurrent outbound provider requests.
- Maximum JSON response size: 8 MB.
- Provider fetch timeout: 10 seconds.
- Provider fan-out uses `Promise.allSettled`, isolating individual provider failures.
- Historical runtime evidence: version 68 returned HTTP **546 / WORKER_RESOURCE_LIMIT** on 2026-12-03 at 15:32 UTC. Version 73 later returned HTTP 200 at 15:34 UTC (about 5.8 seconds) and again at 16:19 UTC (about 5.8 seconds). An earlier version 68 request took about 18.8 seconds. These logs support a real worker-resource/latency issue, but do not identify a single provider by themselves.
- No authenticated search request is yet visible after deployment of version 80; the source-state guard is verified in deployed code, while post-deployment live behavior remains pending.
- Database writes are batched in groups of 8.
- Greenhouse Stripe uses `content=false` for the lightweight listing index and fetches descriptions only for up to 24 keyword-relevant postings in batches of 6. It remains approval_required pending reuse permission.
- NAV adapter is bounded to two feed pages and at most 18 matching detail requests in batches of 6. Production requires a private registered-consumer JWT; do not use a rotating experiment token.
- Do not use a full JobStream snapshot as a per-search request. Its documentation warns that full snapshot/stream responses can be large. Use a bounded search endpoint for interactive search or a controlled incremental background sync.

## Newly registered candidate: Sweden JobAd Links

- API: https://links.api.jobtechdev.se/
- Swagger: https://links.api.jobtechdev.se/swagger.json
- Registry state: `discovery`, disabled.
- Official JobTech documentation says it is free to use, requires no registration, updates daily, includes around 30% more ads than Platsbanken, and expects links back to original job sites. Descriptions are intentionally truncated.
- Bounded endpoint: `GET /joblinks?q={keyword}&limit={1..100}&offset={0..2000}`.
- Not activated: response schema and exact original/application URL mapping still need a direct API test. Never invent an apply URL from a provider homepage.

## Legal gates

- Public API availability does not itself grant commercial republication rights.
- Ashby documentation describes using its public postings endpoint to populate an organization's own careers page; it does not establish general third-party aggregator rights. Keep employer boards in discovery until API response and reuse terms are verified.
- Greenhouse Stripe remains approval_required after its payload-size remediation.
- NAV requires a private production consumer JWT and registered consumer details.
- Canada Job Bank, Finland Job Market Finland, France Travail, and Japan Hello Work remain approval_required.
- Germany's Federal Employment Agency terms prohibit robots/spiders and unauthorized interfaces for data extraction. Do not scrape or bypass access controls; pursue only an authorized partner/API route.
- UK Teaching Vacancies listing data is reusable under OGL, but its terms require a referrer for API data and prohibit charging a fee or commission for contacting/interviewing/hiring a respondent. Its integration policy also limits integrations to qualifying ATS or publicly funded services whose aims align. Obtain written confirmation before activation.

## Newly researched replacement candidates — 2026-12-03

Five candidates have been added to the Supabase source registry in `discovery` / disabled state. They are not yet queried by the production search function.

### 1. US Department of Labor — SeasonalJobs JSON feeds

- Official feed page: https://seasonaljobs.dol.gov/feeds
- DOL expressly invites third-party job-search sites and intermediaries to extract and index these feeds for advertising to U.S. workers.
- JSON feeds: H-2A job orders (790/790A), H-2A applications (9142A), H-2B applications (9142B).
- Updated daily; each feed covers records posted/updated within the previous 20 days.
- Scope is U.S. temporary/seasonal agricultural and non-agricultural work, not general U.S. jobs.
- Legal gate: preserve visa and recruitment conditions; clearly disclose H-2A/H-2B eligibility and do not imply all international candidates can apply.
- Status: **high-confidence distribution permission; feed schema/URL mapping and API ingestion still need implementation and test**.

### 2. Germany — Karriere.NRW Open Data

- Official dataset: https://ckan.open.nrw.de/dataset/stellenangebote_des_stellenmarkt_nrw_1568013545
- Official API: https://api.karriere.nrw/v1.0/opennrw/suche
- Licence: Data licence Germany — attribution — version 2.0 (DL-DE-BY-2.0), expressly permits commercial copying, processing, transfer, and integration into products, with required provider/licence/dataset attribution and a note when data is modified.
- Official API documentation: https://karriere.nrw/karriere.nrw-opendata-api.pdf
- Live search test succeeded on 2026-12-03: `count=933`, `pages=94`; returned live postings including 2026-12-02 publications.
- Detail endpoint is documented as `/v1.0/opennrw/stellenausschreibungen/{uuid}`; detail schema includes HTML description, `jetzt_bewerben` application destination, canonical listing URL, publication date and application deadline.
- Coverage is state and municipal administration in North Rhine-Westphalia only, not all German vacancies.
- Status: **commercial reuse permitted with attribution; search endpoint verified; detail/apply-link response and full adapter still need implementation/test**.

### 3. Czechia — MPSV / Labour Office open vacancies

- Official dataset landing page: https://data.mpsv.cz/web/data/volna-mista-za-celou-cr
- Official export directory: https://data.mpsv.cz/od/soubory/volna-mista/
- Daily JSON/JSON-LD full export and a daily incremental feed are listed.
- The official description says it contains vacancies approved for publication, with publication periods respected; some employers request anonymous publication, in which case employer, location and listing URL may be omitted. Such rows must not be shown as normal actionable jobs without a verified application route.
- A third-party licence directory reports that metadata waives copyright/database rights, but the official metadata JSON-LD still needs direct confirmation before relying on that licence.
- Status: **promising public dataset; legal metadata confirmation and API/schema test required**.

### 4. Lever — published employer postings

- Official docs: https://github.com/Lever/postings-api
- API is company-board-specific: `GET /v0/postings/{SITE}?skip={n}&limit={n}`.
- Lever states that published postings are publicly viewable and may be scraped by third parties; internal postings remain hidden.
- This is not a global search endpoint. Discover individual employer board slugs only from verified company careers pages; ingest published roles only and preserve original job/apply links.
- Spotify is already a connected source in this project; this candidate represents expansion to additional verified Lever-hosted employers, not a replacement for the Spotify connector.
- Status: **official docs support third-party collection of published posts; per-employer board discovery and adapter scale testing required**.

### 5. Freehire — paid commercial job data API

- Official API/licence/pricing: https://freehire.me/jobs-api
- Provider states 8.2M open postings, 1M company profiles, 184 ATS platforms and 431 sources; these are provider-reported catalogue figures and must be independently sampled.
- API plan currently listed at **US$39/month**, up to 1,200 requests/minute, 100 records/page, full descriptions, employer apply links, change feed/webhook.
- The published licence explicitly permits storing and showing postings in a product under an API/Data plan. The free no-key tier is non-commercial only. Raw job data may not be resold as a separate dataset/feed; when subscription ends, stop displaying those postings.
- Status: **strong commercial candidate if budget allows; direct API sample and source-quality/coverage audit still required before purchase**.

### Other policy findings

- Sweden JobTech JobSearch API is already used by the existing `Sweden Platsbanken` adapter and its ads are CC0. Do not build a duplicate connector.
- Sweden JobAd Links is a separate complementary index, public/no registration, CC0; it references partner-board ads and reports around 30% more ads than Platsbanken. It is registered separately but not yet integrated.
- Himalayas explicitly permits display on a site/app operated by Global Career AI, with unchanged application links, visible source attribution, no onward syndication, and removal after expiry. It is already connected.
- Jobicy's current official fair-use policy expressly permits commercial job boards/aggregators, caching and storage, and AI-derived job analysis, with source attribution, original Jobicy listing links for the free API, and rate limits. It is already connected.
- Remote OK allows public feed use by aggregators if each original listing is linked and Remote OK is credited. It is already connected.
- EURES: do **not** scrape or use its API without recognised EURES partner status; its portal terms restrict automated extraction/republication to recognised partners.
- Adzuna: free API is only for evaluation/trial for commercial products; ongoing revenue-generating use requires a written licence agreement.
- Careerjet free publisher API cannot be used to build an independent job database/search index; it also does not permit storing job links/data and requires fixed outbound IPs. A separate paid Job Data API may be considered if budget and terms fit.
- Jooble: official REST API supports job-search display in a webmaster's own site and requires country-specific keys (free tier currently 100 requests/day per country). Confirm partner/commercial terms and display/redirect requirements before production use.

## Sweden JobAd Links-style multi-source feeds — follow-up research

### Confirmed and registered on 2026-12-03

**Norway — NAV / arbeidsplassen.no (existing registry row, legal status updated)**
- Official terms: https://arbeidsplassen.nav.no/vilkar-api
- API contains vacancies registered directly with NAV and vacancies received from partner systems.
- Terms expressly allow any consumer to republish/display returned ads in its own service at no charge.
- Required: immediately update changed ads, immediately remove inactive/deleted ads, and deep-link the application action to the original application-system provider. Consumer remains responsible for privacy compliance.
- This source was already implemented in the search function but remains `approval_required` pending production consumer-token/onboarding confirmation. Do not use rotating experiment token.

**Denmark — STAR / Jobnet JobannonceService (new registry row)**
- Official documentation: https://star.dk/da/digital-service/saadan-arbejder-vi-med-it-i-styrelsen/oversigt-over-digitale-platforme-for-eksterne-brugere/styrelsen-for-arbejdsmarked-og-rekrutterings-webservices-og-wiki/jobnet-webservice
- Free webservices; event-driven, near-real-time job-ad import/export synchronization.
- Explicitly intended for companies/organizations that want to import ads for display on their own job portal/website.
- New consumers must onboard and obtain the technical documentation; contact `spoc@star.dk`.
- Status: `approval_required` until consumer onboarding, API docs and commercial terms are confirmed.

**Spain — ECYL / Castilla y León (new registry row)**
- Official dataset/API: https://analisis.datosabiertos.jcyl.es/explore/dataset/ofertas-de-empleo/api/
- Official national open-data catalogue: https://datos.gob.es/es/catalogo/a07002862-ofertas-de-empleo
- JSON, CSV, XLSX and XML exports. Dataset describes regional job vacancies and includes original official job links.
- Licence: CC BY 4.0 ES; attribute Junta de Castilla y León and indicate modifications.
- Search result displayed 920 records, but official pages show inconsistent refresh cadence (daily vs monthly); verify actual feed freshness and expired status before activating.
- Status: `discovery`, disabled.

**Spain — Feina Activa / Catalonia SOC (new registry row)**
- Official XML feed: https://feinaactiva.gencat.cat/api/offers/offers-xml
- Official dataset: https://analisi.transparenciacatalunya.cat/Treball/Portal-Feina-Activa-Ofertes-de-feina/32kr-h32h
- Provided by Servei Públic d’Ocupació de Catalunya; official catalogue reports daily updates and XML format.
- Dataset licence points to Generalitat open-data licence guidance rather than a clearly stated per-dataset licence; verify the exact commercial reuse permission and attribution before activation.
- Status: `discovery`, disabled.

### Additional public API discovered

**Japan — Hello Work external job-information API (existing registry row, legal note updated)**
- Official e-Gov API catalogue: https://api-catalog.e-gov.go.jp/info/en/apicatalog/view/57
- Ministry of Health, Labour and Welfare REST API provides machine-readable job information from valid nationwide Hello Work vacancies where the employer has consented to external provision.
- API existence is confirmed, but the catalogue does not itself grant a commercial republication licence or prove open credentials.
- Status remains `approval_required`; obtain access instructions and written commercial reuse confirmation.


### Additional follow-up outreach — 2026-12-03
- France Travail: sent request from `careeraiglobal@gmail.com` to `contact@francetravail.io` asking whether applications for the restricted job-offers API are currently accepted, eligibility for an independent Egypt-based operator, commercial display terms and the official production-access procedure. This address was found in a public France Travail API-team communication; the official API record still directs applicants to the official contact form at https://francetravail.io/contact. Email is an additional inquiry, not a substitute for the official form. No API access granted.
- NAV: clarification email sent to `nav.team.arbeidsplassen@nav.no` distinguishing the employer import API from the consumer stilling-feed API. Asked for correct consumer onboarding and private-token process. Do not send explicit agreement acceptance until the operator confirms acceptance of the personal-data, retention and immediate-removal obligations.
- Let's Employ: no direct email is published; official contact page directs questions to GitHub. An issue creation attempt in `letsemploy/docs` was blocked by GitHub integration HTTP 403, so no public issue was created. Free token requires the owner to self-register, verify email and create a token. No credentials created.

### Important non-API / restricted findings

- Spain's national Empléate portal currently has no open job dataset or documented reuse API. A data.gov.es request for such a dataset is only a proposal, not an available feed. Its existing registry row was changed to `approval_required`; do not scrape.
- Finland Job Market Finland's retrieval API terms permit display in the consumer's own e-services, but prohibit forwarding ads to third parties without separate permission and prohibit using the dataset to advertise/market a service based on it without KEHA Centre permission. It remains `approval_required`.
- EURES must not be treated as an unrestricted public bulk feed; recognised partner/API access and applicable reuse terms must be confirmed. It remains `approval_required`.
- Sweden JobStream (https://jobstream.api.jobtechdev.se/) offers CC0 snapshot/stream/feed of current Swedish PES vacancies. It overlaps the existing Sweden Platsbanken feed and is recorded as an alternative bulk/incremental transport in that source's notes, not a separate provider, to avoid duplicate jobs.
- NewLuxJob's published open dataset provides country-level job counts and visa-mention counts under CC BY 4.0, not individual job records; it is useful for market analytics, not as a job ingestion source.

## Permission and API onboarding outreach sent — 2026-12-03

Sent from `careeraiglobal@gmail.com` on behalf of Global Career AI. All requests accurately describe the operator as an independent digital project that is not currently incorporated as a separate legal entity. No company registration number or full street/postal address was invented.

| Provider | Recipient | Request | Result / limitation |
|---|---|---|---|
| Norway NAV | `nav.team.arbeidsplassen@nav.no` | Consumer registration and private production JWT; eligibility of independent foreign operator; additional requirements | Sent. This is an onboarding inquiry, not a legal acceptance of API terms. Await response and any required explicit acceptance. |
| Denmark STAR / Jobnet | `spoc@star.dk` | JobannonceService consumer onboarding, connection agreement, test environment, docs, and foreign independent operator eligibility | Sent. STAR requires consumer details and a signed connection agreement before test access; full postal address/company documents may still be required. |
| Finland KEHA Centre | `tmt-rajapinnat.keha@ely-keskus.fi` | Retrieval API activation, commercial display, explicit permission for marketing/advertising Global Career AI in relation to dataset, and foreign operator eligibility | Sent. Explicit clarification needed because published terms restrict marketing a service based on the dataset without KEHA permission. |
| Japan Hello Work helpdesk | `helpdesk@hd.hellowork.mhlw.go.jp` | External job-information API eligibility, application steps, commercial display conditions and correct API owner | Sent. Helpdesk may redirect to the Ministry/API inquiry channel. |
| Catalonia open data service | `dadesobertes@gencat.cat` | Exact Feina Activa XML licence, commercial reuse, attribution, update/removal and SOC-specific permission | Sent. Await confirmation. |

**No production source was activated as a result of these emails.** Registry states remain `approval_required` or `discovery` until written responses/credentials and integration checks are completed.

**Spain ECYL:** no permission email was sent because the official national open-data catalogue identifies the dataset licence as CC BY 4.0 and publishes JSON/CSV/XLSX/XML exports. Commercial reuse is available subject to attribution and licence conditions; retain the Junta de Castilla y León / ECYL attribution and indicate modifications.

**Japan:** official e-Gov catalogue provides an inquiry form for government APIs; the email above is a first technical/eligibility inquiry to the official Hello Work helpdesk, not a completed formal application.

## Follow-up: NAV API clarification and Let's Employ integration candidate — 2026-12-03

### NAV response and correct API distinction
- NAV's automatic reply to our initial message pointed to the employer **import API**, used to publish employer vacancies TO Arbeidsplassen.no. This is not the consumer vacancy feed requested by Global Career AI.
- Official consumer API documentation: https://navikt.github.io/pam-stilling-feed/
- The older `pam-public-feed` API was deprecated from 2025-05-01; use the new `stilling-feed` API.
- Current consumer feed is `https://pam-stilling-feed.nav.no/api/v1/feed`, requires signed JWT bearer auth, and is free to anyone who agrees to terms.
- To receive a private token, NAV asks for written confirmation accepting terms plus identifier, contact email, phone and contact person. The feed is event-based (active/inactive changes), not a keyword search API. Consumer must remove inactive jobs and mask/remove sensitive fields when an ad is stopped.
- Published terms permit republication and display in consumer services, with immediate update/removal and direct application deep links.
- Clarification email sent 2026-12-03 to `nav.team.arbeidsplassen@nav.no` after the automatic reply; asked them to confirm the consumer feed onboarding and foreign independent-project eligibility. No legal acceptance was sent without explicit user approval.
- Existing NAV adapter is recorded as deployed previously, but must be checked against the current stilling-feed API and authentication requirements before being treated as production-ready. Do not claim end-to-end production verification.

### Let's Employ / SourceTracker — new candidate
- Official site: https://www.letsemploy.org/en/
- Consumer docs: https://docs.letsemploy.org/consuming/
- SourceTracker docs: https://docs.letsemploy.org/resources/sourcetracker/
- Aggregates validated, opt-in employer-hosted `/.well-known/ojobpub.json` feeds; it is not a scraper and only healthy feeds enter the daily export.
- Daily export: `https://sources.letsemploy.org/exports/download-latest`, XZ-compressed tar with one JSON document per healthy source, built daily at 02:00 UTC and retained 10 days.
- Free bearer API token is required; user must self-register, verify email, and create a token. Token limits: 50 exports/day, 10,000 GraphQL requests/day and 60/minute.
- oJobPub schema is CC0, but this does not automatically relicense every employer's full job description. Required handling: validate schema, treat URLs as untrusted, link directly to employer's canonical page, and expire jobs when removed or after `applyBefore`.
- Standard is currently draft 1.0.0-draft.1. Status: `discovery`, disabled pending user-owned API token and live sample validation. No API token/account was created.
- The project contact page directs technical questions to GitHub; attempted to open a public issue in `letsemploy/docs` but GitHub integration returned 403, so no issue was created or sent.

### France Travail access recheck
- Official data.gouv.fr record: https://www.data.gouv.fr/dataservices/api-offres-demploi
- The live job-offers API is currently not exposed on francetravail.io while France Travail reviews distribution/reuse terms following misuse of API data. Access is restricted; eligible audiences include individuals, companies/associations and public bodies, and requests must use https://francetravail.io/contact.
- Do not bypass the restriction or scrape. Registry remains `approval_required`. Contact-form submission was not completed; no email was sent to an unverified address.

### Other potentially relevant findings
- Canada Job Bank offers an XML feed only to job boards with an active Canadian Business Number, an established website aimed at Canadian audiences, free access for Canadian jobseekers, and direct Job Bank links. Global Career AI currently does not meet the clearly stated local-business prerequisites; do not apply using invented credentials.
- Austria data.gv.at has individual public-sector vacancy notices under CC BY 4.0, but current discovery did not identify one consolidated live vacancy API/feed suitable for broad job search. Keep as a research lead, not an ingestion source.
- Sweden JobTech JobAd Links remains the strongest model: official open CC0 API, public access, no key/registration; JobStream is complementary bulk sync, not a separate duplicate source.

## Next work queue

1. Run a signed-in live smoke test after v79: keyword + country + Any Experience; record result count and successful sources.
2. Test each eligible provider independently; record HTTP status, latency, fetched/normalized/matched counts, and error.
3. Add structured per-source diagnostics to the admin dashboard without exposing credentials.
4. Correct the USAJOBS registry/source-name mismatch in reporting.
5. Test the Sweden JobAd Links response schema and URL mapping; then implement a bounded adapter and activate only after successful verification.
6. Investigate the 170 active jobs not seen within 7 days; do not expire them solely on that metric.
7. Continue 10-minute link-check batches and distinguish reachable, redirected, not_found, access_blocked, server_error, and not_checked.
8. Review every discovery source for official endpoint, schema, rate limits, expiry/deletion behavior, attribution, and commercial reuse permission before activation.

## Acceptance checklist for each new source

- Official endpoint documented and direct API response tested.
- Intended commercial display/aggregation use permitted, or written approval recorded.
- Only currently published/listed jobs ingested.
- Original source and application URLs preserved; no fabricated or rewritten apply links.
- Available title, employer, location, country, description, publication date, and work mode normalized.
- Keyword/country filters tested.
- Pagination, response size, concurrency, and timeout bounds in place.
- Deduplication does not merge distinct employers or locations.
- A provider failure does not fail the whole search.
- Freshness and withdrawal/removal behavior tested.
- Live test evidence recorded before state changes from discovery to connected/active.

---
*Point-in-time engineering record; recheck provider documentation and terms before production activation.*
