import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const source = resolve(root, 'index.html');
const outputDir = resolve(root, 'www');
const output = resolve(outputDir, 'index.html');

await readFile(source, 'utf8');
await mkdir(outputDir, { recursive: true });
await copyFile(source, output);

// Capacitor loads this bundled copy locally. The live site remains the source
// of truth; rerun this script before every native sync/build to include updates.
const packageInfo = {
  app: 'Global Career AI',
  source: 'index.html',
  generated: 'www/index.html',
  note: 'Generated file. Do not edit directly.'
};
await writeFile(resolve(outputDir, 'mobile-build-info.json'), JSON.stringify(packageInfo, null, 2) + '\n');
console.log('Prepared mobile web bundle from index.html');
