import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { orchestrateCollection } from '../src/collection/collector-client.js';

async function fixture(t, report = { status: 'completed', finishedAt: '2026-12-04T20:00:00Z' }) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'jornal-collection-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const reportPath = path.join(directory, 'relatório com espaços.json');
  await writeFile(reportPath, typeof report === 'string' ? report : JSON.stringify(report));
  const child = Object.assign(new EventEmitter(), { stdout: new PassThrough(), stderr: new PassThrough() });
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  let log = '';
  let errors = '';
  stdout.on('data', chunk => { log += chunk; });
  stderr.on('data', chunk => { errors += chunk; });
  let spawns = 0;
  const pending = orchestrateCollection(directory, {
    spawnProcess(command, args, options) {
      spawns++;
      assert.equal(command, 'npm');
      assert.deepEqual(args, ['start', '--prefix', 'collector']);
      assert.equal(options.cwd, directory);
      return child;
    },
    stdout,
    stderr
  });
  async function close(code = 0, signal = null) {
    child.stdout.end();
    child.stderr.end();
    await new Promise(resolve => setImmediate(resolve));
    child.emit('close', code, signal);
  }
  return { child, pending, close, directory, reportPath, logs: () => ({ log, errors, spawns }) };
}

test('keeps waiting through silence and exit until close, forwarding logs and fragmented final output', async t => {
  const f = await fixture(t);
  let settled = false;
  f.pending.then(() => { settled = true; });
  f.child.stdout.write('[16/39] Amazon\n');
  f.child.stderr.write('progresso\n');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  f.child.stdout.write('Resul');
  f.child.stdout.write(`tado: completed. ${f.reportPath}`);
  f.child.emit('exit', 0, null);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  await f.close();
  assert.equal(await f.pending, f.reportPath);
  assert.deepEqual(f.logs(), {
    log: `[16/39] Amazon\nResultado: completed. ${f.reportPath}`,
    errors: 'progresso\n', spawns: 1
  });
});

test('accepts an incomplete finished report with exit 1 and CRLF', async t => {
  const f = await fixture(t, { status: 'incomplete', finishedAt: '2026-12-04T20:00:00Z' });
  f.child.stdout.write(`Resultado: incomplete. ${f.reportPath}\r\n`);
  await f.close(1);
  assert.equal(await f.pending, f.reportPath);
});

test('preserves the startup error cause without retry', async t => {
  const f = await fixture(t);
  const cause = Object.assign(new Error('npm unavailable'), { code: 'ENOENT' });
  const rejected = assert.rejects(f.pending, error => error.cause === cause);
  f.child.emit('error', cause);
  await f.close(-2);
  await rejected;
  assert.equal(f.logs().spawns, 1);
});

for (const [name, report, output, code, signal, message] of [
  ['signal termination', {}, 'valid', null, 'SIGTERM', /SIGTERM/],
  ['unexpected exit', {}, 'valid', 2, null, /código 2/],
  ['missing final line', {}, 'Amazon still processing\n', 0, null, /linha final/],
  ['missing report', {}, 'missing', 0, null, /ausente/],
  ['invalid JSON', '{invalid', 'valid', 0, null, /JSON válido/],
  ['missing finishedAt', { status: 'completed' }, 'valid', 0, null, /finishedAt/],
  ['inconsistent exit', { status: 'completed', finishedAt: 'done' }, 'valid', 1, null, /código de saída/],
  ['inconsistent report', { status: 'incomplete', finishedAt: 'done' }, 'valid', 0, null, /status do relatório/]
]) test(`rejects ${name} without using a previous report`, async t => {
  const f = await fixture(t, report);
  const rejected = assert.rejects(f.pending, message);
  const line = output === 'valid' ? `Resultado: completed. ${f.reportPath}` :
    output === 'missing' ? `Resultado: completed. ${path.join(f.directory, 'missing.json')}` : output;
  f.child.stdout.write(line);
  await f.close(code, signal);
  await rejected;
  assert.equal(f.logs().spawns, 1);
});
