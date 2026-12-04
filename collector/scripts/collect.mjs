import { main } from '../index.js';
import { withDisplay } from '../src/runtime.js';
await withDisplay(() => main()).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
