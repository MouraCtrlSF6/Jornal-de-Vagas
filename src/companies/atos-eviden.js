import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.atos.net/",
    "links": "a.jobTitle-link",
    "next": "a[title=\"Next Page\"]",
    "empty": "No jobs found|There are currently no open positions",
    "cookies": [
      "Close Cookies Notice"
    ],
    "description": [
      ".jobdescription"
    ],
    "prepare": "atos"
  }
];

export class AtosEviden extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
