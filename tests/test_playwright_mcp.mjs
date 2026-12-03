import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { inspectControls, evaluationResult } from '../scripts/portal_controls.mjs';
import { navigateWithRetry } from '../scripts/navigation_retry.mjs';
import { callWithValidatedTarget } from '../scripts/target_validation.mjs';

const hits = new Map();
const server = createServer(async (request, response) => {
  hits.set(request.url, (hits.get(request.url) || 0) + 1);
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path.startsWith('/retry-')) {
    const status = path === '/retry-persistent' || path === '/retry-broken-image'
      || (path === '/retry-transient' && hits.get(request.url) <= 2) ? 503
      : path === '/retry-forbidden' ? 403 : 200;
    response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(status !== 200 ? 'upstream connect error'
      : path === '/retry-resource-page' ? '<html><body>Página válida<img src="/retry-broken-image"></body></html>'
      : await readFile(new URL('./fixtures/careers.html', import.meta.url)));
    return;
  }
  if (!['/careers.html', '/details.html', '/selector-controls.html'].includes(request.url)) {
    response.writeHead(404).end(); return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(await readFile(new URL('./fixtures' + request.url, import.meta.url)));
});
await new Promise(resolve => server.listen(8934, '127.0.0.1', resolve));
const client = new Client({ name: 'jornal-mcp-integration-test', version: '1.0.0' });
async function call(name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  assert.ok(!result.isError, JSON.stringify(result));
  return result;
}
try {
  await client.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:8931/mcp')));
  await call('browser_navigate', { url: 'http://127.0.0.1:8934/careers.html' });
  const inventory = JSON.parse(evaluationResult(await call('browser_evaluate', { function: inspectControls })));
  assert.ok(inventory.controls.some(c => c.selector === '#search' && c.label === 'Buscar cargo'));
  assert.ok(inventory.controls.some(c => c.id === 'level' && c.options.some(o => o.label === 'Sênior')));
  await call('browser_type', { target: '#search', text: 'Angular' });
  await call('browser_select_option', { target: '#level', values: ['Sênior'] });
  await call('browser_select_option', { target: '#mode', values: ['Remota'] });
  await call('browser_click', { target: 'button[type="submit"]' });
  const state = evaluationResult(await call('browser_evaluate', { function: '() => ({visible:!document.querySelector("#results").hidden,search:document.querySelector("#search").value,level:document.querySelector("#level").value})' }));
  assert.deepEqual(state, { visible: true, search: 'Angular', level: 'Sênior' });
  await call('browser_click', { target: 'a[href="details.html"]' });
  const description = evaluationResult(await call('browser_evaluate', { function: '() => document.body.innerText' }));
  assert.ok(description.includes('Angular profissional e TypeScript.'));
  assert.ok(description.includes('Desenvolver interfaces web.'));
  process.stdout.write('Playwright MCP: inventário, busca, filtros, botão e leitura dos detalhes aprovados em portal fictício local.\n');

  await call('browser_navigate', { url: 'http://127.0.0.1:8934/selector-controls.html' });
  const controls = JSON.parse(evaluationResult(await call('browser_evaluate', { function: inspectControls }))).controls;
  const scoped = controls.filter(c => c.placeholder === 'Search job title');
  assert.equal(scoped.length, 2);
  assert.deepEqual(scoped.map(c => c.context.heading), ['Exclusivas', 'Públicas']);
  assert.ok(scoped.every(c => c.selector?.startsWith('#' + c.context.id + ' ')));
  for (const target of ['input[placeholder="Search job title"]', '#name', '#disabled', '#hidden']) {
    const result = await callWithValidatedTarget(client, { name: 'browser_click', arguments: { target } });
    assert.equal(result.isError, true, target);
    assert.equal(result.structuredContent.targetValidation.ok, false);
  }
  let values = evaluationResult(await call('browser_evaluate', { function: '() => Array.from(document.querySelectorAll("input")).map(e=>e.value)' }));
  assert.ok(values.every(value => value === ''));
  for (const [index, control] of scoped.entries()) {
    const result = await callWithValidatedTarget(client, { name: 'browser_type', arguments: { target: control.selector, text: ['frontend', 'backend'][index] } });
    assert.ok(!result.isError, JSON.stringify(result));
  }
  const currentName = controls.find(c => c.placeholder === 'Search by job name');
  const typed = await callWithValidatedTarget(client, { name: 'browser_type', arguments: { target: currentName.selector, text: 'developer' } });
  assert.ok(!typed.isError);
  for (const label of ['Search jobs', 'Buscar']) {
    const control = controls.find(c => c.label === label);
    assert.ok(control?.selector, label);
    const result = await callWithValidatedTarget(client, { name: 'browser_click', arguments: { target: control.selector } });
    assert.ok(!result.isError, JSON.stringify(result));
  }
  values = evaluationResult(await call('browser_evaluate', { function: '() => Array.from(document.querySelectorAll("input")).map(e=>e.value)' }));
  assert.deepEqual(values, ['frontend', 'backend', 'developer', '']);
  const clicked = evaluationResult(await call('browser_evaluate', { function: '() => document.querySelectorAll("button[data-clicked=yes]").length' }));
  assert.equal(clicked, 2);
  process.stdout.write('Seletores MCP: campos duplicados separados por contexto, ID antigo recusado, busca por ícone identificada e alvos invisíveis/desabilitados recusados.\n');

  for (const scenario of [
    { path: '/retry-transient?scope=remote', statuses: [503, 503, 200], failed: false },
    { path: '/retry-persistent', statuses: [503, 503, 503], failed: true },
    { path: '/retry-forbidden', statuses: [403], failed: false },
    { path: '/retry-resource-page', statuses: [200], failed: false },
  ]) {
    const waits = [];
    const output = await navigateWithRetry(client, 'http://127.0.0.1:8934' + scenario.path,
      { wait: async ms => waits.push(ms) });
    assert.equal(output.status, scenario.statuses.at(-1));
    assert.equal(output.attempts, scenario.statuses.length);
    assert.equal(Boolean(output.result.isError), scenario.failed);
    assert.deepEqual(output.result.structuredContent.navigation.attemptLog.map(a => a.status), scenario.statuses);
    assert.deepEqual(waits, Array(scenario.statuses.length - 1).fill(15_000));
    assert.equal(hits.get(scenario.path), scenario.statuses.length);
  }
  assert.ok(hits.get('/retry-broken-image') >= 1, 'O recurso secundário deve realmente retornar 503');
  process.stdout.write('Retry MCP: recuperação 503→503→200, limite de 3 tentativas, 403 sem retry e recurso 503 com documento 200 aprovados.\n');

  const bridge = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../scripts/playwright_mcp.mjs', import.meta.url)), 'session'],
      { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
    child.stdin.end([
      { name: 'browser_navigate', arguments: { url: 'http://127.0.0.1:8934/retry-bridge-ok' } },
      { name: 'browser_type', arguments: { target: '#missing', text: 'não preencher' } },
      { name: 'browser_type', arguments: { target: '#search', text: 'developer' } },
    ].map(request => JSON.stringify(request)).join('\n') + '\n');
  });
  assert.equal(bridge.code, 0, bridge.stderr);
  const [result, rejected, accepted] = bridge.stdout.trim().split('\n').slice(1).map(line => JSON.parse(line));
  assert.equal(result.structuredContent.navigation.status, 200);
  assert.equal(result.structuredContent.navigation.attempts, 1);
  assert.equal(hits.get('/retry-bridge-ok'), 1);
  assert.equal(rejected.isError, true);
  assert.equal(rejected.structuredContent.targetValidation.ok, false);
  assert.ok(!accepted.isError);
  assert.equal(accepted.structuredContent.targetValidation.ok, true);
  process.stdout.write('Ponte CLI: metadados de retry e validação de alvo; sessão continua após alvo ausente.\n');
} finally {
  await client.close();
  server.close();
}
