# Global Career AI — Privacy Notice (Legal Review Draft)

**Version:** 0.1 — NOT APPROVED FOR PUBLICATION  
**Prepared:** 3 December 2026  
**Website:** https://global-career-ai.vercel.app/  
**Privacy contact:** careeraiglobal@gmail.com

> **Do not publish or rely on this notice until the operator has verified every data flow, completed the required Egyptian Personal Data Protection Center licensing/permit process, obtained any required cross-border transfer permission, and had this notice reviewed by qualified counsel.** This draft contains categories of processing that may be enabled in the product; the operator must remove anything not actually collected and add every actual vendor, purpose, country, and retention period. A policy cannot legalise processing that lacks a required licence, permit, consent, or other legal basis.

## 1. Who is responsible

Global Career AI is currently an independently operated digital project. It is not represented as an incorporated company. The natural person or legal entity legally responsible for the Service, its formal address, and any required registration details must be confirmed and disclosed before this notice is published. For privacy questions, contact careeraiglobal@gmail.com.

The operator's legal role (controller, processor, or both) must be determined for each processing activity under applicable law. This notice does not itself establish that role or confer regulatory authorisation.

## 2. Personal data that may be processed

Depending on the feature used and only after the required permissions are in place, the Service may process:
- **Account data:** email address, authentication identifiers, account status, and security logs.
- **Career profile data:** target role, industry, specialty, experience, skills, preferred location, languages, and other details the user chooses to provide.
- **CV and application content:** text extracted locally from a CV/document for user review, profile details, saved vacancies, application-tracker entries, and AI prompts or outputs.
- **Usage and technical data:** search terms, feature usage, timestamps, IP/device/browser information, diagnostics, and security events, to the extent collected by hosting, analytics, or security providers.
- **Guest-search abuse prevention:** for visitors using public job search, the Edge Function derives a keyed SHA-256 pseudonymous identifier from the request IP address and stores that identifier with short-window request counters (8 searches per minute and 60 per hour per IP). The rate-limit table does not store the raw IP address. Stale counter records are eligible for opportunistic deletion after 48 hours. Hosting and security providers may separately process IP addresses in their own logs under their documented settings.
- **Consent and preference records:** records of privacy, cookie, advertising, AI-processing, and communication preferences where applicable.
- **Support communications:** information included in messages sent to the support contact.

Do not submit sensitive personal data, children's data, identity documents, health information, or information about another person unless the Service expressly supports it and all required legal approvals and safeguards are in place.

## 3. Purposes

If legally authorised, data may be used only for specified purposes such as:
- creating and securing an account;
- delivering job search, saved-job, and application-tracking functions requested by the user;
- generating user-requested AI drafts or career guidance;
- responding to support, privacy, correction, or removal requests;
- preventing fraud, abuse, and security incidents;
- meeting legal obligations and maintaining required compliance records;
- operating advertising or subscriptions only where those features are enabled and the relevant disclosures, permissions, and consents have been obtained.

We must not repurpose profile or CV data for unrelated marketing, sell it, or disclose it to employers for recruitment without a separate valid basis and clear user action.

## 4. AI processing and service providers

When a user requests an AI feature, relevant prompt and career-profile information may be sent to the AI provider configured for that feature. The current technical design has referenced Cloudflare Workers AI and Google Gemini as possible providers/fallbacks. The operator must verify which provider actually receives each request, the exact data fields transmitted, the provider's retention/training terms, processing location, contractual role, and transfer safeguards before enabling the feature.

The Service infrastructure has referenced Supabase and Vercel. The operator must confirm the actual project region, hosting/logging locations, subprocessors, contractual terms, and any international data transfers. A service provider's general availability or privacy statement is not a substitute for the required Egyptian authorisation.

Advertising technology, including Google AdSense, may process device identifiers, cookie/local-storage data, IP address, and ad interaction data if advertising is enabled. The actual ad partners and purposes must be disclosed in the consent flow and vendor list. Non-essential advertising cookies and personalised advertising must remain off until valid consent is obtained where required.

## 5. Legal basis, consent, and regulatory permissions

The operator must document the applicable legal basis for each purpose. Where consent is required, it must be specific, informed, freely given, recorded, and withdrawable. Access to a service must not be conditioned on consent to unrelated marketing or optional personalised advertising.

For processing subject to Egypt's Personal Data Protection Law No. 151 of 2020 and its Executive Regulations (Ministerial Decree No. 816 of 2025), the operator must obtain the applicable controller/processor licence or permit and any required approvals for consent mechanisms, processing, and cross-border transfer before the relevant activity begins. This notice does not replace those approvals.

If the GDPR or another foreign privacy law applies because the Service targets people in that jurisdiction or monitors their behaviour, additional disclosures, lawful bases, rights, representative/other obligations, and transfer safeguards may apply.

## 6. International transfers

The operator must map every country where personal data is collected, accessed, stored, backed up, or processed, including by hosting, database, AI, email, analytics, and advertising providers. No transfer or remote access should be enabled where a required licence, permit, consent, or safeguard is missing. The exact countries, providers, and safeguards must be listed here after legal and technical verification.

## 7. Retention

Data must be retained only for a documented period necessary for the stated purpose and any mandatory legal retention. Before publication, the operator must approve a retention schedule for:
- account and authentication records;
- career profiles and CV/application content;
- AI prompts and outputs;
- security and diagnostic logs;
- consent and preference records;
- support and complaint records;
- backups and deletion propagation.

A user-facing deletion request process must be implemented and tested. Deletion from the primary database may not immediately remove legally retained records or backups; any exception and deletion timetable must be accurately disclosed.

## 8. Security

The operator must implement and periodically test proportionate technical and organisational measures, including least-privilege access, secret management, encryption in transit, secure authentication, backups, access logging, vulnerability management, incident response, and vendor review. No security measure can guarantee absolute security.

## 9. User rights and requests

Subject to applicable law, users may have rights to be informed, access, correct, update, erase, restrict, object, withdraw consent, or complain to a competent authority. Requests may be sent to careeraiglobal@gmail.com. We may need to verify identity proportionately before acting. The operator must implement statutory response deadlines and maintain a request log.

## 10. Cookies and similar technologies

A separate Cookie and Consent Notice must identify each cookie/local-storage item, its provider, purpose, duration, and whether it is essential. Analytics, advertising, and personalised-ad technologies must be blocked until consent where required. Users must be able to change or withdraw choices as easily as they gave them.

## 11. Children

The Service is not designed for children. The operator must implement an age-appropriate access approach and must not knowingly collect or process children's personal data unless legally permitted and all required guardian-consent and regulatory safeguards are implemented.

## 12. Changes and contact

This notice must be updated when data flows, providers, countries, purposes, or legal requirements change. The effective date must be updated after the final review and publication.

Privacy contact: careeraiglobal@gmail.com  
Website: https://global-career-ai.vercel.app/


## 13. Job matching and external AI — important data-flow distinction

The purpose of career-profile processing is to help the user find relevant opportunities based on skills, experience, qualifications, preferences, and the role/location filters they choose. The Service is not intended to collect CVs or profile data for sale or unrelated marketing.

**Job sources do not automatically receive the user's personal profile.** The preferred technical design is to convert the user's chosen career criteria into non-identifying search terms and send only those terms to job-source APIs. The user's name, email, account ID, and full CV should not be sent to job boards or employers merely to search for vacancies.

If the user expressly requests an AI feature, the minimum relevant profile details or text needed for that task may be sent to the AI provider disclosed for that feature. The exact fields, provider, processing country, retention, and whether the provider uses prompts for model training must be verified and disclosed before activation. Where possible, remove direct identifiers and avoid sending a full CV when a limited skills/experience summary is sufficient.

A user's CV or profile is not sent to an employer by the act of searching or displaying a vacancy. It may be transmitted only when the user deliberately chooses to apply or expressly authorises a specific transfer. The user should be shown the destination and relevant third-party privacy information before that transfer.

## 14. Security incidents and data breaches

The operator must maintain an incident response process covering detection, containment, investigation, evidence preservation, risk assessment, remediation, and legally required notifications. Under the applicable Egyptian framework, the controller/processor may have to notify the Personal Data Protection Centre within 72 hours of becoming aware of a breach or violation and notify affected data subjects within the applicable statutory period. These deadlines and triggers must be confirmed against the official law and regulations and followed in practice; this notice does not replace them.

No consent checkbox or disclaimer removes statutory rights or excuses unlawful processing, negligent security, or a failure to notify. If a breach occurs, the operator will take the legally required steps and communicate material information to affected users as required.

## 15. Separate choices at registration

The registration interface should distinguish:
1. **Required Terms acceptance:** confirmation that the user has read and accepts the Terms of Use.
2. **Required privacy notice acknowledgement:** confirmation that the user has been shown the Privacy Notice. This acknowledgement is not a blanket waiver of rights.
3. **AI processing choice:** where required, a separate affirmative choice to send the minimum relevant profile/CV content to the named AI provider(s) for the requested AI feature.
4. **Optional analytics/advertising choice:** a separate optional consent for non-essential analytics, cookies, and personalised advertising where required.
5. **Optional marketing choice:** separate, unticked by default consent for promotional email or messages.

The actual consent mechanism must be reviewed and, where required, approved by the competent Egyptian authority before deployment. Each choice must be recorded with its notice version, purpose, timestamp, and withdrawal status.
