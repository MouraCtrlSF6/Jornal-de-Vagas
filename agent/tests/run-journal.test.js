import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runJournal } from '../src/run-jornal.js';

const config = { projectRoot: '/project', email: { apiKey: 'fixture', from: 'sender@example.com', to: 'lucassiyahoo.com.br@gmail.com' } };
const delivery = { to: config.email.to, subject: '0 vagas', html: '<p>Consulta incompleta</p>', jobs: [], collection_report: '/project/collector/results/current.json' };

function fixture(failure) {
  const calls = [];
  const dependencies = {
    agent: { evaluateJobs: async () => {
      calls.push('evaluate');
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
  assert.deepEqual(calls, ['evaluate', 'send', 'record', 'cleanup']);
  assert.equal(result.jobsSent, 0);
  assert.equal(result.messageId, 'resend-123');
});

for (const [failure, expected] of [
  ['evaluate', ['evaluate']], ['send', ['evaluate', 'send']],
  ['receipt', ['evaluate', 'send']], ['record', ['evaluate', 'send', 'record']],
  ['cleanup', ['evaluate', 'send', 'record', 'cleanup']],
]) test(`${failure} failure stops without retry or unauthorized cleanup`, async () => {
  const { dependencies, calls } = fixture(failure);
  await assert.rejects(runJournal(config, dependencies));
  assert.deepEqual(calls, expected);
});

test('does not send to an unauthorized recipient', async () => {
  const { dependencies, calls } = fixture();
  await assert.rejects(runJournal({ ...config, email: { ...config.email, to: 'other@example.com' } }, dependencies), /destinatário/);
  assert.deepEqual(calls, ['evaluate']);
});
