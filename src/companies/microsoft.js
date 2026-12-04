import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://apply.careers.microsoft.com/careers",
    "links": "a[href*=\"/careers/job/\"]",
    "title": "[class*=\"title-\"]",
    "next": "button[aria-label=\"Next jobs\"]",
    "empty": "No jobs found|0 jobs",
    "cookies": [
      "Reject"
    ],
    "description": [],
    "prepare": "eightfold"
  }
];

export class Microsoft extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
