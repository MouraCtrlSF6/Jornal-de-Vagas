import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://talent.bairesdev.com/",
    "links": "a[href*=\"applicants.bairesdev.com/job/\"]",
    "next": "a[href]:text-is(\"»\")",
    "empty": "No jobs found",
    "description": []
  }
];

export class BairesDev extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
