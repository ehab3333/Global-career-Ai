import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

for (const platform of ['android', 'ios']) {
  if (!existsSync(platform)) {
    console.log(`Generating Capacitor ${platform} project...`);
    run(npx, ['cap', 'add', platform]);
  } else {
    console.log(`Capacitor ${platform} project already exists; keeping it.`);
  }
}
run(npm, ['run', 'mobile:sync']);
console.log('Android and iOS projects are prepared and synced.');
