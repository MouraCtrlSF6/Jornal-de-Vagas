import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.amazon.jobs/en/",
    "links": "a.job-link",
    "row": ".job-tile",
    "location": ".location-and-id",
    "next": "button[aria-label=\"Next page\"], a[rel=\"next\"]",
    "empty": "No jobs found|0 jobs",
    "description": [".section"],
    "prepare": "amazon"
  }
];

export class Amazon extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
