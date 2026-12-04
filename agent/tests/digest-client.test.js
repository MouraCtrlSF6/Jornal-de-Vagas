import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, writeFile, readFile, access, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { recordDelivery, cleanupPdfs } from '../src/digest/digest-client.js';

test('Node adapter records a real Python receipt then cleans only the referenced PDF', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'jornal-digest-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const runId = 'fixture-run';
  const scriptDirectory = path.join(root, 'agent/src/digest');
  const dataDirectory = path.join(root, 'agent/data');
  const pdfDirectory = path.join(root, 'collector/pdfs/fixture', runId);
  await Promise.all([scriptDirectory, dataDirectory, pdfDirectory].map(directory => mkdir(directory, { recursive: true })));
  await copyFile(new URL('../src/digest/job_digest.py', import.meta.url), path.join(scriptDirectory, 'job_digest.py'));
  const pdfPath = path.join(pdfDirectory, 'current.pdf');
  const metadataPath = path.join(pdfDirectory, 'current.json');
  const reportPath = path.join(root, 'collector/report.json');
  const historyPath = path.join(dataDirectory, 'history.json');
  const report = {
    runId, startedAt: '2026-12-04T08:00:00-03:00', finishedAt: '2026-12-04T09:00:00-03:00',
    companies: [{ companyId: 'fixture', status: 'completed', jobs: [{
      id: '42', title: 'Desenvolvimento — Sênior', url: 'https://example.com/42',
      document: { status: 'completed', pdfPath, metadataPath },
    }] }],
  };
  await Promise.all([
    writeFile(historyPath, '{"sent_jobs":[]}'),
    writeFile(pdfPath, '%PDF-fixture'), writeFile(metadataPath, '{"preserve":true}'),
    writeFile(reportPath, JSON.stringify(report)),
    writeFile(path.join(root, 'collector/empresas.json'), '[{"id":"fixture"}]'),
  ]);
  const delivery = {
    to: 'lucassiyahoo.com.br@gmail.com', collection_report: reportPath,
    jobs: [{ company_id: 'fixture', job_id: '42', title: 'Desenvolvimento — Sênior', url: 'https://example.com/42' }],
  };
  const recorded = await recordDelivery({ projectRoot: root, delivery, messageId: 'resend-fixture', sentAt: report.finishedAt });
  assert.equal(recorded.recorded, 1);
  const history = JSON.parse(await readFile(historyPath, 'utf8'));
  assert.equal(history.sent_jobs[0].title, delivery.jobs[0].title);
  assert.equal(history.sent_jobs[0].message_id, 'resend-fixture');
  const cleaned = await cleanupPdfs({ projectRoot: root, collectionReport: reportPath, messageId: 'resend-fixture' });
  assert.equal(cleaned.deleted_pdfs, 1);
  await assert.rejects(access(pdfPath));
  assert.equal(await readFile(metadataPath, 'utf8'), '{"preserve":true}');
  assert.deepEqual(JSON.parse(await readFile(reportPath, 'utf8')), report);
});
