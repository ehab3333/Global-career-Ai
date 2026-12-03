# Global Career AI — Legal Compliance Action Plan and Risk Register

**Prepared:** 3 December 2026  
**Status:** Internal working document — not a legal opinion.

## Executive decision

Do not claim that Global Career AI is “fully compliant”, “licensed”, or guaranteed free from legal liability. The platform currently processes or is designed to process account credentials, career-profile/CV information, saved jobs, and AI prompts. It also relies on external infrastructure and AI services. This creates material privacy and cross-border data-transfer questions.

Egypt's Personal Data Protection Law No. 151 of 2020 and Executive Regulations issued by Ministerial Decree No. 816 of 2025 are now in force. Published legal analysis states that the one-year compliance period expired on 31 October 2026. The Regulations require an applicable controller/processor licence or permit, approved consent mechanisms, defined retention, security controls, records, and permissions for cross-border transfers. Confirm the exact application to the operator and each processing flow with Egyptian counsel and the Personal Data Protection Center (PDPC).

## Stop/go gates

### Gate A — Legal operator and business activity (BLOCKER)
- Confirm whether the operator will remain a natural person or establish a registered Egyptian entity.
- Obtain written Egyptian legal advice on whether the planned job-board functions amount to regulated recruitment, employment mediation, placement, or another activity requiring a licence/approval.
- Until clarified, market the product only as a vacancy-discovery and career-information technology service; do not promise placement, recruitment, or hiring.
- Do not represent the project as a company, licensed agency, government partner, or authorised NAV/Jobnet/France Travail partner without documentary proof.

### Gate B — Personal data permissions (BLOCKER)
- Map controller/processor roles and every personal-data field.
- Confirm the required PDPC controller/processor licence or permit for the actual operator.
- Confirm approval requirements for consent mechanisms and any sensitive-data processing.
- Maintain consent evidence, purpose, timestamp, notice version, and withdrawal history.
- Set a lawful retention schedule and tested erasure workflow.
- Appoint any required data-protection officer/representative and complete regulator requirements.

### Gate C — Cross-border data (BLOCKER)
- Confirm Supabase project region, backups, Vercel hosting/logs, Cloudflare AI region, Gemini processing, Gmail/support, analytics, and AdSense data flows.
- Identify every country in which personal data is stored, accessed, backed up, or processed.
- Obtain required Egyptian cross-border transfer permissions and safeguards before enabling those flows.
- Do not assume user consent alone cures a missing statutory permit.
- Review GDPR/UK GDPR/Swiss requirements if deliberately targeting people in those jurisdictions.

### Gate D — Job-source permissions (BLOCKER PER SOURCE)
Maintain a source evidence record containing:
- official terms/licence URL and date checked;
- permitted commercial use, caching, display, attribution, and deep-link rules;
- API key/token and authentication conditions;
- permission/approval email or contract where required;
- expiry, withdrawal, and takedown process;
- last successful technical test and freshness metrics.

Do not scrape, bypass access controls, or use a public endpoint as proof of republication rights. Keep approval-required and discovery sources disabled. NAV consumer-feed access is not granted until NAV confirms registration and issues a token. Do not start ingestion before the token and exact permitted scope are confirmed.

### Gate E — Product, advertising, and payments (BLOCKER BEFORE ENABLEMENT)
- Publish reviewed Terms, Privacy Notice, Cookie/Consent Notice, and contact/legal identity details.
- Implement a consent management platform compliant with Google requirements where AdSense is used in EEA, UK, or Switzerland.
- Keep non-essential cookies and personalised ads off until consent where required.
- Do not send direct marketing without the required permission and opt-out controls.
- Do not enable paid subscriptions until price, tax, billing, cancellation, refund, payment-provider, and consumer disclosures are reviewed.
- Clearly distinguish ads/sponsored results from organic jobs.

## Operational controls to implement
1. Add a source allowlist: only active/connected sources with documented permission can be queried.
2. Add automated status/expiry processing and a deletion queue for withdrawn listings.
3. Keep source provenance and original apply URL on every job record and rendered result.
4. Add a public report/takedown email and response workflow.
5. Keep a privacy request workflow for access, correction, deletion, objection, and consent withdrawal.
6. Keep a vendor/subprocessor register and data-processing agreements.
7. Ensure AI prompts contain only the minimum necessary data; do not send full CVs unless essential and explicitly requested.
8. Keep secrets in managed secret storage, never source code or client-side JavaScript.
9. Keep audit logs for source permission changes, consent, deletion, access, and incidents.
10. Conduct periodic access/security review and incident-response exercises.

## Evidence and official/legal sources to verify with counsel
- Egypt PDPL Law No. 151 of 2020 and Executive Regulations, Decree No. 816 of 2025.
- PDPC licensing/permit portal and current forms/guidelines.
- Egypt Consumer Protection Law No. 181 of 2018 and e-commerce rules.
- Applicable employment/recruitment legislation and licensing rules.
- GDPR Article 3 territorial scope if EU/EEA users are targeted.
- Google EU User Consent Policy and certified CMP requirements for AdSense.

## Immediate no-go items
- Do not describe this draft as a legal guarantee.
- Do not collect new CV/profile/account data through any flow whose required licence/permit and transfer basis have not been confirmed.
- Do not activate unapproved sources or claim NAV access has been granted.
- Do not enable personalised ads, email marketing, or paid checkout until their specific requirements are satisfied.
- Do not delete existing user data indiscriminately; preserve user rights and legal retention obligations and obtain counsel's instructions for any suspension/deletion plan.

## Questions for Egyptian counsel / PDPC
1. Can the current independent natural-person operator lawfully run this global job-discovery platform, and which business/recruitment approvals are required?
2. Which PDPC licence/permit applies to account, CV, career-profile, saved-job, AI prompt, and support processing?
3. Which cross-border transfer licences/permits are required for the actual Supabase, Vercel, Cloudflare, Google, and advertising data flows?
4. What legal form, representative, DPO, contracts, notices, retention periods, and consent mechanisms are required?
5. Can the platform continue public job listing search while user accounts and personal-data features are paused pending approvals?
