import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.lever.co/ciandt/",
    "links": "a.posting-title",
    "row": ".posting",
    "location": ".posting-categories .location",
    "title": "h5",
    "next": null,
    "empty": "No postings",
    "description": [
      ".section.page-centered"
    ]
  }
];

export class CIAndT extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
