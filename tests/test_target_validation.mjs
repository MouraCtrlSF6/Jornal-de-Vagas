import assert from 'node:assert/strict';
import { test } from 'node:test';
import { callWithValidatedTarget } from '../scripts/target_validation.mjs';

function clientFor(inspection) {
  const calls = [];
  return { calls, async callTool(request) {
    calls.push(request);
    return request.name === 'browser_evaluate' ? inspection
      : { content: [{ type: 'text', text: 'ação executada' }], structuredContent: { original: true } };
  } };
}
function state(visible = true, enabled = true) {
  return { content: [{ type: 'text', text: '### Result\n' + JSON.stringify({ visible, enabled, tag: 'input', label: 'Cargo' }) }] };
}

for (const name of ['browser_click', 'browser_type', 'browser_select_option']) {
  test(name + ' valida o alvo antes da ação e preserva o resultado', async () => {
    const client = clientFor(state());
    const request = { name, arguments: { target: '#cargo', text: 'developer' } };
    const result = await callWithValidatedTarget(client, request);
    assert.equal(client.calls[0].name, 'browser_evaluate');
    assert.equal(client.calls[0].arguments.target, '#cargo');
    assert.deepEqual(client.calls[1], request);
    assert.equal(result.structuredContent.original, true);
    assert.equal(result.structuredContent.targetValidation.ok, true);
  });
}

for (const reason of ['alvo ausente', 'alvo ambíguo']) {
  test(reason + ' impede a ação, sem escolher outro elemento', async () => {
    const inspection = { isError: true, content: [{ type: 'text', text: reason }] };
    const client = clientFor(inspection);
    const result = await callWithValidatedTarget(client, { name: 'browser_type', arguments: { target: 'input', text: 'developer' } });
    assert.equal(client.calls.length, 1);
    assert.equal(result.isError, true);
    assert.deepEqual(result.content, inspection.content);
    assert.equal(result.structuredContent.targetValidation.ok, false);
  });
}

for (const [name, visible, enabled] of [['invisível', false, true], ['desabilitado', true, false]]) {
  test('alvo ' + name + ' impede a ação', async () => {
    const client = clientFor(state(visible, enabled));
    const result = await callWithValidatedTarget(client, { name: 'browser_click', arguments: { target: '#buscar' } });
    assert.equal(client.calls.length, 1);
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent.targetValidation.ok, false);
  });
}

test('outras ferramentas mantêm o fluxo existente', async () => {
  const client = clientFor(state());
  const request = { name: 'browser_snapshot', arguments: {} };
  await callWithValidatedTarget(client, request);
  assert.deepEqual(client.calls, [request]);
});
