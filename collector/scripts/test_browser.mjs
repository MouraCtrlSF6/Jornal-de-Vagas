import { spawn } from 'node:child_process';
import { withDisplay } from '../src/runtime.js';
const execute = () => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--project=chromium'], { stdio: 'inherit' });
  child.on('error', reject);
  child.on('close', code => { process.exitCode = code ?? 1; resolve(); });
});
if (process.platform === 'win32') await execute();
else await withDisplay(execute);
