import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { navigate } from "./browser-utils.js";
import { documentName, safeName } from "./identity.js";

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]
  );

export class JobJournal {
  constructor(outputDirectory, runId) {
    this.outputDirectory = path.resolve(outputDirectory);
    this.runId = runId;
  }

  async generateJobDetailsFile(portal, job) {
    let page;
    let pdfPath;
    let metadataPath;

    try {
      page = await portal.contextFor(job).newPage();

      await navigate(page, job.url);

      const details = await portal.waitForDetails(page, job);

      await portal.prepareDocument(page, job);

      await page.evaluate(() => {
        // DOM style properties work on pages which disallow injected style tags.
        // Keep late-loading cookie widgets out of the printed document as well.
        const hidden =
          '[role="dialog"][aria-label="cookieconsent"], #ms-preload, #onetrust-consent-sdk, #onetrust-banner-sdk';

        const animated = "[data-aos], .wow, .animated";

        const prepare = (root) => {
          if (!(root instanceof Element || root instanceof Document)) {
            return;
          }

          const matching = (selector) => [
            ...root.querySelectorAll(selector),
            ...(root instanceof Element && root.matches(selector) ? [root] : [])
          ];

          for (const element of matching(hidden)) {
            element.style.setProperty("display", "none", "important");
          }

          const stylingProperties = {
            animation: "none",
            transition: "none",
            opacity: "1",
            visibility: "visible"
          };

          for (const element of matching(animated)) {
            for (const [name, value] of Object.entries(stylingProperties)) {
              element.style.setProperty(name, value, "important");
            }
          }
        };

        prepare(document);

        new MutationObserver((records) =>
          records.forEach((record) => record.addedNodes.forEach(prepare))
        ).observe(document.documentElement, { childList: true, subtree: true });
      });

      await page.evaluate((description) => {
        const clean = (value) =>
          String(value || "")
            .replace(/\s+/g, "")
            .toLowerCase();

        const marker = clean(description).slice(0, 100);

        for (const element of document.querySelectorAll("body *")) {
          const style = getComputedStyle(element);

          if (!["fixed", "sticky"].includes(style.position)) {
            continue;
          }

          if (clean(element.innerText).includes(marker)) {
            element.style.setProperty("position", "static", "important");
            element.style.setProperty("overflow", "visible", "important");
            element.style.setProperty("max-height", "none", "important");
            element.style.setProperty("height", "auto", "important");
          } else {
            element.style.setProperty("display", "none", "important");
          }
        }

        document.documentElement.style.setProperty(
          "overflow",
          "visible",
          "important"
        );

        document.body.style.setProperty("overflow", "visible", "important");
      }, details.description);

      const collectedAt = new Date().toISOString();

      const localTime = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        dateStyle: "short",
        timeStyle: "long"
      }).format(new Date(collectedAt));

      const directory = path.join(
        this.outputDirectory,
        safeName(portal.company.name),
        this.runId
      );

      await mkdir(directory, { recursive: true });

      const stem = documentName(job);

      pdfPath = path.join(directory, `${stem}.pdf`);

      metadataPath = path.join(directory, `${stem}.json`);

      // A cover preserves long URLs without clipping a fixed-height PDF footer.
      await page.evaluate(
        ({ url, company, title, time }) => {
          const cover = document.createElement("section");
          cover.id = "job-journal-source";
          cover.style.cssText =
            "display:block!important;visibility:visible!important;position:relative;background:white;color:black;padding:20px;font:14px Arial;overflow-wrap:anywhere;break-after:page;";

          const heading = document.createElement("h1");
          heading.textContent = title;

          const source = document.createElement("a");
          source.href = url;
          source.textContent = url;

          const info = document.createElement("p");
          info.textContent = `${company} | Coletado em ${time} (America/Sao_Paulo)`;

          cover.append(heading, info, source);

          document.body.prepend(cover);
        },
        {
          url: job.url,
          company: portal.company.name,
          title: details.title || job.title,
          time: localTime
        }
      );

      await page.emulateMedia({ media: "screen" });

      const pdf = await page.pdf({
        path: pdfPath,
        format: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: `<div style="font-size:8px;width:100%;text-align:center">${escapeHtml(localTime)} — <span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
        margin: { top: "12mm", bottom: "16mm", left: "10mm", right: "10mm" }
      });

      if (pdf.length < 1000) {
        throw new Error("PDF vazio ou inválido");
      }

      const metadata = {
        companyId: portal.company.id,
        company: portal.company.name,
        id: job.id,
        title: details.title || job.title,
        originalUrl: job.url,
        finalUrl: page.url(),
        collectedAt,
        collectedAtLocal: localTime,
        timezone: "America/Sao_Paulo",
        pdfPath,
        searchTerms: job.searchTerms,
        details
      };

      await writeFile(metadataPath, JSON.stringify(metadata, null, 2) + "\n");

      return {
        status: "completed",
        originalUrl: job.url,
        finalUrl: page.url(),
        collectedAt,
        pdfPath,
        metadataPath
      };
    } catch (error) {
      if (pdfPath) {
        await rm(pdfPath, { force: true });
      }

      if (metadataPath) {
        await rm(metadataPath, { force: true });
      }

      return {
        status: "incomplete",
        originalUrl: job.url,
        error: error.message
      };
    } finally {
      if (page) {
        await page.close();
      }
    }
  }
}
