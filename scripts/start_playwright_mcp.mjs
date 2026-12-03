import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = [
  fileURLToPath(new URL('../node_modules/@playwright/mcp/cli.js', import.meta.url)),
  '--headless', '--executable-path', '/usr/bin/chromium', '--no-sandbox',
  '--isolated',
  '--output-dir', '/tmp/jornal-playwright-output',
];
if (!process.argv.includes('--stdio')) {
  args.push('--shared-browser-context', '--port', '8931', '--host', '127.0.0.1');
}
// Chromium does not read HTTP(S)_PROXY itself. Preserve the managed proxy.
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY;
if (proxy) args.push('--proxy-server', proxy, '--proxy-bypass', '127.0.0.1,localhost');
const server = spawn(process.execPath, args, {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: '/tmp/jornal-playwright-browsers',
    XDG_CACHE_HOME: '/tmp/jornal-playwright-cache' },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', code => process.exit(code ?? 1));
