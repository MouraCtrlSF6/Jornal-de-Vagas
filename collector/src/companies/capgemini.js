import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.capgemini.com/careers/join-capgemini/job-search/",
    "prepare": "capgemini",
    "links": "a[class*=\"JobRow-module__job-card\"]",
    "title": "[class*=\"JobRow-module__title\"]",
    "next": "button[class*=\"Pagination-module__next\"]",
    "empty": "No jobs found|No results",
    "description": []
  }
];

export class Capgemini extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
