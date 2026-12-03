export const inspectControls = `() => ({
  url: location.href,
  title: document.title,
  controls: Array.from(document.querySelectorAll('input,select,button,a,[role="combobox"],[role="button"]'))
    .filter(el => el.getClientRects().length > 0)
    .map(el => ({
      tag: el.tagName.toLowerCase(), role: el.getAttribute('role'),
      type: el.getAttribute('type'), id: el.id || null, name: el.getAttribute('name'),
      label: el.getAttribute('aria-label') || Array.from(el.labels || []).map(l => l.innerText).join(' ') || el.innerText || '',
      placeholder: el.getAttribute('placeholder'),
      href: el.tagName === 'A' ? el.href : null,
      options: el.tagName === 'SELECT' ? Array.from(el.options).map(o => ({value:o.value,label:o.text})) : null,
      selector: el.id ? '#' + CSS.escape(el.id) : null
    }))
})`;

export function evaluationResult(result) {
  if (result.isError) throw new Error(JSON.stringify(result));
  const text = result.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
  const match = text.match(/### Result\n([\s\S]*?)(?=\n### |$)/);
  if (!match) throw new Error('MCP não retornou JSON: ' + text);
  return JSON.parse(match[1]);
}
