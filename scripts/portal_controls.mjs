export const inspectControls = `() => JSON.stringify({
  url: location.href,
  title: document.title,
  controls: Array.from(document.querySelectorAll('input,select,button,a,[role="combobox"],[role="button"]'))
    .filter(el => el.getClientRects().length > 0)
    .map(el => {
      const attributeSelector = (node, attribute) => node.getAttribute(attribute)
        ? node.tagName.toLowerCase() + '[' + attribute + '=' + CSS.escape(node.getAttribute(attribute)) + ']' : null;
      const candidates = [el.id ? '#' + CSS.escape(el.id) : null,
        ...['data-testid', 'name', 'aria-label', 'placeholder', 'href', 'type'].map(attribute => attributeSelector(el, attribute))]
        .filter(Boolean);
      const container = el.parentElement?.closest('form,section,main,[role="list"],[role="search"]');
      const scopes = container ? [container.id ? '#' + CSS.escape(container.id) : null,
        ...['data-testid', 'aria-label', 'name'].map(attribute => attributeSelector(container, attribute))].filter(Boolean) : [];
      const selectors = [...scopes.flatMap(scope => candidates.map(candidate => scope + ' ' + candidate)), ...candidates]
        .filter(selector => document.querySelectorAll(selector).length === 1);
      return {
        tag: el.tagName.toLowerCase(), role: el.getAttribute('role'),
        type: el.getAttribute('type'), id: el.id || null, name: el.getAttribute('name'),
        label: el.getAttribute('aria-label') || Array.from(el.labels || []).map(l => l.innerText).join(' ') || el.innerText || '',
        placeholder: el.getAttribute('placeholder'),
        href: el.tagName === 'A' ? el.href : null,
        options: el.tagName === 'SELECT' ? Array.from(el.options).map(o => ({value:o.value,label:o.text})) : null,
        selector: selectors[0] || null,
        context: container ? {
          tag: container.tagName.toLowerCase(), id: container.id || null,
          role: container.getAttribute('role'), label: container.getAttribute('aria-label'),
          heading: container.querySelector('h1,h2,h3,h4')?.innerText || null
        } : null
      };
    })
})`;

export function evaluationResult(result) {
  if (result.isError) throw new Error(JSON.stringify(result));
  const text = result.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
  const match = text.match(/### Result\n([\s\S]*?)(?=\n### |$)/);
  if (!match) throw new Error('MCP não retornou JSON: ' + text);
  return JSON.parse(match[1]);
}
