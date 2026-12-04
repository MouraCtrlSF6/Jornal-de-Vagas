import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.github.careers/careers-home/jobs",
    "links": "a.job-title-link",
    "row": "[itemtype=\"http://schema.org/JobPosting\"]",
    "next": "button[aria-label=\"Next Page of Job Search Results\"]",
    "empty": "0 Results|No jobs found",
    "cookies": [
      "Okay"
    ],
    "description": [
      "[itemprop=\"description\"]"
    ]
  }
];

export class GitHub extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
