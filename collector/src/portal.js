import {
  advance,
  assertAccessible,
  dismissCookies,
  listingFingerprint,
  navigate,
  waitForListing
} from "./browser-utils.js";
import { matchesListing, normalize, SEARCH_TERMS } from "./criteria.js";
import { waitForDescription } from "./details.js";
import { jobId, uniqueJobs } from "./identity.js";

export class CompanyPortal {
  constructor(company, browser, options = {}) {
    this.company = company;
    this.browser = browser;
    this.timeout = options.timeout ?? 15000;
    this.maxPages = options.maxPages ?? 500;
    this.sessions = new Map();
    this.result = {
      companyId: company.id,
      company: company.name,
      status: "completed",
      jobs: [],
      errors: []
    };
  }

  fail(stage, url, error) {
    this.result.status = "incomplete";
    this.result.errors.push({
      stage,
      url,
      message: error instanceof Error ? error.message : String(error)
    });
  }

  async collect(profile, terms = SEARCH_TERMS) {
    let context;

    try {
      context = await this.browser.newContext({
        locale: "pt-BR",
        timezoneId: "America/Sao_Paulo",
        viewport: { width: 1440, height: 1000 }
      });

      context.setDefaultTimeout(this.timeout);

      const page = await context.newPage();

      this.sessions.set(profile.url, { context, profile });

      await navigate(page, profile.url);
      await dismissCookies(page, profile.cookies);
      await assertAccessible(page);

      if (profile.prepare) {
        await profile.prepare(page, this);
      }

      // Collect the catalogue once; development terms are matched locally.
      // Eligibility is evaluated later by the agent from the PDFs.
      try {
        await waitForListing(page, profile, this.timeout);
        await dismissCookies(page, profile.cookies);

        const seenPages = new Set();

        for (let number = 0; ; number++) {
          await assertAccessible(page);

          const fingerprint = await listingFingerprint(page, profile.links);

          const endCount =
            profile.endCount &&
            (await page.locator("body").innerText()).match(
              new RegExp(profile.endCount, "i")
            );

          const finished =
            endCount && Number(endCount[1]) >= Number(endCount[2]);

          if (seenPages.has(fingerprint)) {
            if (finished) {
              break;
            }

            throw new Error("pagination_stalled: página repetida");
          }

          seenPages.add(fingerprint);

          const rows = await this.readRows(page, profile);

          for (const row of rows) {
            const job = {
              ...row,
              id: row.id || jobId(row.url),
              portal: profile.url,
              searchTerms: terms.filter((term) =>
                normalize(row.title).includes(normalize(term))
              )
            };

            if (matchesListing(job, terms)) {
              this.result.jobs.push(job);
            }
          }

          if (finished) {
            break;
          }

          const next = profile.next;

          if (!next) {
            break;
          }

          const control = page.locator(next).filter({ visible: true }).last();

          const isControlVisible = await control.isVisible();

          if (!isControlVisible) break;

          const isControlEnabled = await control.isEnabled();

          const isControlAriaDisabled =
            (await control.getAttribute("aria-disabled")) === "true";

          const isControlClassDisabled = /(?:^|[ _-])(?:is)?disabled/i.test(
            (await control.getAttribute("class")) || ""
          );

          if (
            !isControlVisible ||
            !isControlEnabled ||
            isControlAriaDisabled ||
            isControlClassDisabled
          ) {
            break;
          }

          if (number + 1 >= this.maxPages) {
            throw new Error(
              `pagination_limit: limite de ${this.maxPages} páginas atingido`
            );
          }

          await advance(page, next, profile.links, fingerprint, this.timeout);
          await waitForListing(page, profile, this.timeout);
        }
      } catch (error) {
        this.fail("search", page.url(), error);
      }

      if (
        profile.restricted &&
        new RegExp(profile.restricted, "i").test(
          await page.locator("body").innerText()
        )
      ) {
        this.fail(
          "catalogue",
          page.url(),
          "login_required: catálogo completo exige cadastro ou autenticação"
        );
      }
    } catch (error) {
      this.fail("portal", profile.url, error);
    }

    this.result.jobs = uniqueJobs(this.company.id, this.result.jobs);

    return this.result;
  }

  async readRows(page, profile) {
    return page.locator(profile.links).evaluateAll(
      (elements, { row, title, country, locationSelector, locationAncestor }) =>
        elements.map((anchor) => {
          const card = row ? anchor.closest(row) : anchor;

          const text =
            (card || anchor).innerText || (card || anchor).textContent || "";

          const titleText = title
            ? (card || anchor).querySelector(title)?.textContent
            : anchor.querySelector('h1,h2,h3,h4,h5,[itemprop="title"]')
                ?.textContent ||
              (anchor.innerText || anchor.textContent || "")
                .split("\n")
                .find((line) => line.trim());

          const lines = text
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);

          const workplace =
            /\b(remote|remoto|fully.remote|homeoffice|telecommute)\b/i.test(
              text
            )
              ? "remote"
              : /\b(hybrid|h[ií]brido)\b/i.test(text)
                ? "hybrid"
                : /\b(on.?site|presencial)\b/i.test(text)
                  ? "onsite"
                  : null;

          const region = locationAncestor
            ? anchor.closest(locationAncestor)
            : card || anchor;

          const location = locationSelector
            ? region?.querySelector(locationSelector)?.textContent?.trim()
            : workplace
              ? text
              : null;

          const detectedCountry =
            /Brazil|Brasil|LATAM|Latin America|Worldwide|Anywhere/i.test(
              location || ""
            )
              ? "Brazil"
              : location?.match(
                  /Colombia|United States|United Kingdom|India|Canada|Australia|Portugal|Germany|Poland|Mexico|APAC/i
                )?.[0];

          const relativeDays = text.match(
            /(?:Postada h[aá]|Posted)\s+(\d+)\s+(dia|day)/i
          );

          const datePosted =
            region?.querySelector("time[datetime]")?.getAttribute("datetime") ||
            (relativeDays
              ? new Date(
                  Date.now() - Number(relativeDays[1]) * 86400000
                ).toISOString()
              : null);

          return {
            url: anchor.href,
            title:
              titleText?.trim() ||
              anchor.getAttribute("aria-label") ||
              lines[0] ||
              "",
            listingText: text.trim(),
            workplace,
            location: location || null,
            country: country || detectedCountry || null,
            datePosted
          };
        }),
      {
        row: profile.row,
        title: profile.title,
        country: profile.country,
        locationSelector: profile.location,
        locationAncestor: profile.locationAncestor
      }
    );
  }

  async waitForDetails(page, job) {
    const profile = this.sessions.get(job.portal)?.profile;

    if (!profile) {
      throw new Error("Sessão do portal não encontrada");
    }

    await dismissCookies(page, profile.cookies);

    if (profile.descriptionReadyText)
      await page
        .getByText(profile.descriptionReadyText, { exact: false })
        .first()
        .waitFor();

    return waitForDescription(
      page,
      profile.description || [],
      this.timeout,
      profile.descriptionHeading
    );
  }

  contextFor(job) {
    const session = this.sessions.get(job.portal);

    if (!session) {
      throw new Error("Sessão do portal não encontrada");
    }

    return session.context;
  }

  async close() {
    for (const { context } of this.sessions.values()) {
      await context.close();
    }

    this.sessions.clear();
  }

  async prepareDocument(page, job) {
    const profile = this.sessions.get(job.portal)?.profile;

    if (!profile?.printRoot) {
      return;
    }

    await page
      .locator(profile.printRoot)
      .first()
      .evaluate((element) => {
        for (
          let child = element;
          child && child !== document.body;
          child = child.parentElement
        ) {
          const parent = child.parentElement;

          for (const sibling of parent.children) {
            if (
              sibling !== child &&
              !["STYLE", "LINK", "SCRIPT"].includes(sibling.tagName)
            )
              sibling.style.setProperty("display", "none", "important");
          }

          for (const [key, value] of Object.entries({
            position: "static",
            overflow: "visible",
            height: "auto",
            "max-height": "none",
            transform: "none",
            display: "block"
          })) {
            child.style.setProperty(key, value, "important");
          }
        }

        document.body.style.cssText +=
          ";overflow:visible!important;height:auto!important;position:static!important;";
      });
  }
}
