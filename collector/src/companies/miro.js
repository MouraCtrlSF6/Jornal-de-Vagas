import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://miro.com/careers/open-positions/",
    "links": "a[href*=\"/careers/vacancy/\"]",
    "title": "h3",
    "next": "button[class*=\"Pagination_listItemButton\"]:last-child",
    "empty": "No jobs found",
    "description": []
  }
];

export class Miro extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
