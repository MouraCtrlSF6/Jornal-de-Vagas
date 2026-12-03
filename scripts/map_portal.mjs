import { readFile, writeFile } from 'node:fs/promises';
import { inspectControls, evaluationResult } from './portal_controls.mjs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { navigateWithRetry } from './navigation_retry.mjs';

const root = new URL('../', import.meta.url);
const companies = JSON.parse(await readFile(new URL('empresas.json', root), 'utf8'));
const company = companies.find(c => c.id === process.argv[2]);
if (!company) throw new Error('Informe um company_id de empresas.json');
const url = process.argv[3] || company.portals[0] || company.careers;
if (![company.website, company.careers, ...company.portals].includes(url)) {
  throw new Error('URL deve estar cadastrada em empresas.json');
}
const client = new Client({ name: 'jornal-portal-map', version: '1.0.0' });
try {
  await client.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:8931/mcp')));
  const { result: navigation } = await navigateWithRetry(client, url);
  if (navigation.isError) throw new Error(JSON.stringify(navigation));
  const result = await client.callTool({
    name: 'browser_evaluate',
    arguments: { function: inspectControls },
  });
  const inventory = JSON.parse(evaluationResult(result));
  const path = new URL('portal-map.json', root);
  const map = JSON.parse(await readFile(path, 'utf8'));
  const existing = map[company.id]?.portals || [];
  const portal = { requested_url: url, ...inventory, observed_at: new Date().toISOString(),
    roles: { search: [], filters: [], details: [], pagination: [] } };
  map[company.id] = { status: 'observed_requires_review',
    portals: [...existing.filter(p => p.requested_url !== url), portal] };
  await writeFile(path, JSON.stringify(map, null, 2) + '\n');
  process.stdout.write(JSON.stringify({company_id:company.id, ...portal}) + '\n');
} finally {
  await client.close();
}
