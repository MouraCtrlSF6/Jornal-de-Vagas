import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import companies from "../empresas.json" with { type: "json" };
import { registry, validateRegistry } from "./companies/index.js";
import { CRITERIA, SEARCH_TERMS } from "./criteria.js";
import { JobJournal } from "./job-journal.js";
import { launchOptions } from "./runtime.js";

export function createRunId(now = new Date()) {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: CRITERIA.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
  return `${date}_${now.toISOString().replace(/[^0-9TZ]/g, "")}`;
}

export async function run(options = {}) {
  validateRegistry(companies);

  const selected = options.companyIds
    ? companies.filter((company) => options.companyIds.includes(company.id))
    : companies;

  if (!selected.length || options.companyIds?.some((id) => !registry.has(id))) {
    throw new Error("Empresa desconhecida");
  }

  const runId = (options.validation ? "validation-" : "") + createRunId();
  const outputDirectory = path.resolve(options.outputDirectory || "pdfs");
  const reportDirectory = path.resolve(options.reportDirectory || "results");
  const reportPath = path.join(reportDirectory, `${runId}.json`);

  await mkdir(reportDirectory, { recursive: true });

  const report = {
    runId,
    mode: options.validation ? "validation" : "production",
    startedAt: new Date().toISOString(),
    status: "completed",
    criteria: CRITERIA,
    searchTerms: options.searchTerms || SEARCH_TERMS,
    pdfsRequested: options.pdfs !== false,
    companies: []
  };

  const journal = new JobJournal(outputDirectory, runId);

  let browser;

  try {
    browser =
      options.browser ||
      (await chromium.launch(launchOptions(options.channel)));

    for (const company of selected) {
      const Portal = registry.get(company.id);

      const portal = new Portal(company, browser, options);

      console.log(
        `[${report.companies.length + 1}/${selected.length}] ${company.name}`
      );

      try {
        await portal.search(report.searchTerms);

        const sampledPortals = new Set();

        for (const job of portal.result.jobs) {
          if (options.pdfs === false) {
            continue;
          }

          if (options.validation && sampledPortals.has(job.portal)) {
            continue;
          }

          sampledPortals.add(job.portal);

          job.document = await journal.generateJobDetailsFile(portal, job);

          if (job.document.status === "incomplete") {
            portal.fail("pdf", job.url, job.document.error);
          }
        }
      } catch (error) {
        portal.fail("company", company.careers, error);
      } finally {
        try {
          await portal.close();
        } catch (error) {
          portal.fail("close", company.careers, error);
        }
      }

      const result = portal.result;

      result.counts = {
        jobs: result.jobs.length,
        pdfs: result.jobs.filter((job) => job.document?.status === "completed")
          .length,
        errors: result.errors.length
      };

      report.companies.push(result);

      if (result.status === "incomplete") {
        report.status = "incomplete";
      }

      await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");

      console.log(
        `  ${result.status}: ${result.counts.jobs} vagas, ${result.counts.pdfs} PDFs, ${result.counts.errors} falhas`
      );
    }
  } catch (error) {
    report.status = "incomplete";

    report.error = error.message;
  } finally {
    if (browser && !options.browser) {
      await browser.close();
    }

    report.finishedAt = new Date().toISOString();

    report.counts = {
      companies: report.companies.length,
      completed: report.companies.filter(
        (company) => company.status === "completed"
      ).length,
      incomplete: report.companies.filter(
        (company) => company.status === "incomplete"
      ).length,
      jobs: report.companies.reduce(
        (sum, company) => sum + company.counts.jobs,
        0
      ),
      pdfs: report.companies.reduce(
        (sum, company) => sum + company.counts.pdfs,
        0
      )
    };

    await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
  }
  return { ...report, reportPath };
}
