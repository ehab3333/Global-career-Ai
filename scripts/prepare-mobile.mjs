import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const outputDir = resolve(root, 'www');
const staticFiles = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'offline.html',
  'privacy.html',
  'terms.html',
  'about.html',
  'contact.html',
  'pricing.html'
];
const staticDirectories = ['assets', 'icons'];

for (const file of staticFiles) await readFile(resolve(root, file));
await readFile(resolve(root, 'assets/css/app.css'));
await readFile(resolve(root, 'assets/js/app.js'));
await readFile(resolve(root, 'icons/icon-192.png'));

const rootFiles = await readdir(root);
const duplicateIndexFiles = rootFiles.filter(name => /^index.*[.]html$/i.test(name) && name !== 'index.html');
if (duplicateIndexFiles.length) {
  throw new Error('Only index.html is allowed as the root app entrypoint: ' + duplicateIndexFiles.join(', '));
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
for (const file of staticFiles) {
  await copyFile(resolve(root, file), resolve(outputDir, file));
}
for (const directory of staticDirectories) {
  await cp(resolve(root, directory), resolve(outputDir, directory), { recursive: true });
}

const packageInfo = {
  app: 'Global Career AI',
  source: 'index.html + assets/',
  generated: 'www/',
  note: 'Generated bundle. Do not edit directly.'
};
await writeFile(resolve(outputDir, 'mobile-build-info.json'), JSON.stringify(packageInfo, null, 2) + '\n');
console.log('Prepared complete mobile web bundle from the canonical web source.');
