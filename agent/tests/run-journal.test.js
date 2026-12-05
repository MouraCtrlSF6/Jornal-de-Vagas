import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runJournal } from '../src/run-jornal.js';
import path from 'node:path';

const config = { projectRoot: '/project', email: { apiKey: 'fixture', from: 'sender@example.com', to: 'lucassiyahoo.com.br@gmail.com' } };
const delivery = { to: config.email.to, subject: '0 vagas', html: '<p>Consulta incompleta</p>', jobs: [], collection_report: '/project/collector/results/current.json' };
const collectionReport = path.resolve(delivery.collection_report);

function fixture(failure) {
  const calls = [];
  const dependencies = {
    runCollection: async projectRoot => {
      calls.push('collect');
      assert.equal(projectRoot, config.projectRoot);
      if (failure === 'collect') throw new Error('collect failed');
      return collectionReport;
    },
    agent: { evaluateJobs: async options => {
      calls.push('evaluate');
      assert.deepEqual(options, { collectionReport });
      if (failure === 'evaluate') throw new Error('evaluate failed');
      return { threadId: 'thread', delivery, usage: null };
    } },
    sendEmail: async payload => {
      calls.push('send');
      assert.equal(payload.html, delivery.html);
      if (failure === 'send') throw new Error('send failed');
      return { messageId: failure === 'receipt' ? '' : 'resend-123' };
    },
    recordDelivery: async payload => {
      calls.push('record');
      assert.equal(payload.delivery, delivery);
      assert.equal(payload.messageId, 'resend-123');
      if (failure === 'record') throw new Error('record failed');
    },
    cleanupPdfs: async payload => {
      calls.push('cleanup');
      assert.equal(payload.collectionReport, delivery.collection_report);
      if (failure === 'cleanup') throw new Error('cleanup failed');
    },
  };
  return { dependencies, calls };
}

test('sends zero-job partial coverage and only cleans after confirmation and record', async () => {
  const { dependencies, calls } = fixture();
  const result = await runJournal(config, dependencies);
  assert.deepEqual(calls, ['collect', 'evaluate', 'send', 'record', 'cleanup']);
  assert.equal(result.jobsSent, 0);
  assert.equal(result.messageId, 'resend-123');
});

for (const [failure, expected] of [
  ['collect', ['collect']],
  ['evaluate', ['collect', 'evaluate']], ['send', ['collect', 'evaluate', 'send']],
  ['receipt', ['collect', 'evaluate', 'send']], ['record', ['collect', 'evaluate', 'send', 'record']],
  ['cleanup', ['collect', 'evaluate', 'send', 'record', 'cleanup']],
]) test(`${failure} failure stops without retry or unauthorized cleanup`, async () => {
  const { dependencies, calls } = fixture(failure);
  await assert.rejects(runJournal(config, dependencies));
  assert.deepEqual(calls, expected);
});

test('does not send to an unauthorized recipient', async () => {
  const { dependencies, calls } = fixture();
  await assert.rejects(runJournal({ ...config, email: { ...config.email, to: 'other@example.com' } }, dependencies), /destinatário/);
  assert.deepEqual(calls, ['collect', 'evaluate']);
});

test('waits for collection before evaluating or sending, without starting a second collection', async () => {
  const { dependencies, calls } = fixture();
  let finishCollection;
  dependencies.runCollection = () => {
    calls.push('collect');
    return new Promise(resolve => { finishCollection = resolve; });
  };
  const pending = runJournal(config, dependencies);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['collect']);
  finishCollection(collectionReport);
  await pending;
  assert.deepEqual(calls, ['collect', 'evaluate', 'send', 'record', 'cleanup']);
});

test('rejects a delivery from another collection before sending or modifying history', async () => {
  const { dependencies, calls } = fixture();
  dependencies.runCollection = async () => path.resolve('/project/collector/results/other.json');
  dependencies.agent.evaluateJobs = async () => {
    calls.push('evaluate');
    return { threadId: 'thread', delivery, usage: null };
  };
  await assert.rejects(runJournal(config, dependencies), /relatório do delivery/);
  assert.deepEqual(calls, ['evaluate']);
});
