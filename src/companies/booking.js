import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.booking.com/booking/jobs",
    "links": "a.job-title-link",
    "next": "button.mat-paginator-navigation-next",
    "empty": "0 Resultados|0 Results",
    "description": [
      "[itemprop=\"description\"]"
    ]
  }
];

export class Booking extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
