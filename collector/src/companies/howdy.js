import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.howdylatam.com/careers",
    "links": "a[href^=\"/careers/\"]",
    "empty": "0 jobs in",
    "description": [
      "[class*=\"jobDescription\"]"
    ]
  }
];

export class Howdy extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
