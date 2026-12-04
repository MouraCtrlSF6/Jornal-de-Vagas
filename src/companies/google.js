import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.google.com/about/careers/applications/jobs/results/",
    "links": "a[aria-label^=\"Learn more about\"]",
    "row": "li",
    "title": "h3",
    "next": "a[aria-label=\"Go to next page\"]",
    "empty": "0 jobs matched|No jobs matched",
    "description": ["div.aG5W3, div.BDNOWe, div.KwJkGe"],
    "printRoot": "main.SxL7od",
    "prepare": "google"
  }
];

export class Google extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}
