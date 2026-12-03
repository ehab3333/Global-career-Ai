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

if (process.exitCode) process.exit(process.exitCode);
if (checked === 0) throw new Error('No inline JavaScript blocks were validated.');
console.log(`Validated ${checked} inline JavaScript block(s).`);
