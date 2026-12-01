// Launch the checkout containing this script; no feature-specific configuration.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
process.chdir(root);

function runNpm(command) {
  // Commands are fixed literals; no user input is interpolated into the shell.
  const result = spawnSync('cmd.exe', ['/d', '/s', '/c', command], {
    cwd: root, stdio: 'inherit', env: process.env,
  });
  if (result.error) console.error(result.error.message);
  if (result.error || result.status !== 0) process.exit(result.status || 1);
}

try {
  if (Number(process.versions.node.split('.')[0]) < 22) {
    throw new Error('Install Node.js 22 or newer to run this application.');
  }
  const fingerprint = crypto.createHash('sha256')
    .update(fs.readFileSync('package.json'))
    .update(fs.readFileSync('package-lock.json'))
    .update(process.version + process.platform + process.arch)
    .digest('hex');
  const stamp = path.join(root, 'node_modules', '.starter-dependencies');
  const previous = fs.existsSync(stamp) ? fs.readFileSync(stamp, 'utf8') : '';
  if (previous !== fingerprint || !fs.existsSync('node_modules/.bin/electron-forge.cmd')) {
    console.log('Installing dependencies for this version of the application...');
    runNpm('npm.cmd ci');
    fs.writeFileSync(stamp, fingerprint);
  }
  console.log('Starting Discord Activity. Keep this window open while using the app.');
  runNpm('npm.cmd start');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
