import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
let cursor = 0;
let checked = 0;
let blockNumber = 0;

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
      new vm.Script(source, { filename: `index.html:inline-script-${blockNumber}` });
      checked += 1;
    } catch (error) {
      console.error(`Inline script ${blockNumber} failed syntax validation: ${error.message}`);
      process.exitCode = 1;
    }
  }
  cursor = close + 9;
}

// Release safety checks: do not load advertising technology before a certified CMP is configured.
if (html.includes('pagead.googlesyndication.com/pagead/js/adsbygoogle.js')) {
  throw new Error('AdSense must remain disabled until the certified CMP and consent flow are configured.');
}
if (!html.includes('href="/terms.html"') || !html.includes('href="/privacy.html"')) {
  throw new Error('Signup must link to the published Terms and Privacy pages.');
}
if (html.includes('terms_version:"1.1-draft"') || html.includes('privacy_notice_version:"draft-2026-12-03"')) {
  throw new Error('Signup consent metadata must not reference draft policy versions.');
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
  if (!html.includes(marker)) throw new Error('Missing required integration feature: ' + marker);
}
if (html.includes('document.querySelectorAll(".ai-button").forEach(b=>b.disabled=true)')) {
  throw new Error('A single AI action must not disable every job-card AI button.');
}


for (const functionName of ['renderJobsPagination', 'changeJobsPageSize']) {
  const count = (html.match(new RegExp('function ' + functionName + '\\s*\\(', 'g')) || []).length;
  if (count !== 1) throw new Error('Expected one definition of ' + functionName + ', found ' + count);
}


const staticIds = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicateIds = staticIds.filter((id, index) => staticIds.indexOf(id) !== index);
if (duplicateIds.length) throw new Error('Duplicate HTML id values: ' + [...new Set(duplicateIds)].join(', '));
const declaredFunctions = [...html.matchAll(/\\bfunction\\s+([A-Za-z_$][\\w$]*)\\s*\\(/g)].map((match) => match[1]);
const functionCounts = new Map();
for (const name of declaredFunctions) functionCounts.set(name, (functionCounts.get(name) || 0) + 1);
const duplicateFunctions = [...functionCounts].filter(([, count]) => count > 1).map(([name]) => name);
if (duplicateFunctions.length) throw new Error('Duplicate function declarations: ' + duplicateFunctions.join(', '));

if (process.exitCode) process.exit(process.exitCode);
if (checked === 0) throw new Error('No inline JavaScript blocks were validated.');
console.log(`Validated ${checked} inline JavaScript block(s).`);
