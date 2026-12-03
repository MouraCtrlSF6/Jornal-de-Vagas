import assert from 'node:assert/strict';
import { test } from 'node:test';
import { navigateWithRetry } from '../scripts/navigation_retry.mjs';

const URL = 'https://portal.example/jobs?level=senior&remote=true';

function mockMcp(statuses) {
  const calls = [];
  let current = -1;
  const client = {
    async callTool(request) {
      calls.push(request);
      if (request.name === 'browser_navigate') {
        current++;
        return { content: [{ type: 'text', text: 'snapshot' }], structuredContent: { original: true } };
      }
      assert.equal(request.name, 'browser_evaluate');
      assert.ok(request.arguments.function.includes("getEntriesByType('navigation')"));
      return { content: [{ type: 'text', text: '### Result\n' + JSON.stringify(statuses[current]) + '\n### Ran Playwright code\n' }] };
    },
  };
  return { client, calls };
}

for (const { name, statuses, waits } of [
  { name: '200 encerra na primeira tentativa', statuses: [200], waits: [] },
  { name: '503 seguido de 200 recupera após 15 segundos', statuses: [503, 200], waits: [15_000] },
  { name: 'duas respostas 503 e depois 200 usam três tentativas', statuses: [503, 503, 200], waits: [15_000, 15_000] },
  { name: '503 persistente encerra após a terceira tentativa', statuses: [503, 503, 503], waits: [15_000, 15_000] },
]) {
  test(name, async () => {
    const { client, calls } = mockMcp(statuses);
    const actualWaits = [];
    const output = await navigateWithRetry(client, URL, { wait: async ms => actualWaits.push(ms) });
    assert.equal(output.status, statuses.at(-1));
    assert.equal(output.attempts, statuses.length);
    assert.deepEqual(actualWaits, waits);
    assert.deepEqual(calls.filter(c => c.name === 'browser_navigate').map(c => c.arguments.url), statuses.map(() => URL));
    assert.equal(output.result.structuredContent.original, true);
    const meta = output.result.structuredContent.navigation;
    assert.deepEqual(meta.attemptLog.map(a => a.status), statuses);
    assert.equal(meta.attempts, statuses.length);
    assert.ok(meta.attemptLog.every(a => a.durationMs >= 0));
    assert.equal(Boolean(output.result.isError), statuses.at(-1) === 503);
    if (output.result.isError) assert.match(output.result.content.at(-1).text, /503.*3 tentativas/);
  });
}

test('outros códigos HTTP não recebem retry', async () => {
  for (const status of [201, 403, 404, 429, 500, 502, 504]) {
    const { client, calls } = mockMcp([status]);
    const output = await navigateWithRetry(client, URL, { wait: async () => assert.fail('Espera indevida') });
    assert.equal(output.status, status);
    assert.equal(output.attempts, 1);
    assert.equal(calls.filter(c => c.name === 'browser_navigate').length, 1);
  }
});

test('erro retornado pela ferramenta MCP não recebe retry', async () => {
  const original = { isError: true, content: [{ type: 'text', text: 'Navigation failed' }] };
  let calls = 0;
  const output = await navigateWithRetry({ async callTool(request) {
    calls++;
    assert.equal(request.name, 'browser_navigate');
    return original;
  } }, URL, { wait: async () => assert.fail('Espera indevida') });
  assert.equal(calls, 1);
  assert.equal(output.status, null);
  assert.equal(output.result.isError, true);
  assert.deepEqual(output.result.content, original.content);
});

test('falha no transporte MCP é propagada sem retry', async () => {
  const failure = new Error('MCP transport disconnected');
  let calls = 0;
  await assert.rejects(navigateWithRetry({ async callTool() {
    calls++;
    throw failure;
  } }, URL, { wait: async () => assert.fail('Espera indevida') }), error => error === failure);
  assert.equal(calls, 1);
});
