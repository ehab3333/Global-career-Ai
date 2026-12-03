import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const blocks = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
let checked = 0;

for (let index = 0; index < blocks.length; index += 1) {
  const attributes = blocks[index][1] || '';
  const source = blocks[index][2] || '';
  if (/\\bsrc\\s*=/.test(attributes) || !source.trim()) continue;
  const type = attributes.match(/\\btype\\s*=\\s*["']?([^"'\\s>]+)/i)?.[1]?.toLowerCase();
  if (type && !['text/javascript', 'application/javascript', 'module'].includes(type)) continue;
  try {
    new vm.Script(source, { filename: `index.html:inline-script-${index + 1}` });
    checked += 1;
  } catch (error) {
    console.error(`Inline script ${index + 1} failed syntax validation: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.exitCode) process.exit(process.exitCode);
if (checked === 0) throw new Error('No inline JavaScript blocks were validated.');
console.log(`Validated ${checked} inline JavaScript block(s).`);
