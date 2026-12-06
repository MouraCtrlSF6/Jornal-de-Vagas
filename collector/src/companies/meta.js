import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.metacareers.com/jobsearch/",
    "links": "a[href*=\"/profile/job_details/\"]",
    "next": "[aria-label=\"Button to select next week\"]",
    "endCount": "Page (\\d+) of (\\d+)",
    "empty": "0 Items|No jobs found",
    "description": []
  }
];

export class Meta extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
