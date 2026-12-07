# Global Career AI — Provider Approval & Source Status
**Reviewed:** 2026-12-07  
**Mailbox reviewed:** careeraiglobal@gmail.com  
**Supabase project:** wnmyermxwujdgfqmlngx

This is the current status based on received provider emails and a live read-only check of the production `job_sources` and `jobs` tables. Do not treat an acknowledgement, terms clarification, or application submission as production approval.

## Confirmed usable / already searchable

### Sweden — JobTech JobAd Links
- Official API: https://links.api.jobtechdev.se/
- Swagger: https://links.api.jobtechdev.se/swagger.json
- Official documentation states free use, no registration, daily updates, truncated descriptions, and that users should link back to the original publisher.
- Source registry: `is_enabled=true`, `sync_status=active`, identity confirmed.
- Production DB contains 116 active `Sweden JobAd Links` records.
- Read-only test of `search_jobs_unified` for Sweden returned 42 JobAd Links records (plus 7 Platsbanken and 1 Himalayas result) within the first 100 results.
- This source is already present in the searchable database. Do not create a duplicate adapter or duplicate rows. Preserve the original publisher URL and never fabricate an application URL.

### Sweden — Platsbanken / JobTech JobSearch
- Already active in the production source registry.
- Production DB currently has 77 active records under `Sweden Platsbanken`.
- Existing integration should be retained; JobAd Links is complementary, not a replacement.

## Provider responses received — not yet production enabled

### Norway — NAV Arbeidsplassen
- Official consumer feed docs: https://navikt.github.io/pam-stilling-feed/
- Terms: https://arbeidsplassen.nav.no/vilkar-api
- Global Career AI sent explicit written acceptance of the published consumer-feed terms on 2026-12-03 and requested private production JWT registration.
- Inbox currently contains only an automatic acknowledgement promising a reply; no consumer-registration approval and no private production JWT were received in the reviewed messages.
- Production registry remains disabled / `approval_required`.
- Do not use the rotating public experiment token in production. Enable only after NAV confirms registration, provides the private JWT, and the feed sync correctly processes updates, inactive/removal events, masked fields, and original application deep links.

### Finland — Job Market Finland / KEHA Centre
- Official API overview: https://tyomarkkinatori.fi/en/instructions-and-support/interfaces/interfaces-for-job-postings
- Terms: https://tyomarkkinatori.fi/en/instructions-and-support/interfaces/interfaces-for-job-postings/terms-of-use-for-job-market-finlands-job-posting-apis
- KEHA requested organization, service, business model, intended-use, and expiry-handling details on 2026-12-04. Global Career AI sent a detailed reply explaining the Egypt-based independent job-search service and that vacancy search/view/apply remain free.
- No API activation or credentials have been granted. Await written eligibility and commercial-use clarification.
- Important restrictions in the published terms: original source must be indicated; withdrawn jobs must be removed immediately; data cannot be forwarded to third parties; dataset information cannot be used to advertise/market a service based on the dataset without KEHA permission. The provider also states private employment service providers may not charge individual customers for vacancy information/search, candidate presentation, job-search advice, or jobseeker registration.
- Keep disabled until KEHA explicitly confirms eligibility, marketing use, and the boundary for any separately paid AI tools, and supplies credentials.

### Belgium — VDAB
- Official API Center: https://extranet.vdab.be/api-center-excellence-coe/vacatures-ophalen-met-de-vacatures-api
- VDAB replied on 2026-12-04 that the Vacancy API is currently unavailable and that applications are restricted to Belgian organizations or foreign organizations with an official Belgian branch.
- Global Career AI currently has no Belgian branch. This source is not eligible now.
- Keep disabled; do not attempt restricted access. Recheck only if API availability and eligibility change.

### JSearch — OpenWeb Ninja
- Product: JSearch by **OpenWeb Ninja**. Direct API docs: https://www.openwebninja.com/api/jsearch ; Terms: https://www.openwebninja.com/terms ; Pricing: https://rapidapi.com/letscrape-6bRBa3Qguo5/api/jsearch/pricing
- Provider email confirms a free Basic plan of 200 requests/month without a card, and permits commercial display, storage, and caching in the product under its standard terms. Resale as a standalone dataset/API is prohibited. Rights in underlying postings remain with their publishers, so original publisher links, terms, and expiry handling remain our responsibility.
- The project owner confirmed `JSEARCH_API_KEY` is configured in Supabase Edge Function Secrets on 2026-12-07.
- A country-scoped adapter is deployed in `smooth-endpoint` version **157** and enabled in the source registry. It uses the documented direct endpoint `https://api.openwebninja.com/jsearch/search-v2` with the `x-api-key` header.
- It runs only for a selected country mapped to a supported ISO country code and a non-empty keyword. Global searches and remote-only searches without a selected country do not call JSearch. Country-specific remote searches pass `work_from_home=true`.
- Budget safeguards: one page (up to 10 jobs) per cache miss; 12-hour cache by country, keyword and work mode; atomic cap of **180 requests/month**, preserving 20 requests of the 200-request allowance as reserve. The quota is enforced in Supabase, not in the browser.
- Results retain the publisher name and original `job_apply_link`; records with a conflicting country or an unverifiable country when the country field is missing are rejected. Cached results expire after 12 hours.
- **Validation status:** code and quota/cache schema are deployed, but a live end-to-end response has not yet been confirmed. Run one controlled country-specific search and inspect the JSearch source count, publisher attribution, application links and monthly usage row. Disable the source if response validation fails. This is an evaluation integration, not a scalable global source.

### Fantastic.jobs
- Provider confirms public display in an end-user job board is allowed, but the lowest plan is USD 45/month for 5,000 new jobs.
- A 7-day trial without a card was offered; Global Career AI explicitly declined activation or paid conversion because the project has no operating budget.
- Provider additionally suggested its Apify actor with USD 5 of free monthly Apify usage credit: https://apify.com/fantastic-jobs/career-site-job-listing-api
- This is only a possible evaluation route; it is not a free unlimited API approval and has not been activated. Check current Apify plan/credit terms before use. Keep source disabled until a separate, explicit decision and a no-auto-conversion test.

## Requests acknowledged, but no substantive approval yet

### Sweden — Arbetsförmedlingen / JobAd Links support case
- Support created ticket INC2191432 on 2026-12-04. This is a ticket acknowledgement only, not a data-access approval.
- Note: JobAd Links is separately available through the public official API above and is already active; this support ticket relates to the separate inquiry and does not block the existing JobAd Links source.

### United States — National Labor Exchange (NLx)
- Automatic reply directs requests to the NLx Service Desk: https://naswa-itsc.atlassian.net/servicedesk/customer/portal/13
- No API access approval or feed credentials were received.

### Jobiwork / GreenRobot
- Outbound inquiries were found; no substantive provider approval was found in the reviewed inbox results. Keep disabled pending terms, access, and pricing confirmation.

## Google AdSense — not yet approved
- Email dated 2026-12-05 states the site is **under review**, with review taking up to four weeks.
- Publisher ID is present in the mailbox; do not expose or copy it into public source files.
- No final site approval or permission to serve ads has been received yet.

## Production changes made during this review
- Updated source-review notes in Supabase for NAV, Job Market Finland, VDAB, and JSearch to reflect the actual email status and outstanding gates.
- No source was newly enabled by this review.
- No API keys, private tokens, or paid trials were created.
- No job, user, saved-job, quota, or subscription records were modified.
- Confirmed JobAd Links and Platsbanken data are already searchable through the production database RPC.

## Activation rule
A source may move to connected/active only after: (1) documented legal/commercial permission or public licence, (2) required registration and credentials, (3) successful live schema and application-link test, (4) expiry/update/removal handling, (5) source attribution, and (6) deduplication and country/keyword tests. Keep all others disabled.
