import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';
import { navigate } from '../browser-utils.js';
import { matchesListing } from '../criteria.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.x-team.com/",
    "links": "h3[class*=\"JobCard-module--style_name--\"]",
    "empty": "No matching jobs|No jobs found",
    "cookies": [
      "Decline cookies"
    ],
    "description": ["[data-testid=\"JobDescription\"]"]
  }
];

export class XTeam extends CompanyPortal {
  async readRows(page, profile) {
    const titles = await page.locator(profile.links).allTextContents();
    const rows = [];
    for (const title of titles) {
      if (!matchesListing({ title }, this.searchTerms)) continue;
      try {
        await Promise.all([
          page.waitForURL(url => /\/jobs\/\d+/.test(url.pathname)),
          page.locator(profile.links).filter({ hasText: title }).first().click(),
        ]);
        rows.push({ title, url: page.url() });
      } catch (error) {
        this.fail('job_link', profile.url, error);
      }
      await navigate(page, profile.url);
      await page.locator(profile.links).first().waitFor();
    }
    return rows;
  }

  async search(searchTerms) {
    this.searchTerms = searchTerms;
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
