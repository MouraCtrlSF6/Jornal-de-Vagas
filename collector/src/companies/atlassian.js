import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.atlassian.com/company/careers/all-jobs",
    "links": "a[href*=\"/company/careers/details/\"]",
    "row": "tr",
    "empty": "0 JOBS",
    "description": ["main#content"],
    "descriptionReadyText": "Working at Atlassian",
    "printRoot": "main#content"
  }
];

export class Atlassian extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
