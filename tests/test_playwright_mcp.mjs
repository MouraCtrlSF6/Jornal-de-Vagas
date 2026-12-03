import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { inspectControls, evaluationResult } from '../scripts/portal_controls.mjs';

const server = createServer(async (request, response) => {
  if (!['/careers.html', '/details.html'].includes(request.url)) {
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
  const inventory = evaluationResult(await call('browser_evaluate', { function: inspectControls }));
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
} finally {
  await client.close();
  server.close();
}
