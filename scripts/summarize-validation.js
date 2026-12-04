import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import companies from '../empresas.json' with { type: 'json' };

const directory = path.resolve('results');
const reports = [];
for (const filename of await readdir(directory)) {
  if (!/^validation-\d.*\.json$/.test(filename)) continue;
  const report = JSON.parse(await readFile(path.join(directory, filename), 'utf8'));
  reports.push({ ...report, sourceReportPath: path.join(directory, filename) });
}
reports.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
const latest = new Map();
for (const report of reports) {
  for (const company of report.companies) {
    latest.set(company.companyId, {
      companyId: company.companyId,
      company: companies.find(entry => entry.id === company.companyId)?.name,
      status: company.status,
      searchStatus: company.searchStatus || company.status,
      jobsCount: company.jobs.length,
      errors: company.errors,
      documentChecks: company.documentChecks || company.jobs.flatMap(job => job.document ? [job.document] : []),
      checkedAt: report.startedAt,
      sourceReportPath: report.sourceReportPath,
    });
  }
}
const missing = companies.filter(company => !latest.has(company.id));
if (missing.length) throw new Error(`Sem validação: ${missing.map(company => company.id).join(', ')}`);
const results = companies.map(company => latest.get(company.id));
const counts = {
  companies: results.length,
  completed: results.filter(company => company.status === 'completed').length,
  incomplete: results.filter(company => company.status === 'incomplete').length,
  jobs: results.reduce((total, company) => total + company.jobsCount, 0),
  pdfs: results.flatMap(company => company.documentChecks).filter(check => check.status === 'completed').length,
};
const summary = {
  mode: 'validation-summary',
  generatedAt: new Date().toISOString(),
  note: 'Último resultado registrado por empresa, combinado entre rodadas sequenciais após correções. PDFs são amostras por portal; os relatórios de origem preservam todos os links e erros. Empresas registradas antes da interrupção de uma rodada permanecem válidas como verificações individuais.',
  status: counts.incomplete ? 'incomplete' : 'completed',
  counts,
  companies: results,
};
const output = path.join(directory, 'validation-summary.json');
await writeFile(output, JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ output, counts, incomplete: results.filter(company => company.status === 'incomplete').map(company => company.companyId) }));
