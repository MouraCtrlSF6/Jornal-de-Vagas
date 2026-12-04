import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://careers.sap.com/go/Brazil/8806901/",
    "links": "a.jobTitle-link",
    "row": "tr",
    "next": "a[title=\"Next Page\"], a[title=\"Next\"]",
    "country": "Brazil",
    "empty": "There are currently no open positions|No jobs found",
    "description": [
      ".jobdescription"
    ]
  }
];

export class SAP extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
