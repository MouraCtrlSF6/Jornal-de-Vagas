import { loadConfig } from './config.js';
import { runJournal } from './run-jornal.js';

try {
  const result = await runJournal(loadConfig());
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error('Falha na execução do Jornal de Vagas:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
