import { evaluationResult } from './portal_controls.mjs';

const TARGETED_ACTIONS = new Set(['browser_click', 'browser_type', 'browser_select_option']);

// Resolving an element through MCP also checks uniqueness, including snapshot refs
// and Playwright selectors. This inspection never clicks or changes the element.
export const inspectTarget = `(element) => {
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return {
    visible: element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0
      && style.visibility !== 'hidden' && style.visibility !== 'collapse',
    enabled: !element.matches(':disabled') && !element.closest('[aria-disabled="true"]'),
    tag: element.tagName.toLowerCase(),
    label: element.getAttribute('aria-label')
      || Array.from(element.labels || []).map(label => label.innerText).join(' ')
      || element.innerText || ''
  };
}`;

export async function callWithValidatedTarget(client, request) {
  if (!TARGETED_ACTIONS.has(request.name)) return client.callTool(request);
  const target = request.arguments.target;
  const inspected = await client.callTool({
    name: 'browser_evaluate',
    arguments: { target, function: inspectTarget },
  });
  if (inspected.isError) return {
    ...inspected,
    structuredContent: { ...inspected.structuredContent, targetValidation: { target, ok: false } },
  };
  const state = evaluationResult(inspected);
  const validation = { target, ...state, ok: state.visible && state.enabled };
  if (!validation.ok) return {
    isError: true,
    content: [{ type: 'text', text: 'Alvo não está visível ou habilitado. Obtenha um snapshot atual e confira o controle antes de interagir.' }],
    structuredContent: { targetValidation: validation },
  };
  const result = await client.callTool(request);
  return { ...result, structuredContent: { ...result.structuredContent, targetValidation: validation } };
}
