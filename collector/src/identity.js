import { createHash } from 'node:crypto';

export function normalizeUrl(value, base) {
  const url = new URL(value, base);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('URL de vaga inválida');
  url.hash = '';
  // Remove only known tracking keys; keep all unknown keys and all job identifiers.
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(key) || ['jobBoardSource', 'gh_src'].includes(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.href;
}

export function jobId(value) {
  const url = new URL(value);
  const bairesdev = url.hostname.endsWith('bairesdev.com') && url.pathname.match(/\/job\/\d+\/(\d+)\/apply/);
  if (bairesdev) return bairesdev[1];
  for (const key of ['jobId', 'jobid', 'job_id', 'openJob', 'positionId', 'position_id', 'pid', 'gh_jid', 'id', 'reqId']) {
    if (url.searchParams.get(key)) return url.searchParams.get(key);
  }
  return url.pathname.match(/[0-9a-f]{8}-[0-9a-f-]{27,}/i)?.[0] ||
    url.pathname.match(/\/job\/([a-z0-9]+)(?:\/|$)/i)?.[1] ||
    url.pathname.match(/(?:[-/])([A-Z]*\d{3,})\/?$/i)?.[1] || null;
}

export function identity(companyId, job) {
  return `${companyId}:${job.id ? `id:${job.id}` : normalizeUrl(job.url)}`;
}

export function uniqueJobs(companyId, jobs) {
  const found = new Map();
  for (const job of jobs) {
    const key = identity(companyId, job);
    const existing = found.get(key);
    if (existing) existing.searchTerms = [...new Set([...existing.searchTerms || [], ...job.searchTerms || []])];
    else found.set(key, { ...job });
  }
  return [...found.values()];
}

export function safeName(value, limit = 65) {
  const safe = String(value).normalize('NFKD').replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^[_ .]+|[_ .]+$/g, '').slice(0, limit) || 'vaga';
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(safe) ? `_${safe}` : safe;
}

export function documentName(job) {
  const hash = createHash('sha256').update(job.url).digest('hex').slice(0, 20);
  return `${safeName(job.title)}${job.id ? `_${safeName(job.id, 40)}` : ''}_${hash}`;
}
