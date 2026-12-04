import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://supercell.com/en/careers/",
    "links": "a[href*=\"/en/careers/\"][href*=\"source=Supercell\"]",
    "empty": "No open positions",
    "description": [],
    "descriptionHeading": "What You'll Be Doing"
  }
];

export class Supercell extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
