import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { CompanyPortal } from '../../src/portal.js';
import { dismissCookies, waitForListing } from '../../src/browser-utils.js';
import { waitForDescription } from '../../src/details.js';
import { run } from '../../src/run.js';

const company = { id: 'fixture', name: 'Fixture' };
const profile = { url: 'https://jobs.test/', links: 'a.job', next: 'button.next', empty: 'Nenhuma vaga encontrada' };
const card = (id) => `<a class="job" href="https://jobs.test/detail?id=${id}">Senior Developer ${id}</a>`;

test('cookie notice present and absent', async ({ page }) => {
  await page.setContent('<button onclick="this.remove()">Dismiss</button>');
  await dismissCookies(page, ['Dismiss']);
  await expect(page.getByRole('button')).toHaveCount(0);
  await dismissCookies(page, ['Dismiss']);
});

test('waits for delayed listing and description', async ({ page }) => {
  await page.setContent('<body>Carregando<script>setTimeout(()=>document.body.innerHTML=\'<a class="job" href="/1">Developer</a>\',60)</script></body>');
  await waitForListing(page, profile, 1000);
  await page.setContent('<main></main><script>setTimeout(()=>document.querySelector("main").innerHTML=\'<section class="description">' + 'Responsibilities and qualifications. '.repeat(10) + '</section>\',60)</script>');
  const details = await waitForDescription(page, ['.description'], 1000);
  expect(details.description).toContain('Responsibilities');
});

test('explicit empty result succeeds; missing content is incomplete', async ({ browser }) => {
  for (const [html, status] of [['Nenhuma vaga encontrada', 'completed'], ['Loading...', 'incomplete']]) {
    const portal = new CompanyPortal(company, browser, { timeout: 250 });
    const original = browser.newContext.bind(browser);
    // Intercept all contexts belonging to this fixture via a small browser facade.
    portal.browser = { newContext: async options => {
      const context = await original(options);
      await context.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }));
      return context;
    } };
    const result = await portal.collect(profile, ['Developer']);
    expect(result.status).toBe(status);
    expect(result.jobs).toHaveLength(0);
    await portal.close();
  }
});

async function collectFixture(browser, html, overrides = {}) {
  const portal = new CompanyPortal(company, { newContext: async options => {
    const context = await browser.newContext(options);
    await context.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }));
    return context;
  } }, { timeout: 400 });
  const result = await portal.collect({ ...profile, ...overrides }, ['Developer', 'Senior']);
  await portal.close();
  return result;
}

test('first load-more click is optional and terms are deduplicated', async ({ browser }) => {
  const result = await collectFixture(browser, card('1') + card('2'));
  expect(result.status).toBe('completed');
  expect(result.jobs).toHaveLength(2);
});

test('pagination confirms new jobs and stops on disabled control', async ({ browser }) => {
  const html = card('1') + `<button class="next" onclick="this.insertAdjacentHTML('beforebegin', '${card('2').replaceAll('"', '&quot;')}');this.disabled=true">More</button>`;
  const result = await collectFixture(browser, html);
  expect(result.status).toBe('completed');
  expect(result.jobs).toHaveLength(2);
});

test('pagination without progress preserves partial jobs and reports failure', async ({ browser }) => {
  const result = await collectFixture(browser, card('1') + '<button class="next">More</button>');
  expect(result.status).toBe('incomplete');
  expect(result.jobs).toHaveLength(1);
  expect(result.errors).toHaveLength(1);
});

test('10 results without rendered links is not a confirmed empty result', async ({ page }) => {
  await page.setContent('10 jobs found');
  await expect(waitForListing(page, { links: 'a.job', empty: '0 jobs found' }, 200)).rejects.toThrow();
});

test('hidden old links during loading do not count as pagination progress', async ({ browser }) => {
  const result = await collectFixture(browser, `<div id="jobs">${card('1')}</div><button class="next" onclick="document.getElementById('jobs').style.display='none';setTimeout(()=>document.getElementById('jobs').style.display='block',50)">More</button>`);
  expect(result.status).toBe('incomplete');
  expect(result.jobs).toHaveLength(1);
});

test('native last-page count stops before an extra enabled next button', async ({ browser }) => {
  const result = await collectFixture(browser, card('1') + '<p>Page 1 of 1</p><button class="next">More</button>', {
    endCount: 'Page (\\d+) of (\\d+)',
  });
  expect(result.status).toBe('completed');
  expect(result.jobs).toHaveLength(1);
});

test('login and error pages never satisfy detail readiness', async ({ page }) => {
  await page.setContent('<input type="password"><section class="description">' + 'Login help '.repeat(30) + '</section>');
  await expect(waitForDescription(page, ['.description'], 200)).rejects.toThrow('login_required');
  await page.setContent('<h1>404 Page not found</h1>');
  await expect(waitForDescription(page, ['.description'], 200)).rejects.toThrow();
});

test('one failed PDF does not prevent subsequent PDFs or companies', async ({ browser }, testInfo) => {
  const original = browser.newContext.bind(browser);
  const facade = { newContext: async options => {
    const context = await original(options);
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url.includes('selecao.altus')) return route.fulfill({ body: '<h1>Nenhuma vaga encontrada</h1>', contentType: 'text/html' });
      if (url.includes('/oportunidades')) return route.fulfill({ contentType: 'text/html', body:
        '<ul class="opportunities-tabs__list"><li class="opportunity-card"><a href="https://cwi.com.br/talentos/oportunidade/developer-1">Developer One</a></li><li class="opportunity-card"><a href="https://cwi.com.br/talentos/oportunidade/developer-2">Developer Two</a></li></ul>' });
      if (url.includes('developer-1')) return route.fulfill({ status: 403, body: 'Access denied' });
      return route.fulfill({ contentType: 'text/html', headers: { 'Content-Security-Policy': "style-src 'self'" }, body: '<h1>Developer Two</h1><section class="opportunity-description__content">' + 'Develop APIs and build reliable software. '.repeat(20) + '</section>' });
    });
    return context;
  } };
  const result = await run({ browser: facade, companyIds: ['cwi', 'altus'], timeout: 1000,
    outputDirectory: testInfo.outputPath('pdfs'), reportDirectory: testInfo.outputPath('results') });
  expect(result.status).toBe('incomplete');
  expect(result.companies).toHaveLength(2);
  expect(result.companies[0].counts).toEqual({ jobs: 2, pdfs: 1, errors: 1 });
  expect(result.companies[1].status).toBe('completed');
  const document = result.companies[0].jobs[1].document;
  const metadata = JSON.parse(await readFile(document.metadataPath, 'utf8'));
  expect(metadata.originalUrl).toContain('developer-2');
  expect(metadata.timezone).toBe('America/Sao_Paulo');
  expect(metadata.details.description).toContain('Develop APIs');
  expect((await readFile(document.pdfPath)).subarray(0, 5).toString()).toBe('%PDF-');
});
