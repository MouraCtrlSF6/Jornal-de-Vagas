import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.revolut.com/careers/team/engineering/",
    "links": "a[href*=\"/careers/position/\"]",
    "next": "button:has-text(\"Load more\"), button:has-text(\"Show more\")",
    "empty": "No open positions",
    "cookies": [
      "Reject non-essential cookies"
    ],
    "description": []
  }
];

export class Revolut extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
