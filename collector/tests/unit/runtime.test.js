import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withDisplay } from '../../src/runtime.js';

test('reports stderr when the display server exits before announcing a display', { timeout: 5000 }, async t => {
  const previousDisplay = process.env.DISPLAY;
  const previousExecutable = process.env.JORNAL_XVFB;
  t.after(() => {
    if (previousDisplay === undefined) delete process.env.DISPLAY;
    else process.env.DISPLAY = previousDisplay;
    if (previousExecutable === undefined) delete process.env.JORNAL_XVFB;
    else process.env.JORNAL_XVFB = previousExecutable;
  });
  delete process.env.DISPLAY;
  // Node rejects the Xvfb flags, producing a real startup failure without Xvfb.
  process.env.JORNAL_XVFB = process.execPath;
  let called = false;
  await assert.rejects(withDisplay(() => { called = true; }), error => {
    assert.match(error.message, /Xvfb encerrou \(\d+\):/);
    assert.match(error.message, /bad option.*displayfd/);
    return true;
  });
  assert.equal(called, false);
  assert.equal(process.env.DISPLAY, undefined);
});
