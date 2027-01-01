// Run in a clean Node 24 build workspace. Never starts a server or applies schema changes.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const env = {
  ...process.env,
  ONNXRUNTIME_NODE_INSTALL: 'skip',
  MONGOMS_DISABLE_POSTINSTALL: '1',
  VITE_API_URL: '/api/v1',
};
const npm = (dir, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: path.resolve(__dirname, '..', dir),
    env,
    stdio: 'inherit',
  });
npm('frontend', 'ci', '--include=dev');
npm('frontend', 'run', 'build');
npm('backend', 'ci', '--omit=dev');
npm('backend', 'run', 'model');
for (const dir of ['frontend', 'backend']) npm(dir, 'audit', '--omit=dev', '--audit-level=high');
const assets = path.resolve(__dirname, '../frontend/dist/assets');
for (const name of fs.readdirSync(assets)) {
  if (
    name.endsWith('.js') &&
    fs.readFileSync(path.join(assets, name), 'utf8').includes('http://localhost:5000/api/v1')
  )
    throw Error('Production client still points at the development API');
}
