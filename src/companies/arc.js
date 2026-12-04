import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://arc.dev/remote-jobs",
    "links": "a.job-title",
    "row": ".job-card",
    "location": ".required-countries",
    "restricted": "Sign up to find",
    "next": "a[rel=\"next\"]",
    "empty": "No jobs found",
    "description": ["[aria-label=\"job-detail-content\"]"]
  }
];

export class Arc extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
