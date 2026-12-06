import { run } from '../src/run.js';
import { withDisplay } from '../src/runtime.js';

// Full searches; one representative PDF per portal. No email/history writes.
await withDisplay(async () => {
  const result = await run({ validation: true, companyIds: process.argv[2]?.split(',') });
  console.log(`Resultado: ${result.status}. ${result.reportPath}`);
  process.exitCode = result.status === 'completed' ? 0 : 1;
}).catch(error => { console.error(error.message); process.exitCode = 1; });
