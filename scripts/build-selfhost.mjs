import { spawnSync } from 'node:child_process';
// Empty public endpoint selects window.location.origin, overriding .env.production.
const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
  stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, VITE_SERVER_URL: '' },
});
process.exit(result.status ?? 1);
