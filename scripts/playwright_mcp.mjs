import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createInterface } from 'node:readline';
import { navigateWithRetry } from './navigation_retry.mjs';
import { callWithValidatedTarget } from './target_validation.mjs';

// MCP client bridge for sessions where repo MCP configuration is not loaded yet.
// Every browser operation still invokes a Playwright MCP tool.
const client = new Client({ name: 'jornal-de-vagas', version: '1.0.0' });
try {
  await client.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:8931/mcp')));
  let result;
  if (process.argv[2] === 'tools') {
    result = await client.listTools();
  } else if (process.argv[2] === 'session') {
    process.stdout.write('MCP pronto. Envie uma linha JSON por chamada: {"name":"browser_navigate","arguments":{"url":"..."}}\n');
    for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
      if (!line.trim()) continue;
      const request = JSON.parse(line);
      const response = request.name === 'browser_navigate'
        ? (await navigateWithRetry(client, request.arguments.url)).result
        : await callWithValidatedTarget(client, request);
      process.stdout.write(JSON.stringify(response) + '\n');
    }
    result = null;
  } else {
    throw new Error('Use tools ou session. Mantenha session aberta entre chamadas para preservar a página.');
  }
  if (result) process.stdout.write(JSON.stringify(result) + '\n');
} finally {
  await client.close();
}
