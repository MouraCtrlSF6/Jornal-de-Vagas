import { test } from 'node:test';
import assert from 'node:assert/strict';
import companies from '../../empresas.json' with { type: 'json' };
import { validateRegistry, registry } from '../../src/companies/index.js';
import { normalizeUrl, uniqueJobs, documentName, safeName, jobId } from '../../src/identity.js';
import { matchesListing } from '../../src/criteria.js';
import { createRunId } from '../../src/run.js';

test('all 39 companies have a dedicated class and uniform search interface', () => {
  validateRegistry(companies);
  assert.equal(registry.size, 39);
  for (const Portal of registry.values()) assert.equal(typeof Portal.prototype.search, 'function');
  assert.throws(() => validateRegistry([...companies, { id: 'missing' }]));
  assert.throws(() => validateRegistry([...companies, companies[0]]));
});

test('URL normalization preserves job parameters and removes only known tracking keys', () => {
  assert.equal(normalizeUrl('/detail?jobId=123&other=a&utm_source=x#top', 'https://jobs.test'), 'https://jobs.test/detail?jobId=123&other=a');
  assert.notEqual(normalizeUrl('https://jobs.test/detail?id=1'), normalizeUrl('https://jobs.test/detail?id=2'));
  assert.throws(() => normalizeUrl('javascript:alert(1)'));
  assert.equal(jobId('https://jobs.test/detail?positionId=123'), '123');
  assert.equal(jobId('https://applicants.bairesdev.com/job/46/300703/apply'), '300703');
  assert.equal(jobId('https://careers.nortal.com/open-positions/?openJob=4685'), '4685');
});

test('deduplication merges search terms and preserves distinct query identifiers', () => {
  const jobs = uniqueJobs('company', [
    { url: 'https://jobs.test/detail?id=1&utm_source=a', searchTerms: ['Developer'] },
    { url: 'https://jobs.test/detail?id=1', searchTerms: ['Software'] },
    { url: 'https://jobs.test/detail?id=2', searchTerms: ['Developer'] },
  ]);
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs[0].searchTerms, ['Developer', 'Software']);
});

test('PDF names include full URL identity and are safe on Windows', () => {
  const first = documentName({ title: 'Senior <Developer> : C#/React?', url: 'https://jobs.test/detail?id=1' });
  assert.doesNotMatch(first, /[<>:"/\\|?*]/);
  assert.notEqual(first, documentName({ title: 'Senior <Developer> : C#/React?', url: 'https://jobs.test/detail?id=2' }));
  assert.equal(safeName('CON'), '_CON');
});

test('collection uses only development terms; eligibility remains with the agent', () => {
  const base = { title: 'Senior Backend Developer' };
  for (const fields of [{}, { title: 'Junior Backend Developer' },
    { title: 'Staff Software Engineer' }, { title: 'Software Engineer, 2027 Graduate' },
    { workplace: 'onsite' }, { workplace: 'hybrid', location: 'São Paulo - SP' },
    { workplace: 'remote', location: 'United States', country: 'United States' },
    { datePosted: '2000-01-01' }, { datePosted: null }]) {
    assert.equal(matchesListing({ ...base, ...fields }), true);
  }
  assert.equal(matchesListing({ title: 'Accountant' }), false);
});

test('run directory uses São Paulo calendar date and unique millisecond timestamp', () => {
  assert.match(createRunId(new Date('2026-12-04T01:00:00Z')), /^2026-12-03_/);
  assert.notEqual(createRunId(new Date('2026-12-03T12:00:00.001Z')), createRunId(new Date('2026-12-03T12:00:00.002Z')));
});
