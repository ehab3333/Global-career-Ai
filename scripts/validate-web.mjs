import { access, readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/css/app.css', import.meta.url), 'utf8');
const runtimePaths = ['../assets/js/theme.js', '../assets/js/translations-data.js', '../assets/js/translations.js', '../assets/js/app.js', '../assets/js/install.js'];
const runtimeNames = ['theme.js', 'translations-data.js', 'translations.js', 'app.js', 'install.js'];
const runtimeSources = await Promise.all(runtimePaths.map(path => readFile(new URL(path, import.meta.url), 'utf8')));
let checked = 0;
let cursor = 0;
let blockNumber = 0;
const inlineSources = [];

while (true) {
  const open = html.indexOf('<script', cursor);
  if (open < 0) break;
  const tagEnd = html.indexOf('>', open);
  const close = html.indexOf('</script>', tagEnd + 1);
  if (tagEnd < 0 || close < 0) throw new Error('Malformed script tag in index.html.');

  blockNumber += 1;
  const attributes = html.slice(open + 7, tagEnd);
  const source = html.slice(tagEnd + 1, close);
  const normalizedAttributes = attributes.toLowerCase();
  const typeMatch = attributes.match(/type *= *["']?([^"' >]+)/i);
  const type = typeMatch?.[1]?.toLowerCase();

  if (!normalizedAttributes.includes('src=') && source.trim() &&
      (!type || ['text/javascript', 'application/javascript', 'module'].includes(type))) {
    try {
      new vm.Script(source, { filename: 'index.html:inline-script-' + blockNumber });
      inlineSources.push(source);
      checked += 1;
    } catch (error) {
      console.error('Inline script ' + blockNumber + ' failed syntax validation: ' + error.message);
      process.exitCode = 1;
    }
  }
  cursor = close + 9;
}

for (let i = 0; i < runtimeSources.length; i++) {
  try {
    new vm.Script(runtimeSources[i], { filename: runtimeNames[i] });
    checked += 1;
  } catch (error) {
    console.error(runtimeNames[i] + ' failed syntax validation: ' + error.message);
    process.exitCode = 1;
  }
}

if (!html.includes('href="/assets/css/app.css"')) throw new Error('Missing canonical shared stylesheet link.');
for (const path of ['/assets/js/theme.js', '/assets/js/translations-data.js', '/assets/js/translations.js', '/assets/js/app.js', '/assets/js/install.js']) {
  if (!html.includes('src="' + path + '"')) throw new Error('Missing canonical runtime asset: ' + path);
}
if ((html.match(/<script[^>]+src=["']https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\.117\.2["']/gi) || []).length !== 1) {
  throw new Error('Expected exactly one primary Supabase SDK script request.');
}
if ((html.match(/https:\/\/unpkg\.com\/@supabase\/supabase-js@2\.117\.2/g) || []).length !== 1) {
  throw new Error('Expected one conditional Supabase SDK fallback URL.');
}
if (/<style\b/i.test(html)) throw new Error('Runtime CSS must live in assets/css/app.css.');
if (!css.trim()) throw new Error('Canonical stylesheet is empty.');
const cssWithoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
let braceDepth = 0;
for (const char of cssWithoutComments) {
  if (char === '{') braceDepth++;
  if (char === '}') braceDepth--;
  if (braceDepth < 0) throw new Error('Canonical stylesheet has an unmatched closing brace.');
}
if (braceDepth !== 0) throw new Error('Canonical stylesheet has unbalanced braces.');

const allJavaScript = runtimeSources.concat(inlineSources).join('\n');
if (!html.includes('id="workMode"')) throw new Error('The independent job work-mode filter is missing.');
if (!html.includes('Germany; France; UAE')) throw new Error('The multi-country search hint is missing.');

const countryOptionsStart = html.indexOf('<datalist id="countryOptions">');
const countryOptionsEnd = html.indexOf('</datalist>', countryOptionsStart);
const countryOptions = countryOptionsStart >= 0 && countryOptionsEnd > countryOptionsStart
  ? html.slice(countryOptionsStart, countryOptionsEnd)
  : '';
if (countryOptions.includes('<option value="Remote">') || countryOptions.includes('<option value="Worldwide">')) {
  throw new Error('Remote and Worldwide must not be represented as countries.');
}

const searchEngineSource = await readFile(new URL('../supabase/functions/smooth-endpoint/index.ts', import.meta.url), 'utf8');
if (!searchEngineSource.includes('requestedCountries = String(country ?? "").split(/[;|]/)')) {
  throw new Error('Backend multi-country matching is missing.');
}
if (!searchEngineSource.includes('canonicalLocationParts') ||
    !searchEngineSource.includes('locationParts.filter') ||
    !searchEngineSource.includes('canonicalLocationParts.join("|")')) {
  throw new Error('Cross-source deduplication must preserve city-level location distinctions.');
}
if (!searchEngineSource.includes('seenListingIdentities')) {
  throw new Error('Search deduplication must retain source-native listing identity checks.');
}

const employerSearchSource = runtimeSources.find(source => source.includes('async function searchJobs(')) || '';
const appSource = employerSearchSource;
if (!employerSearchSource.includes('descriptionScore') ||
    !employerSearchSource.includes('descriptionTokens')) {
  throw new Error('Verified employer job search must consider description evidence at a lower relevance weight.');
}
if (appSource.includes('Limited visitor preview is active')) {
  throw new Error('Guest preview messaging must not imply that registration unlocks search results.');
}
if (!appSource.includes('lastSearchDiagnostics=searchResponses.flatMap') ||
    !appSource.includes('Registration does not change these search results')) {
  throw new Error('Zero-result search diagnostics and guest messaging are missing.');
}
if (!searchEngineSource.includes('const descriptionAlias = aliases.find') ||
    !searchEngineSource.includes('const descriptionHits = terms.filter')) {
  throw new Error('Backend role matching must include lower-weight description evidence.');
}
if (!searchEngineSource.includes('freshness_checked_at') ||
    !searchEngineSource.includes('source_published_at.is.null,last_seen_at.gte.') ||
    !searchEngineSource.includes('publication date to the user') ||
    !searchEngineSource.includes('recently_verified_date_unknown')) {
  throw new Error('Cached jobs with unknown publication dates must use recent last-seen freshness without inventing a publication date.');
}
if (!employerSearchSource.includes('selectedCountries.length>5') ||
    !employerSearchSource.includes('searchPayloads=selectedCountries.length>1')) {
  throw new Error('Frontend multi-country fan-out and its bounded query count are missing.');
}

for (const marker of ['work_mode', 'relevance_score', '__searchScore', 'jobMatchesWorkMode']) {
  if (!runtimeSources.some(source => source.includes(marker))) throw new Error('Missing unified job-search behavior: ' + marker);
}
const requiredIntegrationMarkers = [
  'function hasAIConsent(action)',
  'async function generateAITool(action,jobId,button,statusBox)',
  'async function generateStandaloneAI(action,buttonId)',
  'aiStatus',
  'aria-busy',
  'Unified responsive and interaction consistency',
  'id="aiCoverConsent"',
  'id="aiInterviewConsent"',
  'id="aiCvConsent"'
];
for (const marker of requiredIntegrationMarkers) {
  const source = marker.startsWith('id=') ? html : marker === 'Unified responsive and interaction consistency' ? css : allJavaScript;
  if (!source.includes(marker)) throw new Error('Missing required integration feature: ' + marker);
}
if (allJavaScript.includes('document.querySelectorAll(".ai-button").forEach(b=>b.disabled=true)')) {
  throw new Error('A single AI action must not disable every job-card AI button.');
}

for (const functionName of ['renderJobsPagination', 'changeJobsPageSize']) {
  const count = (allJavaScript.match(new RegExp('function ' + functionName + '\\s*\\(', 'g')) || []).length;
  if (count !== 1) throw new Error('Expected one definition of ' + functionName + ', found ' + count);
}

const staticIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicateIds = staticIds.filter((id, index) => staticIds.indexOf(id) !== index);
if (duplicateIds.length) throw new Error('Duplicate HTML id values: ' + [...new Set(duplicateIds)].join(', '));

const declaredFunctions = [...allJavaScript.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(match => match[1]);
const functionCounts = new Map();
for (const name of declaredFunctions) functionCounts.set(name, (functionCounts.get(name) || 0) + 1);
const duplicateFunctions = [...functionCounts].filter(([, count]) => count > 1).map(([name]) => name);
if (duplicateFunctions.length) throw new Error('Duplicate function declarations: ' + duplicateFunctions.join(', '));

if (html.includes('pagead.googlesyndication.com/pagead/js/adsbygoogle.js')) {
  throw new Error('AdSense must remain disabled until the certified CMP and consent flow are configured.');
}
if (!html.includes('href="/terms.html"') || !html.includes('href="/privacy.html"')) {
  throw new Error('Signup must link to the published Terms and Privacy pages.');
}
if (html.includes('terms_version:"1.1-draft"') || html.includes('privacy_notice_version:"draft-2026-12-03"')) {
  throw new Error('Signup consent metadata must not reference draft policy versions.');
}

for (const stalePath of ['../test', '../index-v2.html', '../index (3).html']) {
  try {
    await access(new URL(stalePath, import.meta.url));
    throw new Error('Obsolete duplicate app file still exists: ' + stalePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const functionRoot = new URL('../supabase/functions/', import.meta.url);
const functionDirs = await readdir(functionRoot, { withFileTypes: true });
const functionNames = [];
for (const entry of functionDirs) {
  if (!entry.isDirectory()) continue;
  try {
    await access(new URL('../supabase/functions/' + entry.name + '/index.ts', import.meta.url));
    functionNames.push(entry.name);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
const expectedFunctions = [
  'admin-management','ai-career-tools','ai-job-match','create-billing-portal',
  'create-checkout-session','create-employer-billing-portal','create-employer-checkout-session',
  'employer-admin-review','employer-job-submit','hyper-handler','job-report-review',
  'smooth-endpoint','stripe-webhook'
];
functionNames.sort();
if (JSON.stringify(functionNames) !== JSON.stringify(expectedFunctions.slice().sort())) {
  throw new Error('Supabase runtime source inventory differs from the approved 13-function set: ' + functionNames.join(', '));
}

if (process.exitCode) process.exit(process.exitCode);
if (checked !== 6) throw new Error('Expected 6 JavaScript sources to validate, checked ' + checked + '.');
console.log('Validated ' + checked + ' JavaScript sources, shared CSS, unique UI identifiers/functions, and 13 Edge Function entrypoints.');
