import { setTimeout as delay } from 'node:timers/promises';
import { evaluationResult } from './portal_controls.mjs';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 15_000;

// Every navigation and status inspection still goes through Playwright MCP.
// wait is injectable so tests can verify the interval without sleeping.
export async function navigateWithRetry(client, url, { wait = delay } = {}) {
  const started = performance.now();
  const attemptLog = [];
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const attemptStarted = performance.now();
    const result = await client.callTool({ name: 'browser_navigate', arguments: { url } });
    let status = null;
    if (!result.isError) {
      const inspected = await client.callTool({
        name: 'browser_evaluate',
        arguments: {
          function: "() => performance.getEntriesByType('navigation').at(-1)?.responseStatus ?? null",
        },
      });
      status = evaluationResult(inspected);
    }
    attemptLog.push({ attempt, status, durationMs: Math.round(performance.now() - attemptStarted) });
    if (status === 503 && attempt < MAX_ATTEMPTS) {
      await wait(RETRY_DELAY_MS);
      continue;
    }
    const navigation = {
      status, attempts: attempt, attemptLog,
      elapsedMs: Math.round(performance.now() - started),
    };
    const finalResult = {
      ...result,
      structuredContent: { ...result.structuredContent, navigation },
    };
    if (status === 503) {
      finalResult.isError = true;
      finalResult.content = [
        ...result.content,
        { type: 'text', text: 'HTTP 503 no documento principal após 3 tentativas. Consulta falhou.' },
      ];
    }
    return { result: finalResult, status, attempts: attempt };
  }
}
