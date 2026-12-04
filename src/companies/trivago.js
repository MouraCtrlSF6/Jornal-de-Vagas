import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://careers.trivago.com/jobs/",
    "links": "a[href*=\"/job/r\"]",
    "row": ".tdjp_open_positions_cards__item",
    "title": "h2",
    "next": "button:has-text(\"View more jobs\"), a:has-text(\"View more jobs\")",
    "empty": "No jobs found",
    "description": []
  }
];

export class Trivago extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
